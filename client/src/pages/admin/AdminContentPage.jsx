import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StateMessage from '../../components/common/StateMessage';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  deleteContentSection,
  fetchAdminContent,
  upsertContentSection
} from '../../services/api';

const PRESET_SECTIONS = [
  { key: 'hero', label: 'Homepage Hero Banner', category: 'banner' },
  { key: 'company_profile', label: 'Company Overview', category: 'about' },
  { key: 'mission_vision', label: 'Mission & Vision', category: 'about' },
  { key: 'achievements', label: 'Company Achievements', category: 'about' },
  { key: 'why_choose_us', label: 'Why Choose Bluemoon', category: 'about' },
  { key: 'manufacturing', label: 'Manufacturing & Infrastructure', category: 'manufacturing' },
  { key: 'quality_assurance', label: 'Quality Assurance', category: 'quality' },
  { key: 'certifications', label: 'Verified Certifications', category: 'quality' },
  { key: 'customization_config', label: 'Customization Options & MOQ', category: 'customization' },
  { key: 'contact_info', label: 'Contact Information', category: 'contact' },
  { key: 'faq', label: 'Frequently Asked Questions', category: 'faq' },
  { key: 'catalogues', label: 'Brochures & Catalogues', category: 'general' },
  { key: 'testimonials', label: 'Client Testimonials', category: 'testimonial' },
  { key: 'privacy_policy', label: 'Privacy Policy', category: 'policy' },
  { key: 'terms_conditions', label: 'Terms & Conditions', category: 'policy' }
];

const CONTENT_CATEGORIES = [
  'general',
  'banner',
  'about',
  'manufacturing',
  'quality',
  'industry',
  'customization',
  'blog',
  'faq',
  'testimonial',
  'gallery',
  'policy',
  'contact'
];

function mapSectionToForm(sectionKey, doc) {
  const preset = PRESET_SECTIONS.find((p) => p.key === sectionKey);
  if (!doc) {
    return {
      sectionKey,
      category: preset?.category || 'general',
      displayOrder: 0,
      tagsText: '',
      title: '',
      subtitle: '',
      body: '',
      items: [],
      metadataList: [],
      isPublished: true
    };
  }

  const metadataList = doc.metadata
    ? Object.entries(doc.metadata).map(([key, value]) => ({ key, value }))
    : [];

  return {
    sectionKey: doc.sectionKey,
    category: doc.category || preset?.category || 'general',
    displayOrder: doc.displayOrder ?? 0,
    tagsText: Array.isArray(doc.tags) ? doc.tags.join(', ') : '',
    title: doc.title || '',
    subtitle: doc.subtitle || '',
    body: doc.body || '',
    items: Array.isArray(doc.items) ? doc.items : [],
    metadataList,
    isPublished: Boolean(doc.isPublished)
  };
}

export default function AdminContentPage() {
  const { admin } = useAuth();
  const canDelete = ['super_admin', 'admin'].includes(admin?.role);
  const { reloadContent } = useSiteContent();

  const [sections, setSections] = useState([]);
  const [selectedKey, setSelectedKey] = useState('hero');
  const [newCustomKey, setNewCustomKey] = useState('');
  const [form, setForm] = useState(() => mapSectionToForm('hero', null));

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [deleteTargetKey, setDeleteTargetKey] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadSections = useCallback(async (keyToSelect) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminContent();
      const list = res.data || [];
      setSections(list);
      const activeKey = keyToSelect || selectedKey;
      const match = list.find((s) => s.sectionKey === activeKey);
      setForm(mapSectionToForm(activeKey, match || null));
    } catch (err) {
      setError(err.message || 'Unable to load website content sections.');
    } finally {
      setLoading(false);
    }
  }, [selectedKey]);

  useEffect(() => {
    loadSections('hero');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectSection = (key) => {
    const normalized = key.trim().toLowerCase();
    setSelectedKey(normalized);
    setFeedback({ type: '', message: '' });
    const match = sections.find((s) => s.sectionKey === normalized);
    setForm(mapSectionToForm(normalized, match || null));
  };

  const handleCreateCustomKey = (event) => {
    event.preventDefault();
    const cleaned = newCustomKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '');
    if (!cleaned) return;
    setNewCustomKey('');
    selectSection(cleaned);
  };

  const addItem = () => {
    setForm((p) => ({
      ...p,
      items: [...p.items, { label: '', value: '', description: '', imageUrl: '', link: '' }]
    }));
  };

  const updateItem = (idx, field, val) => {
    setForm((p) => ({
      ...p,
      items: p.items.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    }));
  };

  const removeItem = (idx) => {
    setForm((p) => ({
      ...p,
      items: p.items.filter((_, i) => i !== idx)
    }));
  };

  const addMetadataRow = () => {
    setForm((p) => ({
      ...p,
      metadataList: [...p.metadataList, { key: '', value: '' }]
    }));
  };

  const updateMetadataRow = (idx, field, val) => {
    setForm((p) => ({
      ...p,
      metadataList: p.metadataList.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    }));
  };

  const removeMetadataRow = (idx) => {
    setForm((p) => ({
      ...p,
      metadataList: p.metadataList.filter((_, i) => i !== idx)
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });

    const cleanedItems = form.items
      .map((item) => ({
        label: item.label.trim(),
        value: (item.value || '').trim(),
        description: (item.description || '').trim(),
        imageUrl: (item.imageUrl || '').trim(),
        link: (item.link || '').trim()
      }))
      .filter((item) => item.label);

    const metadata = {};
    for (const row of form.metadataList) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (k && v) metadata[k] = v;
    }

    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      await upsertContentSection(form.sectionKey, {
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        body: form.body.trim(),
        category: form.category,
        displayOrder: Number(form.displayOrder) || 0,
        tags,
        items: cleanedItems,
        metadata,
        isPublished: Boolean(form.isPublished)
      });

      await Promise.all([loadSections(form.sectionKey), reloadContent()]);
      setFeedback({
        type: 'success',
        message: `Saved CMS section "${form.sectionKey}". Public website updated.`
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Unable to save CMS section.' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetKey || !canDelete) return;
    setDeleting(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteContentSection(deleteTargetKey);
      setDeleteTargetKey('');
      await Promise.all([loadSections(selectedKey), reloadContent()]);
      setFeedback({
        type: 'success',
        message: `Deleted CMS section "${deleteTargetKey}".`
      });
    } catch (err) {
      setDeleteTargetKey('');
      setFeedback({ type: 'error', message: err.message || 'Failed to delete section.' });
    } finally {
      setDeleting(false);
    }
  };

  const allSectionKeys = Array.from(
    new Set([...PRESET_SECTIONS.map((p) => p.key), ...sections.map((s) => s.sectionKey), selectedKey])
  );

  const existsInDb = sections.some((s) => s.sectionKey === selectedKey);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Website Content Management (CMS)</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage banners, company profile, mission &amp; vision, manufacturing, certifications, FAQs,
          buyer guides, customization options, and legal notices.
        </p>
      </div>

      {feedback.message && (
        <div
          role="alert"
          className={`rounded-xl border p-3.5 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {error ? (
        <StateMessage
          variant="error"
          title="Unable to Load CMS Content"
          message={error}
          actionLabel="Retry"
          onAction={() => loadSections(selectedKey)}
        />
      ) : loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Section Selector */}
          <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Website Sections
            </p>

            <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
              {allSectionKeys.map((key) => {
                const preset = PRESET_SECTIONS.find((p) => p.key === key);
                const dbDoc = sections.find((s) => s.sectionKey === key);
                const active = selectedKey === key;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => selectSection(key)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                      active
                        ? 'border-[#0B4F9C] bg-blue-50 text-slate-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#0B4F9C]/40 hover:bg-white'
                    }`}
                  >
                    <div>
                      <p className="font-semibold">{preset?.label || key}</p>
                      <p className="font-mono text-[11px] text-slate-500">{key}</p>
                    </div>
                    {dbDoc ? (
                      <StatusBadge
                        tone={dbDoc.isPublished ? 'success' : 'neutral'}
                        label={dbDoc.isPublished ? 'Published' : 'Draft'}
                      />
                    ) : (
                      <span className="text-[11px] font-medium text-amber-700">Not set</span>
                    )}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleCreateCustomKey} className="space-y-2 border-t border-slate-200 pt-4">
              <label htmlFor="custom-section-key" className="block text-xs font-medium text-slate-700">
                Create Custom / Blog / Industry Key
              </label>
              <div className="flex gap-2">
                <input
                  id="custom-section-key"
                  type="text"
                  value={newCustomKey}
                  onChange={(e) => setNewCustomKey(e.target.value)}
                  placeholder="e.g. guide_bopp_gsm"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4F9C] hover:border-[#0B4F9C] hover:bg-blue-50"
                >
                  Open
                </button>
              </div>
            </form>
          </aside>

          {/* Section Editor Form */}
          <form
            onSubmit={handleSave}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono text-xs font-medium text-[#0B4F9C]">{form.sectionKey}</p>
                <h2 className="text-lg font-semibold text-slate-900">
                  {PRESET_SECTIONS.find((p) => p.key === form.sectionKey)?.label || form.sectionKey}
                </h2>
              </div>
              {existsInDb && canDelete && (
                <button
                  type="button"
                  onClick={() => setDeleteTargetKey(form.sectionKey)}
                  className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  Delete Section
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="cms-category" className="block text-xs font-medium text-slate-700">
                  Section Category
                </label>
                <select
                  id="cms-category"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none"
                >
                  {CONTENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cms-order" className="block text-xs font-medium text-slate-700">
                  Display Order
                </label>
                <input
                  id="cms-order"
                  type="number"
                  min={0}
                  value={form.displayOrder}
                  onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cms-tags" className="block text-xs font-medium text-slate-700">
                  Tags (comma-separated)
                </label>
                <input
                  id="cms-tags"
                  type="text"
                  value={form.tagsText}
                  onChange={(e) => setForm((p) => ({ ...p, tagsText: e.target.value }))}
                  placeholder="bopp, printing"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cms-title" className="block text-xs font-medium text-slate-700">
                Section Title
              </label>
              <input
                id="cms-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="cms-subtitle" className="block text-xs font-medium text-slate-700">
                Subtitle
              </label>
              <input
                id="cms-subtitle"
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="cms-body" className="block text-xs font-medium text-slate-700">
                Body Copy
              </label>
              <textarea
                id="cms-body"
                rows={4}
                value={form.body}
                onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Structured Items */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Structured Items / FAQ / Brochure Entries
                </p>
                <button
                  type="button"
                  onClick={addItem}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:border-[#0B4F9C] hover:bg-blue-50"
                >
                  + Add Item
                </button>
              </div>
              {form.items.length === 0 ? (
                <p className="text-xs text-slate-500">No items added.</p>
              ) : (
                <div className="space-y-3">
                  {form.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"
                    >
                      <div className="grid gap-2 sm:grid-cols-12">
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => updateItem(idx, 'label', e.target.value)}
                          placeholder="Label / Question"
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 sm:col-span-4"
                        />
                        <input
                          type="text"
                          value={item.value || ''}
                          onChange={(e) => updateItem(idx, 'value', e.target.value)}
                          placeholder="Value / Badge"
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 sm:col-span-3"
                        />
                        <input
                          type="text"
                          value={item.description || ''}
                          onChange={(e) => updateItem(idx, 'description', e.target.value)}
                          placeholder="Description / Answer"
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 sm:col-span-4"
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 sm:col-span-1"
                        >
                          &times;
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          value={item.imageUrl || ''}
                          onChange={(e) => updateItem(idx, 'imageUrl', e.target.value)}
                          placeholder="Optional imageUrl (/uploads/media/... or /assets/media/...)"
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-900"
                        />
                        <input
                          type="text"
                          value={item.link || ''}
                          onChange={(e) => updateItem(idx, 'link', e.target.value)}
                          placeholder="Optional link (/products or PDF URL)"
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-900"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Key-Value Metadata */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Metadata Fields (e.g. moq, widths, email, phone, address)
                </p>
                <button
                  type="button"
                  onClick={addMetadataRow}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:border-[#0B4F9C] hover:bg-blue-50"
                >
                  + Add Field
                </button>
              </div>
              {form.metadataList.length === 0 ? (
                <p className="text-xs text-slate-500">No metadata fields added.</p>
              ) : (
                <div className="space-y-2">
                  {form.metadataList.map((row, idx) => (
                    <div key={idx} className="grid gap-2 sm:grid-cols-12">
                      <input
                        type="text"
                        value={row.key}
                        onChange={(e) => updateMetadataRow(idx, 'key', e.target.value)}
                        placeholder="Field key (e.g. email)"
                        className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B4F9C] focus:outline-none sm:col-span-5"
                      />
                      <input
                        type="text"
                        value={row.value}
                        onChange={(e) => updateMetadataRow(idx, 'value', e.target.value)}
                        placeholder="Field value"
                        className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B4F9C] focus:outline-none sm:col-span-6"
                      />
                      <button
                        type="button"
                        onClick={() => removeMetadataRow(idx)}
                        className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 sm:col-span-1"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-[#0B4F9C] focus:ring-[#0B4F9C]"
                />
                Published on public website
              </label>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#0B4F9C] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1366C2] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Content Section'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTargetKey)}
        title="Delete CMS Section"
        message={`Are you sure you want to delete section "${deleteTargetKey}"? Public pages will revert to default notices or placeholders for this section.`}
        confirmLabel="Delete Section"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTargetKey('')}
      />
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StateMessage from '../../components/common/StateMessage';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  deleteCustomizationRequest,
  deleteEnquiry,
  fetchAdminCustomizations,
  fetchAdminEnquiries,
  updateCustomizationRequest,
  updateEnquiry
} from '../../services/api';

const ENQUIRY_STATUS_OPTIONS = [
  { key: 'new', label: 'New', tone: 'info' },
  { key: 'pending', label: 'Pending', tone: 'warning' },
  { key: 'in_progress', label: 'In Progress', tone: 'warning' },
  { key: 'quotation_sent', label: 'Quotation Sent', tone: 'info' },
  { key: 'completed', label: 'Completed', tone: 'success' },
  { key: 'rejected', label: 'Rejected', tone: 'danger' },
  { key: 'in_review', label: 'In Review (Legacy)', tone: 'warning', legacy: true },
  { key: 'quoted', label: 'Quoted (Legacy)', tone: 'success', legacy: true },
  { key: 'closed', label: 'Closed (Legacy)', tone: 'neutral', legacy: true }
];

const CUSTOM_STATUS_OPTIONS = [
  { key: 'new', label: 'New', tone: 'info' },
  { key: 'pending', label: 'Pending', tone: 'warning' },
  { key: 'in_review', label: 'In Review', tone: 'warning' },
  { key: 'in_progress', label: 'In Progress', tone: 'warning' },
  { key: 'quoted', label: 'Quoted', tone: 'info' },
  { key: 'completed', label: 'Completed', tone: 'success' },
  { key: 'rejected', label: 'Rejected', tone: 'danger' }
];

function cleanWhatsAppDigits(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
}

export default function AdminEnquiriesPage() {
  const { admin } = useAuth();
  const canManage = ['super_admin', 'admin'].includes(admin?.role);

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'customizations' ? 'customizations' : 'enquiries';
  const statusFilter = searchParams.get('status') || '';

  const [records, setRecords] = useState([]);
  const [countsByStatus, setCountsByStatus] = useState({});
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('new');
  const [editNotes, setEditNotes] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const fetcher =
        activeTab === 'customizations' ? fetchAdminCustomizations : fetchAdminEnquiries;
      const res = await fetcher({
        status: statusFilter,
        search: debouncedSearch,
        limit: 50
      });
      setRecords(res.data || []);
      setCountsByStatus(res.countsByStatus || {});
    } catch (err) {
      setError(err.message || 'Unable to load records.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, statusFilter, debouncedSearch]);

  useEffect(() => {
    setSelected(null);
    loadList();
  }, [loadList]);

  const switchTab = (nextTab) => {
    const next = new URLSearchParams();
    if (nextTab === 'customizations') next.set('tab', 'customizations');
    setSearchParams(next);
    setFeedback({ type: '', message: '' });
  };

  const setStatusParam = (statusKey) => {
    const next = new URLSearchParams(searchParams);
    if (statusKey) next.set('status', statusKey);
    else next.delete('status');
    setSearchParams(next);
  };

  const openDetail = (item) => {
    setSelected(item);
    setEditStatus(item.status || 'new');
    setEditNotes(item.adminNotes || '');
    setStatusNote('');
    setFeedback({ type: '', message: '' });
  };

  const handleSaveUpdate = async (event) => {
    event.preventDefault();
    if (!selected || !canManage) return;
    setSaving(true);
    setFeedback({ type: '', message: '' });

    try {
      const updater =
        activeTab === 'customizations' ? updateCustomizationRequest : updateEnquiry;
      const res = await updater(selected._id, {
        status: editStatus,
        adminNotes: editNotes,
        ...(statusNote.trim() ? { statusNote: statusNote.trim() } : {})
      });
      setSelected(res.data);
      setStatusNote('');
      setFeedback({
        type: 'success',
        message: `Updated ${activeTab === 'customizations' ? 'custom request' : 'enquiry'} from "${res.data.companyName}" to "${res.data.status}".`
      });
      await loadList();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to save update.' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !canManage) return;
    setDeleting(true);
    setFeedback({ type: '', message: '' });
    try {
      const deleter =
        activeTab === 'customizations' ? deleteCustomizationRequest : deleteEnquiry;
      await deleter(deleteTarget._id);
      if (selected?._id === deleteTarget._id) setSelected(null);
      setFeedback({
        type: 'success',
        message: `Deleted record from "${deleteTarget.companyName}".`
      });
      setDeleteTarget(null);
      await loadList();
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({ type: 'error', message: err.message || 'Unable to delete record.' });
    } finally {
      setDeleting(false);
    }
  };

  const statusOptions = activeTab === 'customizations' ? CUSTOM_STATUS_OPTIONS : ENQUIRY_STATUS_OPTIONS;
  const filterOptions = statusOptions.filter(
    (opt) => !opt.legacy || (countsByStatus[opt.key] || 0) > 0 || statusFilter === opt.key
  );
  const totalCount = Object.values(countsByStatus).reduce((sum, n) => sum + n, 0);
  const contactName = (item) => item.contactName || item.customerName;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Enquiry &amp; Customization Queue</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review B2B quote/contact enquiries and custom printed tape requests with audit history.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => switchTab('enquiries')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'enquiries'
                ? 'bg-[#0B4F9C] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Quote &amp; Contact Enquiries
          </button>
          <button
            type="button"
            onClick={() => switchTab('customizations')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'customizations'
                ? 'bg-[#0B4F9C] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Custom Printing Requests
          </button>
        </div>
      </div>

      {!canManage && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          Viewing in read-only mode (<code>{admin?.role}</code>). Workflow updates and deletions
          require <code>admin</code> or <code>super_admin</code> permissions.
        </div>
      )}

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

      {/* Status Filter Pills + Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusParam('')}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              !statusFilter
                ? 'border-[#0B4F9C] bg-blue-50 text-[#0B4F9C]'
                : 'border-slate-300 bg-white text-slate-700 hover:border-[#0B4F9C]/50'
            }`}
          >
            All ({totalCount})
          </button>
          {filterOptions.map((opt) => {
            const active = statusFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setStatusParam(opt.key)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-[#0B4F9C] bg-blue-50 text-[#0B4F9C]'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-[#0B4F9C]/50'
                }`}
              >
                {opt.label} ({countsByStatus[opt.key] ?? 0})
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search company, contact, or email..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:w-72"
        />
      </div>

      {error ? (
        <StateMessage
          variant="error"
          title="Unable to Load Queue"
          message={error}
          actionLabel="Retry"
          onAction={loadList}
        />
      ) : loading ? (
        <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : records.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No Records Found"
          message="No submissions match the selected tab or filter criteria."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Table */}
          <div
            className={`overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs ${
              selected ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}
          >
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-3.5">Company / Contact</th>
                  <th className={`px-3 py-3.5 ${selected ? 'hidden 2xl:table-cell' : ''}`}>
                    {activeTab === 'customizations' ? 'Tape Specs' : 'Requirement / Type'}
                  </th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-3 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {records.map((item) => {
                  const meta = statusOptions.find((s) => s.key === item.status);
                  const isSelected = selected?._id === item._id;
                  return (
                    <tr
                      key={item._id}
                      className={isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/80'}
                    >
                      <td className="px-3 py-3.5">
                        <p className="max-w-[170px] truncate font-semibold text-slate-900">{item.companyName}</p>
                        <p className="max-w-[170px] truncate text-xs text-slate-500">
                          {contactName(item)} &middot; {item.email}
                        </p>
                      </td>
                      <td className={`px-3 py-3.5 text-xs text-slate-700 ${selected ? 'hidden 2xl:table-cell' : ''}`}>
                        {activeTab === 'customizations' ? (
                          <span>
                            {item.tapeSize} &middot; {item.baseColor || 'Standard'}
                          </span>
                        ) : (
                          <span>
                            {item.product?.name || item.category?.name || item.enquiryType || 'General'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <StatusBadge
                          tone={meta?.tone || 'neutral'}
                          label={meta?.label || item.status}
                        />
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetail(item)}
                            className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:bg-blue-100"
                          >
                            Inspect
                          </button>
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Detail & Status Update Panel */}
          {selected && (
            <aside className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {selected.companyName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Submitted {new Date(selected.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  Close
                </button>
              </div>

              {/* Direct Customer Contact Shortcuts */}
              <div className="flex flex-wrap gap-2">
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: Bluemoon Tapes Enquiry - ${selected.companyName}`)}`}
                  className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#0B4F9C] hover:bg-blue-100"
                >
                  Email Customer
                </a>
                {selected.phone && (
                  <>
                    <a
                      href={`tel:${selected.phone}`}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C]"
                    >
                      Call ({selected.phone})
                    </a>
                    {cleanWhatsAppDigits(selected.phone) && (
                      <a
                        href={`https://wa.me/${cleanWhatsAppDigits(selected.phone)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        WhatsApp
                      </a>
                    )}
                  </>
                )}
              </div>

              <dl className="space-y-2.5 text-xs">
                <div>
                  <dt className="text-slate-500">Contact</dt>
                  <dd className="font-medium text-slate-900">
                    {contactName(selected)} ({selected.email})
                  </dd>
                </div>
                {selected.location && (
                  <div>
                    <dt className="text-slate-500">Location</dt>
                    <dd className="text-slate-900">{selected.location}</dd>
                  </div>
                )}
                {(selected.requiredQuantity || selected.estimatedQuantity) && (
                  <div>
                    <dt className="text-slate-500">Required Quantity</dt>
                    <dd className="text-slate-900">
                      {selected.requiredQuantity || selected.estimatedQuantity}
                    </dd>
                  </div>
                )}
                {selected.tapeSize && (
                  <div>
                    <dt className="text-slate-500">Tape Size / Width</dt>
                    <dd className="text-slate-900">{selected.tapeSize}</dd>
                  </div>
                )}
                {selected.baseColor && (
                  <div>
                    <dt className="text-slate-500">Base Colour / Printing Option</dt>
                    <dd className="text-slate-900">
                      {selected.baseColor}
                      {selected.printingOption ? ` — ${selected.printingOption}` : ''}
                    </dd>
                  </div>
                )}
                {selected.logoText && (
                  <div>
                    <dt className="text-slate-500">Logo / Print Text</dt>
                    <dd className="text-slate-900">{selected.logoText}</dd>
                  </div>
                )}
                {selected.customizationRequirements && (
                  <div>
                    <dt className="text-slate-500">Customization Details</dt>
                    <dd className="text-slate-900">{selected.customizationRequirements}</dd>
                  </div>
                )}
                {(selected.product || selected.category) && (
                  <div>
                    <dt className="text-slate-500">Product / Category</dt>
                    <dd className="font-medium text-[#0B4F9C]">
                      {selected.product?.name || '—'}
                      {selected.category?.name ? ` (${selected.category.name})` : ''}
                    </dd>
                  </div>
                )}
                {(selected.message || selected.requirements) && (
                  <div>
                    <dt className="text-slate-500">Customer Requirement</dt>
                    <dd className="mt-1 whitespace-pre-line rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-800">
                      {selected.message || selected.requirements}
                    </dd>
                  </div>
                )}
                {Array.isArray(selected.artworkFiles) && selected.artworkFiles.length > 0 && (
                  <div>
                    <dt className="text-slate-500">Uploaded Artwork Files</dt>
                    <dd className="mt-1 space-y-1">
                      {selected.artworkFiles.map((file, idx) => (
                        <a
                          key={`${file.filename}-${idx}`}
                          href={file.url}
                          download={file.originalName || file.filename}
                          className="block rounded border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 font-medium text-[#0B4F9C] hover:bg-blue-100"
                        >
                          Download {file.originalName || file.filename}
                        </a>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Status History */}
              {Array.isArray(selected.statusHistory) && selected.statusHistory.length > 0 && (
                <div className="border-t border-slate-200 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Status History
                  </h3>
                  <ul className="mt-2 space-y-2 text-xs">
                    {selected.statusHistory.map((entry, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold uppercase text-slate-800">
                            {entry.status}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(entry.changedAt).toLocaleString()}
                          </span>
                        </div>
                        {entry.note && <p className="mt-0.5 text-slate-600">{entry.note}</p>}
                        {entry.changedBy?.name && (
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            By {entry.changedBy.name}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {canManage && (
                <form
                  onSubmit={handleSaveUpdate}
                  className="space-y-3 border-t border-slate-200 pt-4"
                >
                  <div>
                    <label htmlFor="enq-status" className="block text-xs font-medium text-slate-700">
                      Workflow Status
                    </label>
                    <select
                      id="enq-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="enq-statusNote" className="block text-xs font-medium text-slate-700">
                      Status Change Remark <span className="text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="enq-statusNote"
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="e.g., Shared quotation PDF over email"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label htmlFor="enq-notes" className="block text-xs font-medium text-slate-700">
                      Internal Admin Notes
                    </label>
                    <textarea
                      id="enq-notes"
                      rows={3}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Record follow-up notes, quotation reference, etc."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1366C2] disabled:opacity-50"
                  >
                    {saving ? 'Saving Update...' : 'Save Status & Notes'}
                  </button>
                </form>
              )}
            </aside>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Submission"
        message={`Are you sure you want to delete the record from "${deleteTarget?.companyName}"?`}
        confirmLabel="Delete Record"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

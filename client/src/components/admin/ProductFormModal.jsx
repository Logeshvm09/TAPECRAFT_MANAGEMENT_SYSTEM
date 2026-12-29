import { useEffect, useState } from 'react';
import ProductImageManager from './ProductImageManager';
import { createProduct, updateProduct, uploadDatasheetPdf } from '../../services/api';

function buildInitialState(product, categories) {
  if (!product) {
    return {
      name: '',
      slug: '',
      sku: '',
      category: categories[0]?._id || '',
      shortDescription: '',
      description: '',
      availableSizesText: '',
      availableColoursText: '',
      moq: '',
      datasheet: { url: '', filename: '', title: '' },
      specifications: [],
      customAttributesList: [],
      applicationsText: '',
      images: [],
      colorHex: '#0B4F9C',
      coreColorHex: '#a17c58',
      opacity: 0.95,
      isFeatured: false,
      isActive: true
    };
  }

  const customAttrs = product.customAttributes
    ? Object.entries(product.customAttributes).map(([key, value]) => ({ key, value }))
    : [];

  return {
    name: product.name || '',
    slug: product.slug || '',
    sku: product.sku || '',
    category: product.category?._id || product.category || categories[0]?._id || '',
    shortDescription: product.shortDescription || '',
    description: product.description || '',
    availableSizesText: Array.isArray(product.availableSizes)
      ? product.availableSizes.join(', ')
      : '',
    availableColoursText: Array.isArray(product.availableColours)
      ? product.availableColours.join(', ')
      : '',
    moq: product.moq || '',
    datasheet: {
      url: product.datasheet?.url || '',
      filename: product.datasheet?.filename || '',
      title: product.datasheet?.title || ''
    },
    specifications: Array.isArray(product.specifications) ? product.specifications : [],
    customAttributesList: customAttrs,
    applicationsText: Array.isArray(product.applications) ? product.applications.join(', ') : '',
    images: Array.isArray(product.images) ? product.images : [],
    colorHex: product.viewerConfig?.colorHex || '#0B4F9C',
    coreColorHex: product.viewerConfig?.coreColorHex || '#a17c58',
    opacity: product.viewerConfig?.opacity ?? 0.95,
    isFeatured: Boolean(product.isFeatured),
    isActive: Boolean(product.isActive)
  };
}

function splitCommaList(text) {
  return String(text || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Add/Edit Product modal with flexible specifications, sizes/colours/MOQ,
 * PDF datasheet upload, Three.js viewer configuration, and multi-image management.
 */
export default function ProductFormModal({ product, categories, onClose, onSaved }) {
  const isEditing = Boolean(product?._id);
  const [form, setForm] = useState(() => buildInitialState(product, categories));
  const [saving, setSaving] = useState(false);
  const [uploadingDatasheet, setUploadingDatasheet] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, onClose]);

  const addSpecRow = () => {
    setForm((p) => ({
      ...p,
      specifications: [...p.specifications, { label: '', value: '', unit: '' }]
    }));
  };

  const updateSpecRow = (idx, field, value) => {
    setForm((p) => ({
      ...p,
      specifications: p.specifications.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      )
    }));
  };

  const removeSpecRow = (idx) => {
    setForm((p) => ({
      ...p,
      specifications: p.specifications.filter((_, i) => i !== idx)
    }));
  };

  const addAttributeRow = () => {
    setForm((p) => ({
      ...p,
      customAttributesList: [...p.customAttributesList, { key: '', value: '' }]
    }));
  };

  const updateAttributeRow = (idx, field, value) => {
    setForm((p) => ({
      ...p,
      customAttributesList: p.customAttributesList.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      )
    }));
  };

  const removeAttributeRow = (idx) => {
    setForm((p) => ({
      ...p,
      customAttributesList: p.customAttributesList.filter((_, i) => i !== idx)
    }));
  };

  const handleDatasheetUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setFormError('');
    if (file.type !== 'application/pdf') {
      setFormError('Only PDF files are allowed for product datasheets.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError('Datasheet PDF exceeds the 10 MB limit.');
      return;
    }

    setUploadingDatasheet(true);
    try {
      const res = await uploadDatasheetPdf(file);
      const uploaded = res.data;
      setForm((p) => ({
        ...p,
        datasheet: {
          url: uploaded.url,
          filename: uploaded.filename,
          title: p.datasheet.title || uploaded.originalName || `${p.name || 'Product'} Datasheet`
        }
      }));
    } catch (err) {
      setFormError(err.message || 'Unable to upload datasheet PDF.');
    } finally {
      setUploadingDatasheet(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (form.name.trim().length < 2) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }
    if (!form.category) {
      setFormError('Please select a product category (create one first if none exist).');
      return;
    }

    const cleanedSpecs = form.specifications
      .map((s) => ({
        label: s.label.trim(),
        value: s.value.trim(),
        unit: (s.unit || '').trim()
      }))
      .filter((s) => s.label && s.value);

    const customAttributes = {};
    for (const entry of form.customAttributesList) {
      const k = entry.key.trim();
      const v = entry.value.trim();
      if (k && v) customAttributes[k] = v;
    }

    const payload = {
      name: form.name.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      sku: form.sku.trim(),
      category: form.category,
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      availableSizes: splitCommaList(form.availableSizesText),
      availableColours: splitCommaList(form.availableColoursText),
      moq: form.moq.trim(),
      datasheet: form.datasheet.url
        ? {
            url: form.datasheet.url,
            filename: form.datasheet.filename,
            title: form.datasheet.title.trim()
          }
        : { url: '', filename: '', title: '' },
      specifications: cleanedSpecs,
      customAttributes,
      applications: splitCommaList(form.applicationsText),
      images: form.images,
      viewerConfig: {
        colorHex: form.colorHex,
        coreColorHex: form.coreColorHex,
        opacity: Number(form.opacity) || 0.95
      },
      isFeatured: Boolean(form.isFeatured),
      isActive: Boolean(form.isActive)
    };

    setSaving(true);
    try {
      const res = isEditing
        ? await updateProduct(product._id, payload)
        : await createProduct(payload);
      onSaved(res.data, isEditing);
    } catch (err) {
      setFormError(err.message || 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="my-6 w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h2 id="product-modal-title" className="text-lg font-semibold text-slate-900">
            {isEditing ? `Edit Product: ${product.name}` : 'Create New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2.5 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          {formError && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prod-name" className="block text-xs font-medium text-slate-700">
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="prod-category" className="block text-xs font-medium text-slate-700">
                Category *
              </label>
              <select
                id="prod-category"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                {categories.length === 0 ? (
                  <option value="">No categories available</option>
                ) : (
                  categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                      {!cat.isActive ? ' (Inactive)' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label htmlFor="prod-sku" className="block text-xs font-medium text-slate-700">
                SKU <span className="text-slate-400">(optional)</span>
              </label>
              <input
                id="prod-sku"
                type="text"
                value={form.sku}
                onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="prod-slug" className="block text-xs font-medium text-slate-700">
                Slug <span className="text-slate-400">(auto if blank)</span>
              </label>
              <input
                id="prod-slug"
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prod-short" className="block text-xs font-medium text-slate-700">
              Short Summary
            </label>
            <input
              id="prod-short"
              type="text"
              value={form.shortDescription}
              onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-medium text-slate-700">
              Full Description
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Sizes, Colours, MOQ, Applications */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prod-sizes" className="block text-xs font-medium text-slate-700">
                Available Sizes <span className="text-slate-400">(comma-separated)</span>
              </label>
              <input
                id="prod-sizes"
                type="text"
                value={form.availableSizesText}
                onChange={(e) => setForm((p) => ({ ...p, availableSizesText: e.target.value }))}
                placeholder="e.g. 24mm x 65m, 48mm x 65m, 72mm x 100m"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="prod-colours" className="block text-xs font-medium text-slate-700">
                Available Colours <span className="text-slate-400">(comma-separated)</span>
              </label>
              <input
                id="prod-colours"
                type="text"
                value={form.availableColoursText}
                onChange={(e) => setForm((p) => ({ ...p, availableColoursText: e.target.value }))}
                placeholder="e.g. Transparent, Brown, Milky White"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="prod-moq" className="block text-xs font-medium text-slate-700">
                Minimum Order Quantity (MOQ) <span className="text-slate-400">(optional)</span>
              </label>
              <input
                id="prod-moq"
                type="text"
                value={form.moq}
                onChange={(e) => setForm((p) => ({ ...p, moq: e.target.value }))}
                placeholder="e.g. 10 Cartons"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label htmlFor="prod-apps" className="block text-xs font-medium text-slate-700">
                Applications <span className="text-slate-400">(comma-separated, optional)</span>
              </label>
              <input
                id="prod-apps"
                type="text"
                value={form.applicationsText}
                onChange={(e) => setForm((p) => ({ ...p, applicationsText: e.target.value }))}
                placeholder="e.g. Carton sealing, Heavy bundling"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          {/* PDF Datasheet Upload */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Product Datasheet (PDF)
                </p>
                <p className="text-[11px] text-slate-500">
                  Optional verified PDF technical sheet (max 10 MB)
                </p>
              </div>
              <label className="cursor-pointer rounded-lg border border-[#0B4F9C]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4F9C] shadow-xs transition hover:bg-blue-50">
                {uploadingDatasheet ? 'Uploading PDF...' : form.datasheet.url ? 'Replace PDF' : '+ Upload PDF'}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={uploadingDatasheet}
                  onChange={handleDatasheetUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {form.datasheet.url ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <input
                    type="text"
                    value={form.datasheet.title}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        datasheet: { ...p.datasheet, title: e.target.value }
                      }))
                    }
                    placeholder="Datasheet display title"
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900"
                  />
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    {form.datasheet.url}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={form.datasheet.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:bg-blue-100"
                  >
                    Preview PDF
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        datasheet: { url: '', filename: '', title: '' }
                      }))
                    }
                    className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No PDF datasheet attached.</p>
            )}
          </div>

          {/* Flexible Optional Specifications */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Flexible Specifications (Optional)
              </p>
              <button
                type="button"
                onClick={addSpecRow}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:border-[#0B4F9C] hover:bg-blue-50"
              >
                + Add Spec Row
              </button>
            </div>

            {form.specifications.length === 0 ? (
              <p className="text-xs text-slate-500">No specifications added.</p>
            ) : (
              <div className="space-y-2">
                {form.specifications.map((spec, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-12">
                    <input
                      type="text"
                      value={spec.label}
                      onChange={(e) => updateSpecRow(idx, 'label', e.target.value)}
                      placeholder="Label"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B4F9C] focus:outline-none sm:col-span-5"
                    />
                    <input
                      type="text"
                      value={spec.value}
                      onChange={(e) => updateSpecRow(idx, 'value', e.target.value)}
                      placeholder="Value"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B4F9C] focus:outline-none sm:col-span-4"
                    />
                    <input
                      type="text"
                      value={spec.unit || ''}
                      onChange={(e) => updateSpecRow(idx, 'unit', e.target.value)}
                      placeholder="Unit"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B4F9C] focus:outline-none sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => removeSpecRow(idx)}
                      className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 sm:col-span-1"
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Custom Attributes */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Custom Attributes (Optional)
              </p>
              <button
                type="button"
                onClick={addAttributeRow}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:border-[#0B4F9C] hover:bg-blue-50"
              >
                + Add Attribute
              </button>
            </div>

            {form.customAttributesList.length === 0 ? (
              <p className="text-xs text-slate-500">No custom attributes added.</p>
            ) : (
              <div className="space-y-2">
                {form.customAttributesList.map((attr, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-12">
                    <input
                      type="text"
                      value={attr.key}
                      onChange={(e) => updateAttributeRow(idx, 'key', e.target.value)}
                      placeholder="Attribute key"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B4F9C] focus:outline-none sm:col-span-5"
                    />
                    <input
                      type="text"
                      value={attr.value}
                      onChange={(e) => updateAttributeRow(idx, 'value', e.target.value)}
                      placeholder="Attribute value"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B4F9C] focus:outline-none sm:col-span-6"
                    />
                    <button
                      type="button"
                      onClick={() => removeAttributeRow(idx)}
                      className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 sm:col-span-1"
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Three.js Viewer Config */}
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prod-color" className="block text-xs font-medium text-slate-700">
                3D Roll Color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="prod-color"
                  type="color"
                  value={form.colorHex}
                  onChange={(e) => setForm((p) => ({ ...p, colorHex: e.target.value }))}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white"
                />
                <input
                  type="text"
                  value={form.colorHex}
                  onChange={(e) => setForm((p) => ({ ...p, colorHex: e.target.value }))}
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-[#0B4F9C] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prod-core-color" className="block text-xs font-medium text-slate-700">
                3D Inner Core Color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="prod-core-color"
                  type="color"
                  value={form.coreColorHex}
                  onChange={(e) => setForm((p) => ({ ...p, coreColorHex: e.target.value }))}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white"
                />
                <input
                  type="text"
                  value={form.coreColorHex}
                  onChange={(e) => setForm((p) => ({ ...p, coreColorHex: e.target.value }))}
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-[#0B4F9C] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prod-opacity" className="block text-xs font-medium text-slate-700">
                3D Film Opacity ({form.opacity})
              </label>
              <input
                id="prod-opacity"
                type="range"
                min="0.2"
                max="1"
                step="0.05"
                value={form.opacity}
                onChange={(e) => setForm((p) => ({ ...p, opacity: Number(e.target.value) }))}
                className="mt-3 w-full accent-[#0B4F9C]"
              />
            </div>
          </div>

          {/* Product Images */}
          <ProductImageManager
            images={form.images}
            onChange={(nextImages) => setForm((p) => ({ ...p, images: nextImages }))}
          />

          {/* Status Toggles & Save */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-[#0B4F9C] focus:ring-[#0B4F9C]"
                />
                Active (published)
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-[#0B4F9C] focus:ring-[#0B4F9C]"
                />
                Featured on Homepage
              </label>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingDatasheet}
                className="rounded-lg bg-[#0B4F9C] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1366C2] disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StateMessage from '../../components/common/StateMessage';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  createCategory,
  deleteCategory,
  fetchAdminCategories,
  updateCategory,
  uploadMediaFiles
} from '../../services/api';

const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
  image: { url: '', alt: '' },
  displayOrder: 0,
  isActive: true
};

export default function AdminCategoriesPage() {
  const { admin } = useAuth();
  const canDelete = ['super_admin', 'admin'].includes(admin?.role);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminCategories();
      setCategories(res.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (category) => {
    setEditingId(category._id);
    setForm({
      name: category.name || '',
      slug: category.slug || '',
      description: category.description || '',
      image: {
        url: category.image?.url || '',
        alt: category.image?.alt || ''
      },
      displayOrder: category.displayOrder ?? 0,
      isActive: Boolean(category.isActive)
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setFormError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Category image must be JPEG, PNG, or WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Category image exceeds 5 MB.');
      return;
    }

    setUploadingImg(true);
    try {
      const res = await uploadMediaFiles([file]);
      const uploaded = res.data?.[0];
      if (uploaded?.url) {
        setForm((p) => ({
          ...p,
          image: { url: uploaded.url, alt: p.image.alt || p.name || 'Category image' }
        }));
      }
    } catch (err) {
      setFormError(err.message || 'Category image upload failed.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError('');
    setFeedback({ type: '', message: '' });

    if (form.name.trim().length < 2) {
      setFormError('Category name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        description: form.description.trim(),
        image: {
          url: form.image.url.trim(),
          alt: form.image.alt.trim()
        },
        displayOrder: Number(form.displayOrder) || 0,
        isActive: Boolean(form.isActive)
      };

      if (editingId) {
        await updateCategory(editingId, payload);
        setFeedback({ type: 'success', message: `Updated category "${payload.name}".` });
      } else {
        await createCategory(payload);
        setFeedback({ type: 'success', message: `Created category "${payload.name}".` });
      }

      setFormOpen(false);
      await loadCategories();
    } catch (err) {
      setFormError(err.message || 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (category) => {
    setFeedback({ type: '', message: '' });
    try {
      await updateCategory(category._id, { isActive: !category.isActive });
      setFeedback({
        type: 'success',
        message: `Category "${category.name}" is now ${!category.isActive ? 'active' : 'inactive'}.`
      });
      await loadCategories();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update category status.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteCategory(deleteTarget._id);
      setFeedback({
        type: 'success',
        message: `Deleted category "${deleteTarget.name}".`
      });
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({
        type: 'error',
        message: err.message || 'Unable to delete category.'
      });
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:ring-2 focus:ring-blue-100 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Product Categories</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage product categories, display images, and ordering stored in MongoDB.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1366C2]"
        >
          + Add Category
        </button>
      </div>

      {feedback.message && (
        <div
          role="alert"
          className={`rounded-xl border p-3.5 text-sm font-medium ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {formOpen && (
        <form
          onSubmit={handleSave}
          noValidate
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Category' : 'New Product Category'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="cat-name" className="block text-xs font-semibold text-slate-700">
                Category Name *
              </label>
              <input
                id="cat-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Category name"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cat-slug" className="block text-xs font-semibold text-slate-700">
                URL Slug <span className="text-slate-400">(auto-generated if blank)</span>
              </label>
              <input
                id="cat-slug"
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                placeholder="e.g. bopp-tapes"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="cat-order" className="block text-xs font-semibold text-slate-700">
                Display Order
              </label>
              <input
                id="cat-order"
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="cat-description" className="block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              id="cat-description"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Optional description"
              className={inputClass}
            />
          </div>

          {/* Category Image Upload */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Category Image (Optional)
                </p>
                <p className="text-[11px] text-slate-500">JPEG, PNG, or WebP (max 5 MB)</p>
              </div>
              <label className="cursor-pointer rounded-lg border border-[#0B4F9C]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B4F9C] shadow-xs hover:bg-blue-50">
                {uploadingImg ? 'Uploading...' : form.image.url ? 'Change Image' : '+ Upload Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingImg}
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {form.image.url && (
              <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-white p-3">
                <img
                  src={form.image.url}
                  alt={form.image.alt || form.name || 'Category preview'}
                  className="h-16 w-24 rounded-md border border-slate-200 object-cover"
                />
                <input
                  type="text"
                  value={form.image.alt}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, image: { ...p.image, alt: e.target.value } }))
                  }
                  placeholder="Image alt text"
                  className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, image: { url: '', alt: '' } }))}
                  className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-[#0B4F9C]"
              />
              Active (visible on public website)
            </label>

            <button
              type="submit"
              disabled={saving || uploadingImg}
              className="rounded-lg bg-[#0B4F9C] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1366C2] disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>
      )}

      {error ? (
        <StateMessage
          variant="error"
          title="Unable to Load Categories"
          message={error}
          actionLabel="Retry"
          onAction={loadCategories}
        />
      ) : loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : categories.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No Categories Created Yet"
          message="Create your first product category using the Add Category button above."
          actionLabel="+ Add Category"
          onAction={openCreateForm}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Category</th>
                <th className="px-4 py-3.5">Slug</th>
                <th className="px-4 py-3.5">Order</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <tr key={cat._id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {cat.image?.url ? (
                        <img
                          src={cat.image.url}
                          alt={cat.image.alt || cat.name}
                          className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-blue-50 text-xs font-bold text-[#0B4F9C]">
                          {cat.name?.[0] || 'C'}
                        </span>
                      )}
                      <div>
                        <p className="font-semibold text-slate-900">{cat.name}</p>
                        {cat.description && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                            {cat.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-slate-600">{cat.slug}</td>
                  <td className="px-4 py-4 text-slate-700">{cat.displayOrder}</td>
                  <td className="px-4 py-4">
                    <StatusBadge
                      tone={cat.isActive ? 'success' : 'neutral'}
                      label={cat.isActive ? 'Active' : 'Inactive'}
                    />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(cat)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
                      >
                        {cat.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(cat)}
                        className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#0B4F9C] hover:bg-blue-100"
                      >
                        Edit
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Deletion is blocked if any products reference this category.`}
        confirmLabel="Delete Category"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

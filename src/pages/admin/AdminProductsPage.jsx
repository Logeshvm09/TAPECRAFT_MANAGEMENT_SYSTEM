import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductFormModal from '../../components/admin/ProductFormModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StateMessage from '../../components/common/StateMessage';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  deleteProduct,
  fetchAdminCategories,
  fetchAdminProducts,
  updateProduct
} from '../../services/api';

export default function AdminProductsPage() {
  const { admin } = useAuth();
  const canDelete = ['super_admin', 'admin'].includes(admin?.role);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [failedThumbs, setFailedThumbs] = useState({});

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catsRes, prodsRes] = await Promise.all([
        fetchAdminCategories(),
        fetchAdminProducts({
          category: categoryFilter,
          search: debouncedSearch,
          limit: 50
        })
      ]);
      setCategories(catsRes.data || []);
      setProducts(prodsRes.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleSaved = async (savedProduct, wasEdit) => {
    setModalOpen(false);
    setFeedback({
      type: 'success',
      message: `${wasEdit ? 'Updated' : 'Created'} product "${savedProduct.name}".`
    });
    await loadData();
  };

  const handleQuickToggle = async (product, field) => {
    setFeedback({ type: '', message: '' });
    try {
      await updateProduct(product._id, { [field]: !product[field] });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to update product.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteProduct(deleteTarget._id);
      setFeedback({ type: 'success', message: `Deleted product "${deleteTarget.name}".` });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({ type: 'error', message: err.message || 'Unable to delete product.' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Product Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage products, optional specs, Three.js settings, and product images.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1366C2]"
        >
          + Add Product
        </button>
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

      {/* Search & Category Filter */}
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name or SKU..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100 sm:w-72"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0B4F9C] focus:outline-none focus:ring-2 focus:ring-blue-100"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <StateMessage
          variant="error"
          title="Unable to Load Products"
          message={error}
          actionLabel="Retry"
          onAction={loadData}
        />
      ) : loading ? (
        <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : products.length === 0 ? (
        <StateMessage
          variant="empty"
          title="No Products Found"
          message="Add a product using the button above (ensure at least one category exists first)."
          actionLabel="+ Add Product"
          onAction={openCreateModal}
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Product</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Images</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {products.map((prod) => (
                <tr key={prod._id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {prod.images?.[0]?.url && !failedThumbs[prod._id] ? (
                        <img
                          src={prod.images[0].url}
                          alt={prod.name}
                          loading="lazy"
                          onError={() => setFailedThumbs((prev) => ({ ...prev, [prod._id]: true }))}
                          className="h-10 w-10 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <span
                          className="h-10 w-10 shrink-0 rounded-lg border border-slate-200"
                          style={{ backgroundColor: prod.viewerConfig?.colorHex || '#0B4F9C' }}
                        />
                      )}
                      <div>
                        <p className="font-semibold text-slate-900">{prod.name}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {prod.sku || prod.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-slate-700">{prod.category?.name || '—'}</td>
                  <td className="px-4 py-4 text-xs text-slate-500">
                    {prod.images?.length || 0} file(s)
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge
                        tone={prod.isActive ? 'success' : 'neutral'}
                        label={prod.isActive ? 'Active' : 'Hidden'}
                      />
                      {prod.isFeatured && <StatusBadge tone="info" label="Featured" />}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-2">
                      {prod.isActive && (
                        <Link
                          to={`/products/${prod.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
                        >
                          View
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => handleQuickToggle(prod, 'isFeatured')}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
                      >
                        {prod.isFeatured ? 'Unfeature' : 'Feature'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(prod)}
                        className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#0B4F9C] hover:bg-blue-100"
                      >
                        Edit
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(prod)}
                          className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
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

      {modalOpen && (
        <ProductFormModal
          product={editingProduct}
          categories={categories}
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete Product"
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

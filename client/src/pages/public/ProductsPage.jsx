import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import StateMessage from '../../components/common/StateMessage';
import ProductCard from '../../components/products/ProductCard';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { fetchCategories, fetchProducts } from '../../services/api';

export default function ProductsPage() {
  useDocumentMeta(
    'Product Catalogue',
    'Browse BOPP, masking, colour, kraft paper, custom-printed tapes, and packaging products supplied by Bluemoon Tapes.'
  );

  const [searchParams, setSearchParams] = useSearchParams();

  const selectedCategory = searchParams.get('category') || '';
  const urlSearch = searchParams.get('search') || '';
  const featuredOnly = searchParams.get('featured') === 'true';
  const currentPage = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 9, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const loadCatalogue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, prodRes] = await Promise.all([
        fetchCategories(),
        fetchProducts({
          category: selectedCategory,
          search: urlSearch,
          featured: featuredOnly,
          page: currentPage,
          limit: 9
        })
      ]);
      setCategories(catRes.data || []);
      setProducts(prodRes.data || []);
      setPagination(prodRes.pagination || { total: 0, page: 1, limit: 9, totalPages: 0 });
    } catch (err) {
      setError(err.message || 'Unable to load product catalogue.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, urlSearch, featuredOnly, currentPage]);

  useEffect(() => {
    loadCatalogue();
  }, [loadCatalogue]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (!value) next.delete(key);
      else next.set(key, String(value));
    });
    setSearchParams(next);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    updateParams({ search: searchInput.trim(), page: '' });
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(selectedCategory || urlSearch || featuredOnly);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
            Our Products
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
            Product Catalogue
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Browse our range of adhesive and packaging tape products.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              to="/customization"
              className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0B4F9C] hover:bg-blue-100"
            >
              Custom Printed Tapes &rarr;
            </Link>
            <Link
              to="/request-sample"
              className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Request Product Sample &rarr;
            </Link>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 md:w-96">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or SKU..."
            aria-label="Search products"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:ring-2 focus:ring-blue-100 focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-[#0B4F9C] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1366C2]"
          >
            Search
          </button>
        </form>
      </div>

      {/* Category & Featured Filter Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filters">
          <button
            type="button"
            onClick={() => updateParams({ category: '', page: '' })}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              !selectedCategory
                ? 'border-[#0B4F9C] bg-[#0B4F9C] text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug || selectedCategory === cat._id;
            return (
              <button
                key={cat._id}
                type="button"
                onClick={() => updateParams({ category: cat.slug, page: '' })}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[#0B4F9C] bg-[#0B4F9C] text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={featuredOnly}
              onChange={(e) => updateParams({ featured: e.target.checked ? 'true' : '', page: '' })}
              className="h-4 w-4 rounded border-slate-300 text-[#0B4F9C] focus:ring-[#0B4F9C]"
            />
            Featured only
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-[#0B4F9C] hover:text-[#1366C2]"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Catalogue Content */}
      <div className="mt-8">
        {error ? (
          <StateMessage
            variant="error"
            title="Failed to Load Products"
            message={error}
            actionLabel="Retry"
            onAction={loadCatalogue}
          />
        ) : loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <StateMessage
            variant="empty"
            title={hasActiveFilters ? 'No Matching Products Found' : 'No Products Published Yet'}
            message={
              hasActiveFilters
                ? 'Try clearing your search term or selecting a different category.'
                : 'No products are listed at the moment. Please contact us or request a quote for our current range of adhesive and packaging tapes.'
            }
            actionLabel={hasActiveFilters ? 'Clear Filters' : undefined}
            onAction={hasActiveFilters ? handleResetFilters : undefined}
          />
        ) : (
          <>
            <p className="mb-4 text-xs font-medium text-slate-500">
              Showing {products.length} of {pagination.total} product(s)
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => updateParams({ page: currentPage - 1 })}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0B4F9C] disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-xs font-medium text-slate-600">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= pagination.totalPages}
                  onClick={() => updateParams({ page: currentPage + 1 })}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0B4F9C] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

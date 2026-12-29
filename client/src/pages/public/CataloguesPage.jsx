import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StateMessage from '../../components/common/StateMessage';
import { useSiteContent } from '../../context/SiteContentContext';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { fetchProducts } from '../../services/api';
import { findContentSection } from '../../utils/validators';

export default function CataloguesPage() {
  useDocumentMeta(
    'Product Catalogues & Datasheets',
    'Download published product technical datasheets and B2B tape catalogues from Bluemoon Tapes.'
  );

  const { sections } = useSiteContent();
  const catalogueSection = findContentSection(sections, 'catalogues');

  const [productsWithDocs, setProductsWithDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDatasheets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchProducts({ limit: 100 });
      const items = (res.data || []).filter((prod) => Boolean(prod.datasheet?.url));
      setProductsWithDocs(items);
    } catch (err) {
      setError(err.message || 'Unable to load product datasheets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDatasheets();
  }, [loadDatasheets]);

  const cmsLinks = Array.isArray(catalogueSection?.items) ? catalogueSection.items : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
          Documentation Downloads
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {catalogueSection?.title || 'Product Catalogues & Datasheets'}
        </h1>
        <p className="mt-3 text-base text-slate-600">
          {catalogueSection?.subtitle || 'Download product datasheets and company brochures.'}
        </p>
      </div>

      <div className="mt-10 space-y-8">
        {error ? (
          <StateMessage
            variant="error"
            title="Unable to Load Datasheets"
            message={error}
            actionLabel="Retry"
            onAction={loadDatasheets}
          />
        ) : loading ? (
          <div className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : productsWithDocs.length === 0 && cmsLinks.length === 0 ? (
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <p className="text-sm text-slate-600">
              No datasheets or catalogues are available for download at the moment. Please contact
              us or submit a quote request for product specifications.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/products"
                className="rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1366C2]"
              >
                Browse Product Catalogue
              </Link>
              <Link
                to="/request-quote"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C]"
              >
                Request Specification Sheet via Quote Form
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {productsWithDocs.map((prod) => (
              <div
                key={prod._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <span className="rounded bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4F9C]">
                    {prod.category?.name || 'Product Datasheet'}
                  </span>
                  <h2 className="mt-3 text-base font-bold text-slate-900">{prod.name}</h2>
                  <p className="mt-1 text-xs text-slate-600">
                    {prod.datasheet.title || prod.datasheet.filename || 'Technical Datasheet (PDF)'}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Link
                    to={`/products/${prod.slug}`}
                    className="text-xs font-semibold text-slate-600 hover:text-[#0B4F9C]"
                  >
                    View Product
                  </Link>
                  <a
                    href={prod.datasheet.url}
                    target="_blank"
                    rel="noreferrer"
                    download={prod.datasheet.filename || undefined}
                    className="rounded-lg bg-[#0B4F9C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1366C2]"
                  >
                    Download PDF
                  </a>
                </div>
              </div>
            ))}

            {cmsLinks.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <span className="rounded bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    Company Brochure
                  </span>
                  <h2 className="mt-3 text-base font-bold text-slate-900">{item.label}</h2>
                  {item.description && (
                    <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                  )}
                </div>
                {item.link && (
                  <div className="mt-5 border-t border-slate-100 pt-3">
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block rounded-lg bg-[#0B4F9C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1366C2]"
                    >
                      Open Document
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EnquiryForm from '../../components/common/EnquiryForm';
import StateMessage from '../../components/common/StateMessage';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { fetchProductByIdOrSlug } from '../../services/api';

const TapeRollCanvas = lazy(() => import('../../components/three/TapeRollCanvas'));

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [failedImages, setFailedImages] = useState({});

  useDocumentMeta(
    product?.name || 'Product Details',
    product?.shortDescription || 'Inspect adhesive tape product specifications, available sizes, colours, and datasheets at Bluemoon Tapes.'
  );

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    setNotFound(false);
    try {
      const response = await fetchProductByIdOrSlug(slug);
      setProduct(response.data);
    } catch (err) {
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setError(err.message || 'Unable to load product details.');
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <StateMessage
          variant="empty"
          title="Product Not Found"
          message="This product may have been removed or is no longer active in the catalogue."
          actionLabel="Back to Catalogue"
          onAction={() => navigate('/products')}
        />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <StateMessage
          variant="error"
          title="Unable to Load Product"
          message={error || 'An unexpected error occurred.'}
          actionLabel="Retry"
          onAction={loadProduct}
        />
      </div>
    );
  }

  const specifications = Array.isArray(product.specifications) ? product.specifications : [];
  const customAttributes = product.customAttributes ? Object.entries(product.customAttributes) : [];
  const applications = Array.isArray(product.applications) ? product.applications : [];
  const availableSizes = Array.isArray(product.availableSizes) ? product.availableSizes : [];
  const availableColours = Array.isArray(product.availableColours) ? product.availableColours : [];
  const images = Array.isArray(product.images) ? product.images : [];
  const datasheet = product.datasheet?.url ? product.datasheet : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-[#0B4F9C]">
          Home
        </Link>
        <span>/</span>
        <Link to="/products" className="hover:text-[#0B4F9C]">
          Products
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              to={`/products?category=${encodeURIComponent(product.category.slug)}`}
              className="hover:text-[#0B4F9C]"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-semibold text-slate-900">{product.name}</span>
      </nav>

      {/* Main Product Showcase */}
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <Suspense
            fallback={
              <div className="flex h-96 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
                Loading 3D Product Model...
              </div>
            }
          >
            <TapeRollCanvas
              title={`${product.name} — 3D Preview`}
              subtitle="Drag to rotate or compare surface finishes"
              initialColorHex={product.viewerConfig?.colorHex || '#0B4F9C'}
              coreColorHex={product.viewerConfig?.coreColorHex || '#a17c58'}
              initialOpacity={product.viewerConfig?.opacity ?? 0.94}
            />
          </Suspense>

          {images.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {images.map((img, idx) => {
                const key = `${img.url}-${idx}`;
                const failed = Boolean(failedImages[key]);
                return (
                  <div
                    key={key}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
                  >
                    {failed ? (
                      <div className="flex h-24 items-center justify-center p-2 text-center text-[11px] text-slate-400">
                        Image unavailable
                      </div>
                    ) : (
                      <img
                        src={img.url}
                        alt={img.alt || `${product.name} view ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        onError={() => setFailedImages((prev) => ({ ...prev, [key]: true }))}
                        className="h-24 w-full object-cover"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-3">
            {product.category && (
              <Link
                to={`/products?category=${encodeURIComponent(product.category.slug)}`}
                className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0B4F9C]"
              >
                {product.category.name}
              </Link>
            )}
            {product.sku && (
              <span className="rounded-md border border-slate-200 bg-white px-3 py-1 font-mono text-xs text-slate-600">
                SKU: {product.sku}
              </span>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{product.name}</h1>

          {product.shortDescription && (
            <p className="text-base leading-relaxed text-slate-700">{product.shortDescription}</p>
          )}

          {product.description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          )}

          {availableSizes.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Available Sizes
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {availableSizes.map((size, idx) => (
                  <span
                    key={`${size}-${idx}`}
                    className="rounded-md border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-800"
                  >
                    {size}
                  </span>
                ))}
              </div>
            </div>
          )}

          {availableColours.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Available Colours
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {availableColours.map((col, idx) => (
                  <span
                    key={`${col}-${idx}`}
                    className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-[#0B4F9C]"
                  >
                    {col}
                  </span>
                ))}
              </div>
            </div>
          )}

          {product.moq && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-500">
                Minimum Order Quantity (MOQ):{' '}
              </span>
              <span className="font-semibold text-slate-900">{product.moq}</span>
            </div>
          )}

          {applications.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Applications
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {applications.map((app, idx) => (
                  <span
                    key={`${app}-${idx}`}
                    className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
                  >
                    {app}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="#product-enquiry"
              className="rounded-lg bg-[#0B4F9C] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1366C2]"
            >
              Request Quotation for This Product
            </a>
            <Link
              to={`/request-sample?product=${encodeURIComponent(product._id)}${
                product.category?._id ? `&category=${encodeURIComponent(product.category._id)}` : ''
              }`}
              className="rounded-lg border border-emerald-600 bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
            >
              Request Sample
            </Link>
            {datasheet && (
              <a
                href={datasheet.url}
                target="_blank"
                rel="noreferrer"
                download={datasheet.filename || undefined}
                className="rounded-lg border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-semibold text-[#0B4F9C] transition hover:bg-blue-100"
              >
                Download Datasheet (PDF)
              </a>
            )}
            <Link
              to="/products"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
            >
              Back to Catalogue
            </Link>
          </div>
        </div>
      </div>

      {/* Flexible Optional Specifications */}
      <section className="mt-14 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Technical Specifications</h2>
        <p className="mt-1 text-xs text-slate-500">
          Key specifications for this product.
        </p>

        {specifications.length === 0 && customAttributes.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            Use the enquiry form below to request product dimensions, specifications, or datasheet
            details.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Parameter</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {specifications.map((spec, idx) => (
                  <tr key={`${spec.label}-${idx}`}>
                    <td className="px-4 py-3 font-semibold text-slate-800">{spec.label}</td>
                    <td className="px-4 py-3 text-slate-700">{spec.value}</td>
                    <td className="px-4 py-3 text-slate-500">{spec.unit || '—'}</td>
                  </tr>
                ))}
                {customAttributes.map(([key, val]) => (
                  <tr key={key}>
                    <td className="px-4 py-3 font-semibold text-slate-800">{key}</td>
                    <td className="px-4 py-3 text-slate-700">{val}</td>
                    <td className="px-4 py-3 text-slate-500">—</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Product-Specific Quotation Form */}
      <section
        id="product-enquiry"
        className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">Request Quotation: {product.name}</h2>
          <p className="mt-1 text-sm text-slate-600">
            Your enquiry will be linked directly to this product in our B2B enquiry system.
          </p>
        </div>

        <EnquiryForm
          preselectedProductId={product._id}
          preselectedCategoryId={product.category?._id || ''}
          preselectedProductName={product.name}
          compact
        />
      </section>
    </div>
  );
}

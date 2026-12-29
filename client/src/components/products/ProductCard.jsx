import { useState } from 'react';
import { Link } from 'react-router-dom';

/**
 * Product card rendered from MongoDB Product documents with broken-image fallback
 * and optional size, colour, MOQ, and datasheet badges.
 */
export default function ProductCard({ product }) {
  const primaryImage = product.images?.[0];
  const colorHex = product.viewerConfig?.colorHex || '#0B4F9C';
  const specCount = Array.isArray(product.specifications) ? product.specifications.length : 0;
  const sizesCount = Array.isArray(product.availableSizes) ? product.availableSizes.length : 0;
  const coloursCount = Array.isArray(product.availableColours) ? product.availableColours.length : 0;
  const [imgError, setImgError] = useState(false);

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-blue-300 hover:shadow-md">
      <div>
        <div className="relative flex h-48 items-center justify-center border-b border-slate-100 bg-gradient-to-br from-slate-50 to-blue-50/40 p-4">
          {primaryImage?.url && !imgError ? (
            <img
              src={primaryImage.url}
              alt={primaryImage.alt || product.name}
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className="h-full w-full rounded-lg object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-center">
              <div
                className="flex h-16 w-16 items-center justify-center rounded-full border-8 shadow-inner"
                style={{ borderColor: colorHex }}
              >
                <div className="h-6 w-6 rounded-full border-4 border-amber-700/70 bg-white" />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                3D Preview Available
              </span>
            </div>
          )}

          {product.isFeatured && (
            <span className="absolute top-3 right-3 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4F9C]">
              Featured
            </span>
          )}
        </div>

        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-md border border-blue-100 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0B4F9C]">
              {product.category?.name || 'Uncategorized'}
            </span>
            {product.sku && (
              <span className="font-mono text-xs text-slate-500">{product.sku}</span>
            )}
          </div>

          <h3 className="mt-3 text-base font-bold text-slate-900">
            <Link
              to={`/products/${product.slug}`}
              className="rounded transition hover:text-[#0B4F9C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9C]"
            >
              {product.name}
            </Link>
          </h3>

          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {product.shortDescription ||
              'Contact us for full product details and available sizes.'}
          </p>

          {(sizesCount > 0 || coloursCount > 0 || product.moq || product.datasheet?.url) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {sizesCount > 0 && (
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                  {sizesCount} size{sizesCount > 1 ? 's' : ''}
                </span>
              )}
              {coloursCount > 0 && (
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                  {coloursCount} colour{coloursCount > 1 ? 's' : ''}
                </span>
              )}
              {product.moq && (
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                  MOQ: {product.moq}
                </span>
              )}
              {product.datasheet?.url && (
                <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#0B4F9C]">
                  PDF Datasheet
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
        <span className="text-xs text-slate-500">
          {specCount > 0 ? `${specCount} specification(s)` : 'Details on request'}
        </span>
        <div className="flex items-center gap-3">
          <Link
            to={`/request-quote?product=${encodeURIComponent(product._id)}`}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Quote
          </Link>
          <Link
            to={`/products/${product.slug}`}
            className="rounded text-xs font-semibold text-[#0B4F9C] transition hover:text-[#1366C2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9C]"
          >
            Details &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
}

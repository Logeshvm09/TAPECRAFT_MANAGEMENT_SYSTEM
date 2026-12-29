import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { GENUINE_MACHINERY_PHOTOS, GENUINE_PRODUCT_PHOTOS } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';

export default function GalleryPage() {
  useDocumentMeta(
    'Product & Infrastructure Gallery',
    'Genuine product photographs and facility machinery gallery for Bluemoon Tapes, Vellakoil, Tirupur.'
  );

  const { sections } = useSiteContent();
  const [filter, setFilter] = useState('All');

  const cmsGalleryItems = useMemo(() => {
    const gallerySections = Array.isArray(sections)
      ? sections.filter((s) => s.category === 'gallery' && Array.isArray(s.items))
      : [];
    const items = [];
    for (const sec of gallerySections) {
      for (const item of sec.items) {
        if (item.imageUrl) {
          items.push({
            src: item.imageUrl,
            title: item.label,
            category: item.value || 'Facility',
            caption: item.description || ''
          });
        }
      }
    }
    return items;
  }, [sections]);

  const allItems = useMemo(
    () => [...GENUINE_PRODUCT_PHOTOS, ...GENUINE_MACHINERY_PHOTOS, ...cmsGalleryItems],
    [cmsGalleryItems]
  );

  const visibleItems = useMemo(() => {
    if (filter === 'All') return allItems;
    return allItems.filter((item) => item.category === filter);
  }, [allItems, filter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
            Photo Gallery
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
            Product &amp; Facility Photo Gallery
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Product varieties, corrugated dispatch cartons, and converting machinery from our
            facility.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter gallery photos">
          {['All', 'Products', 'Machinery'].map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[#0B4F9C] bg-[#0B4F9C] text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-5 text-xs font-medium text-slate-500">
        Showing {visibleItems.length} photograph(s)
      </p>

      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item, idx) => (
          <figure
            key={`${item.src}-${idx}`}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="h-56 overflow-hidden bg-slate-100">
              <img
                src={item.src}
                alt={item.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="p-4">
              <span className="inline-block rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0B4F9C]">
                {item.category}
              </span>
              <h2 className="mt-2 text-sm font-bold text-slate-900">{item.title}</h2>
              {item.caption && (
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.caption}</p>
              )}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Want to inspect physical tape quality firsthand?
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Request product sample rolls delivered directly to your facility.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/request-sample"
            className="rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1366C2]"
          >
            Request Sample
          </Link>
          <Link
            to="/customization"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
          >
            Custom Printing
          </Link>
        </div>
      </div>
    </div>
  );
}

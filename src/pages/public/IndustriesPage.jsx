import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { INDUSTRIES_CATALOG } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';

export default function IndustriesPage() {
  useDocumentMeta(
    'Industries We Serve',
    'Self-adhesive BOPP, masking, kraft, colour, and custom printed tape applications across Garment, Automobile, Electrical, FMCG, Packaging, Textile, and Logistics.'
  );

  const { sections } = useSiteContent();
  const cmsIndustrySections = Array.isArray(sections)
    ? sections.filter((s) => s.category === 'industry')
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
          Application Sectors
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Industries We Serve
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Explore how BOPP, masking, colour, kraft paper, insulation, and custom-printed tapes
          support packaging workflows across seven key industrial sectors.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {INDUSTRIES_CATALOG.map((industry) => {
          const override = cmsIndustrySections.find(
            (s) => s.sectionKey === `industry_${industry.slug}` || s.sectionKey === industry.slug
          );

          return (
            <article
              key={industry.slug}
              id={industry.slug}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-blue-300"
            >
              <div>
                <div className="h-52 overflow-hidden border-b border-slate-100 bg-slate-100">
                  <img
                    src={industry.image}
                    alt={override?.title || industry.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <h2 className="text-xl font-bold text-slate-900">
                    {override?.title || industry.name}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {override?.body || industry.summary}
                  </p>

                  <div className="mt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Relevant Tape Applications
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                      {(Array.isArray(override?.items) && override.items.length > 0
                        ? override.items.map((it) => it.description || it.label)
                        : industry.applications
                      ).map((app, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                          <span>{app}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {industry.recommendedKeywords.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-blue-100 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4F9C]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
                <Link
                  to="/products"
                  className="text-xs font-semibold text-[#0B4F9C] hover:text-[#1366C2]"
                >
                  Browse Related Products &rarr;
                </Link>
                <Link
                  to="/request-quote"
                  className="rounded-lg bg-[#0B4F9C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1366C2]"
                >
                  Request Sector Quote
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

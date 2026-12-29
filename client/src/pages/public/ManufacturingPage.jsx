import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { GENUINE_MACHINERY_PHOTOS } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { findContentSection } from '../../utils/validators';

const PROCESS_STAGES = [
  {
    step: '01',
    title: 'Jumbo Roll Receiving & Inspection',
    description:
      'Adhesive-coated jumbo rolls are received and staged prior to converting on slitting lines.'
  },
  {
    step: '02',
    title: 'Inner Paper Core Preparation',
    description:
      'Printed or plain paper cores are cut to exact customer widths using dedicated core-cutting equipment.'
  },
  {
    step: '03',
    title: 'Precision Slitting & Rewinding',
    description:
      'Multi-shaft slitting machines convert jumbo rolls into desired widths, lengths, and finishes.'
  },
  {
    step: '04',
    title: 'Finishing, Cartoning & Dispatch',
    description:
      'Finished rolls undergo visual edge/winding checks before packing into corrugated cartons for B2B dispatch.'
  }
];

export default function ManufacturingPage() {
  useDocumentMeta(
    'Manufacturing & Infrastructure',
    'Inspect Bluemoon Tapes converting infrastructure, genuine slitting and core-cutting machinery photos, and production workflow in Vellakoil, Tirupur.'
  );

  const { sections } = useSiteContent();
  const mfgSection = findContentSection(sections, 'manufacturing');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
          Vellakoil Facility &amp; Equipment
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {mfgSection?.title || 'Manufacturing & Infrastructure'}
        </h1>
        <p className="mt-3 text-base text-slate-600">
          {mfgSection?.subtitle ||
            'Genuine machinery photographs and converting workflow for BOPP, colour, masking, and custom-printed adhesive tapes.'}
        </p>
      </div>

      {/* Genuine Facility Machinery Gallery */}
      <section className="mt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-900">Machinery &amp; Converting Lines</h2>
          <Link to="/gallery" className="text-xs font-semibold text-[#0B4F9C] hover:underline">
            Open Full Infrastructure Gallery &rarr;
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {GENUINE_MACHINERY_PHOTOS.map((item) => (
            <figure
              key={item.src}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="h-64 overflow-hidden bg-slate-100">
                <img
                  src={item.src}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="p-5">
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Converting Workflow */}
      <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">Standard Converting Process</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <span className="font-mono text-xs font-bold text-[#0B4F9C]">STAGE {stage.step}</span>
              <h3 className="mt-2 text-sm font-bold text-slate-900">{stage.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{stage.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Published Production Capacity & Specifications (shown when available) */}
      {mfgSection &&
      (mfgSection.body || (Array.isArray(mfgSection.items) && mfgSection.items.length > 0)) ? (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">
            Production Capacity &amp; Specifications
          </h2>
          <div className="mt-4 space-y-5">
            {mfgSection.body && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {mfgSection.body}
              </p>
            )}
            {Array.isArray(mfgSection.items) && mfgSection.items.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {mfgSection.items.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0B4F9C]">
                      {item.label}
                    </p>
                    {item.value && (
                      <p className="mt-1 text-base font-bold text-slate-900">{item.value}</p>
                    )}
                    {item.description && (
                      <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/request-sample"
              className="rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1366C2]"
            >
              Request Production Sample
            </Link>
            <Link
              to="/request-quote"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
            >
              Request Bulk Quote
            </Link>
          </div>
        </section>
      ) : (
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/request-sample"
            className="rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1366C2]"
          >
            Request Production Sample
          </Link>
          <Link
            to="/request-quote"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
          >
            Request Bulk Quote
          </Link>
        </div>
      )}
    </div>
  );
}

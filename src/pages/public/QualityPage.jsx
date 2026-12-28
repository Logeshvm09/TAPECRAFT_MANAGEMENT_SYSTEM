import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { findContentSection } from '../../utils/validators';

const QUALITY_CHECKPOINTS = [
  {
    title: 'Raw Jumbo & Core Verification',
    description:
      'Incoming jumbo BOPP/paper stock and cut inner cores are checked for edge alignment and moisture integrity before slitting.'
  },
  {
    title: 'Dimensional Width & Winding Control',
    description:
      'Slit tape rolls are inspected for uniform roll tension, clean side trimming, and zero telescoping.'
  },
  {
    title: 'Surface & Print Clarity Check',
    description:
      'Custom printed rolls undergo visual verification for ink registration and legibility prior to master carton packing.'
  }
];

export default function QualityPage() {
  useDocumentMeta(
    'Quality Assurance & Certifications',
    'Overview of Bluemoon Tapes quality inspection workflow and quality standards.'
  );

  const { sections } = useSiteContent();
  const qualitySection = findContentSection(sections, 'quality_assurance');
  const certSection =
    findContentSection(sections, 'certifications') ||
    sections.find((s) => s.category === 'quality' && s.sectionKey !== 'quality_assurance');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Quality Management
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {qualitySection?.title || 'Quality Assurance & Testing'}
        </h1>
        <p className="mt-3 text-base text-slate-600">
          {qualitySection?.subtitle ||
            'Consistent packaging performance backed by batch-level visual inspection and pre-order sample validation.'}
        </p>
      </div>

      {/* Quality Process */}
      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">Quality Inspection Workflow</h2>
        {qualitySection?.body && (
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {qualitySection.body}
          </p>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {QUALITY_CHECKPOINTS.map((item, idx) => (
            <div
              key={item.title}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-5"
            >
              <span className="inline-block rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                Check 0{idx + 1}
              </span>
              <h3 className="mt-2.5 text-sm font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Certifications Section (shown when published) */}
      {certSection &&
      (certSection.body || (Array.isArray(certSection.items) && certSection.items.length > 0)) ? (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">
            {certSection?.title || 'Certifications & Compliance'}
          </h2>
          <div className="mt-4 space-y-5">
            {certSection.body && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {certSection.body}
              </p>
            )}
            {Array.isArray(certSection.items) && certSection.items.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {certSection.items.map((item, idx) => (
                  <div
                    key={`${item.label}-${idx}`}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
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
              Request Test Sample Rolls
            </Link>
            <Link
              to="/catalogues"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
            >
              View Product Datasheets
            </Link>
          </div>
        </section>
      ) : (
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/request-sample"
            className="rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1366C2]"
          >
            Request Test Sample Rolls
          </Link>
          <Link
            to="/catalogues"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
          >
            View Product Datasheets
          </Link>
        </div>
      )}
    </div>
  );
}

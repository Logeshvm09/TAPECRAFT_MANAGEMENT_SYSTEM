import { Link } from 'react-router-dom';
import StateMessage from '../../components/common/StateMessage';
import { useSiteContent } from '../../context/SiteContentContext';
import { VERIFIED_COMPANY_INFO } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { findContentSection } from '../../utils/validators';

export default function AboutPage() {
  useDocumentMeta(
    'About Us',
    'Company overview, verified Tirupur registration, mission & vision, and BOPP tape manufacturing background for Bluemoon Tapes.'
  );

  const { sections, loading, error, reloadContent } = useSiteContent();

  const profileSection = findContentSection(sections, 'company_profile');
  const missionVisionSection = findContentSection(sections, 'mission_vision');
  const achievementsSection = findContentSection(sections, 'achievements');
  const whyUsSection = findContentSection(sections, 'why_choose_us');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
          About Bluemoon Tapes
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {profileSection?.title || 'Bluemoon Tapes — Company & Manufacturing Overview'}
        </h1>
        <p className="mt-3 text-base text-slate-600">
          {profileSection?.subtitle ||
            'Manufacturers of BOPP, Self-Adhesive, Colour & Printed Tapes in Vellakoil, Tirupur.'}
        </p>
      </div>

      {error && (
        <div className="mt-8">
          <StateMessage
            variant="error"
            title="Unable to Load Company Information"
            message={error}
            actionLabel="Retry"
            onAction={reloadContent}
          />
        </div>
      )}

      {loading ? (
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      ) : (
        <div className="mt-10 space-y-8">
          {/* Verified Company Details & Overview */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">Company Information</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B4F9C]">
                  Registered Location
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {VERIFIED_COMPANY_INFO.address}
                </p>
              </div>
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B4F9C]">
                  Core Activity
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {VERIFIED_COMPANY_INFO.activityLine}
                </p>
              </div>
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B4F9C]">
                  GSTIN
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
                  {VERIFIED_COMPANY_INFO.gstin}
                </p>
              </div>
            </div>

            {profileSection?.body && (
              <div className="mt-6 space-y-4 border-t border-slate-100 pt-6 text-sm leading-relaxed text-slate-700">
                <p className="whitespace-pre-line">{profileSection.body}</p>
                {Array.isArray(profileSection.items) && profileSection.items.length > 0 && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {profileSection.items.map((item, idx) => (
                      <div
                        key={`${item.label}-${idx}`}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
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
            )}
          </section>

          {/* Mission & Vision */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <h2 className="text-xl font-bold text-slate-900">
              {missionVisionSection?.title || 'Mission & Vision'}
            </h2>
            {missionVisionSection?.body ||
            (Array.isArray(missionVisionSection?.items) &&
              missionVisionSection.items.length > 0) ? (
              <div className="mt-4 space-y-4">
                {missionVisionSection.body && (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {missionVisionSection.body}
                  </p>
                )}
                {Array.isArray(missionVisionSection.items) &&
                  missionVisionSection.items.length > 0 && (
                    <div className="grid gap-4 md:grid-cols-2">
                      {missionVisionSection.items.map((item, idx) => (
                        <div
                          key={`${item.label}-${idx}`}
                          className="rounded-xl border border-blue-100 bg-blue-50/40 p-5"
                        >
                          <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
                            {item.label}
                          </p>
                          {item.value && (
                            <p className="mt-1 text-base font-bold text-slate-900">{item.value}</p>
                          )}
                          {item.description && (
                            <p className="mt-2 text-sm leading-relaxed text-slate-700">
                              {item.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            ) : (
              <div className="mt-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
                    Our Commitment
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    Deliver consistent BOPP, colour, kraft, masking, and custom-printed self-adhesive
                    tapes backed by direct manufacturing communication from our Tirupur unit.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Company Achievements (rendered when published) */}
          {achievementsSection &&
            (achievementsSection.body ||
              (Array.isArray(achievementsSection.items) && achievementsSection.items.length > 0)) && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">
                  {achievementsSection?.title || 'Company Milestones & Recognition'}
                </h2>
                <div className="mt-4 space-y-4">
                  {achievementsSection.body && (
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {achievementsSection.body}
                    </p>
                  )}
                  {Array.isArray(achievementsSection.items) &&
                    achievementsSection.items.length > 0 && (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {achievementsSection.items.map((item, idx) => (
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
              </section>
            )}

          {/* Why Choose Us & Machinery Links */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {whyUsSection?.title || 'Why Choose Bluemoon Tapes?'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Direct facility supply, custom branding support, and sample testing before bulk orders.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/manufacturing"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
                >
                  View Facility &amp; Machinery
                </Link>
                <Link
                  to="/quality"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
                >
                  Quality Assurance
                </Link>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img
                  src="/assets/media/machinery/slitting-machine-1.jpg"
                  alt="Bluemoon Tapes slitting and rewinding machine"
                  loading="lazy"
                  className="h-52 w-full object-cover"
                />
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img
                  src="/assets/media/products/bopp-assorted-stack.jpg"
                  alt="Bluemoon Tapes product assortment"
                  loading="lazy"
                  className="h-52 w-full object-cover"
                />
              </div>
            </div>
          </section>

          {/* CTA */}
          <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-blue-200 bg-gradient-to-r from-[#0B4F9C] to-[#1366C2] p-6 text-white shadow-md sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-white">
                Ready to source adhesive tapes from Tirupur?
              </h2>
              <p className="mt-1 text-sm text-blue-100">
                Browse confirmed catalogue products, request test samples, or ask for bulk pricing.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/products"
                className="rounded-lg border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
              >
                Browse Products
              </Link>
              <Link
                to="/request-quote"
                className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#0B4F9C] hover:bg-blue-50"
              >
                Request Quote
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

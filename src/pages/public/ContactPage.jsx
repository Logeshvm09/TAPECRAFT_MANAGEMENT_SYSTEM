import { Link, useSearchParams } from 'react-router-dom';
import EnquiryForm from '../../components/common/EnquiryForm';
import { useSiteContent } from '../../context/SiteContentContext';
import { VERIFIED_COMPANY_INFO } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { findContentSection } from '../../utils/validators';

export default function ContactPage() {
  useDocumentMeta(
    'Contact Us',
    'Contact Bluemoon Tapes in Vellakoil, Tirupur via verified phone, WhatsApp, email, Google Maps, or direct B2B enquiry form.'
  );

  const [searchParams] = useSearchParams();
  const { sections } = useSiteContent();

  const contactSection = findContentSection(sections, 'contact_info');
  const metadata = contactSection?.metadata || {};
  const preselectedProductId = searchParams.get('product') || '';
  const preselectedCategoryId = searchParams.get('category') || '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
          Contact &amp; Quotations
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {contactSection?.title || 'Contact Bluemoon Tapes'}
        </h1>
        <p className="mt-3 text-base text-slate-600">
          {contactSection?.subtitle ||
            'Submit B2B product enquiries, bulk order requests, or custom tape specifications.'}
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Verified Company Contact Information & Map */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Company Contact Details</h2>

            {contactSection ? (
              <div className="mt-4 space-y-4 text-sm text-slate-700">
                {contactSection.body && (
                  <p className="whitespace-pre-line leading-relaxed text-slate-600">
                    {contactSection.body}
                  </p>
                )}

                {Object.keys(metadata).length > 0 && (
                  <dl className="space-y-3 border-t border-slate-100 pt-4">
                    {Object.entries(metadata).map(([key, value]) => (
                      <div key={key}>
                        <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {key}
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium text-slate-900">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {Array.isArray(contactSection.items) && contactSection.items.length > 0 && (
                  <dl className="space-y-3 border-t border-slate-100 pt-4">
                    {contactSection.items.map((item, idx) => (
                      <div key={`${item.label}-${idx}`}>
                        <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {item.label}
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium text-slate-900">
                          {item.value || item.description}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            ) : (
              <dl className="mt-4 space-y-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#0B4F9C]">
                    Office &amp; Facility Address
                  </dt>
                  <dd className="mt-1 leading-relaxed text-slate-700">
                    {VERIFIED_COMPANY_INFO.address}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#0B4F9C]">
                    Email
                  </dt>
                  <dd className="mt-1">
                    <a
                      href={`mailto:${VERIFIED_COMPANY_INFO.email}`}
                      className="font-medium text-slate-900 hover:text-[#0B4F9C] hover:underline"
                    >
                      {VERIFIED_COMPANY_INFO.email}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#0B4F9C]">
                    Phone &amp; WhatsApp
                  </dt>
                  <dd className="mt-1 space-y-1 text-slate-800">
                    <p>
                      <a
                        href={`tel:${VERIFIED_COMPANY_INFO.primaryPhone}`}
                        className="font-medium hover:text-[#0B4F9C] hover:underline"
                      >
                        {VERIFIED_COMPANY_INFO.primaryPhone}
                      </a>{' '}
                      (WhatsApp),{' '}
                      <a
                        href={`tel:${VERIFIED_COMPANY_INFO.secondaryPhone}`}
                        className="font-medium hover:text-[#0B4F9C] hover:underline"
                      >
                        {VERIFIED_COMPANY_INFO.secondaryPhone}
                      </a>
                    </p>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#0B4F9C]">
                    GSTIN
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-semibold text-slate-800">
                    {VERIFIED_COMPANY_INFO.gstin}
                  </dd>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <a
                    href={`https://wa.me/${VERIFIED_COMPANY_INFO.whatsappNumber}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Chat on WhatsApp ({VERIFIED_COMPANY_INFO.primaryPhone})
                  </a>
                  <Link
                    to="/request-sample"
                    className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
                  >
                    Request Sample
                  </Link>
                </div>
              </dl>
            )}
          </div>

          {/* Google Maps Location Integration */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Vellakoil Facility Map</h3>
                <a
                  href={VERIFIED_COMPANY_INFO.mapsQueryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-[#0B4F9C] hover:underline"
                >
                  Open in Google Maps &rarr;
                </a>
              </div>
            </div>
            <iframe
              title="Bluemoon Tapes Vellakoil Location"
              src={VERIFIED_COMPANY_INFO.mapsEmbedUrl}
              className="h-56 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </aside>

        {/* B2B Contact & Enquiry Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">Contact &amp; B2B Enquiry Form</h2>
            <p className="mt-1 text-sm text-slate-600">
              Fields marked with <span className="text-rose-600">*</span> are required.
            </p>
          </div>

          <EnquiryForm
            preselectedProductId={preselectedProductId}
            preselectedCategoryId={preselectedCategoryId}
            enquiryType="contact"
          />
        </section>
      </div>
    </div>
  );
}

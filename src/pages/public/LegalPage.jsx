import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { VERIFIED_COMPANY_INFO } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { findContentSection } from '../../utils/validators';

export default function LegalPage({ type = 'privacy' }) {
  const isPrivacy = type === 'privacy';
  const sectionKey = isPrivacy ? 'privacy_policy' : 'terms_conditions';
  const pageTitle = isPrivacy ? 'Privacy Policy' : 'Terms and Conditions';

  useDocumentMeta(pageTitle, `${pageTitle} for ${VERIFIED_COMPANY_INFO.brandName} B2B portal.`);

  const { sections } = useSiteContent();
  const cmsDoc = findContentSection(sections, sectionKey);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">Legal &amp; Policy</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        {cmsDoc?.title || pageTitle}
      </h1>
      <p className="mt-2 text-xs text-slate-500">
        {VERIFIED_COMPANY_INFO.brandName} &middot; {VERIFIED_COMPANY_INFO.address} &middot; GSTIN:{' '}
        {VERIFIED_COMPANY_INFO.gstin}
      </p>

      <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-xs sm:p-8">
        {cmsDoc?.body ? (
          <p className="whitespace-pre-line">{cmsDoc.body}</p>
        ) : isPrivacy ? (
          <>
            <section>
              <h2 className="text-base font-bold text-slate-900">1. Business Information Collected</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                When you submit a quotation enquiry, sample request, customization specification, or
                artwork upload through this website, Bluemoon Tapes collects your business contact
                name, company name, email address, phone number, delivery address, and requested
                tape details solely to process your commercial request.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-slate-900">2. Artwork &amp; File Handling</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Uploaded logo or artwork files are validated by file signature and stored exclusively
                for reviewing custom printed tape orders. Artwork is not sold or shared with
                unrelated third parties.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-slate-900">3. Data Updates &amp; Contact</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                To update or request removal of your submitted B2B contact record, email{' '}
                <a
                  href={`mailto:${VERIFIED_COMPANY_INFO.email}`}
                  className="font-semibold text-[#0B4F9C] hover:underline"
                >
                  {VERIFIED_COMPANY_INFO.email}
                </a>
                .
              </p>
            </section>
          </>
        ) : (
          <>
            <section>
              <h2 className="text-base font-bold text-slate-900">1. Quotations &amp; Orders</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Online enquiries, sample requests, and custom printing forms constitute quotation or
                sample requests rather than binding online checkout orders. Final pricing, Minimum
                Order Quantity (MOQ), GST invoicing, and dispatch schedules are confirmed directly by
                Bluemoon Tapes in writing.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-slate-900">2. Custom Printed Artwork</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Customers submitting brand logos or printing instructions warrant they hold usage
                rights for the supplied marks and approve final print specifications prior to
                cylinder preparation or converting runs.
              </p>
            </section>
            <section>
              <h2 className="text-base font-bold text-slate-900">3. Product Information</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Specifications displayed on active product pages reflect configured values at the time
                of publication. Pre-order physical sample testing is recommended via our{' '}
                <Link to="/request-sample" className="font-semibold text-[#0B4F9C] hover:underline">
                  Request a Sample
                </Link>{' '}
                workflow before bulk procurement.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

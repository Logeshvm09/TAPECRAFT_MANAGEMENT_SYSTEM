import { Link, useSearchParams } from 'react-router-dom';
import EnquiryForm from '../../components/common/EnquiryForm';
import { VERIFIED_COMPANY_INFO } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';

export default function RequestQuotePage() {
  useDocumentMeta(
    'Request a Quotation',
    'Submit a bulk quotation request with tape width, quantity, and customization specifications to Bluemoon Tapes.'
  );

  const [searchParams] = useSearchParams();
  const preselectedProductId = searchParams.get('product') || '';
  const preselectedCategoryId = searchParams.get('category') || '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
          B2B Sales &amp; Bulk Supply
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Request a Quotation
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Share your required product category, tape dimensions, quantity, and delivery schedule to
          receive a commercial B2B quote.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Need Samples or Printing?</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Evaluate adhesive tack or film thickness on your own cartons before bulk booking.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                to="/request-sample"
                className="rounded-lg border border-emerald-600 bg-emerald-600 px-4 py-2 text-center text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Request Product Sample
              </Link>
              <Link
                to="/customization"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
              >
                Custom Printed Tapes
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-6 text-xs text-slate-700">
            <p className="font-bold uppercase tracking-wider text-[#0B4F9C]">Direct Trade Desk</p>
            <p className="mt-2 font-semibold text-slate-900">{VERIFIED_COMPANY_INFO.email}</p>
            <p className="mt-1">
              {VERIFIED_COMPANY_INFO.primaryPhone} (WhatsApp) / {VERIFIED_COMPANY_INFO.secondaryPhone}
            </p>
            <p className="mt-1 font-mono text-[11px] text-slate-600">
              GSTIN: {VERIFIED_COMPANY_INFO.gstin}
            </p>
          </div>
        </aside>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-8">
          <h2 className="text-xl font-bold text-slate-900">Quotation Specification Form</h2>
          <p className="mt-1 mb-6 text-sm text-slate-600">
            Fields marked with <span className="text-rose-600">*</span> are required.
          </p>

          <EnquiryForm
            preselectedProductId={preselectedProductId}
            preselectedCategoryId={preselectedCategoryId}
            enquiryType="quote"
          />
        </section>
      </div>
    </div>
  );
}

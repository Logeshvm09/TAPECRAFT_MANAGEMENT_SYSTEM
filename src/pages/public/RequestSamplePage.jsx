import { Link, useSearchParams } from 'react-router-dom';
import SampleRequestForm from '../../components/common/SampleRequestForm';
import { VERIFIED_COMPANY_INFO } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';

export default function RequestSamplePage() {
  useDocumentMeta(
    'Request a Sample',
    'Order test sample rolls from Bluemoon Tapes with delivery details and product selection before placing bulk B2B orders.'
  );

  const [searchParams] = useSearchParams();
  const preselectedProductId = searchParams.get('product') || '';
  const preselectedCategoryId = searchParams.get('category') || '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Pre-Order Trial Evaluation
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Request a Product Sample
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Test Bluemoon Tapes film clarity, adhesion, and box compatibility in your packing line
          before scheduling commercial runs.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <img
              src="/assets/media/products/bopp-assorted-stack.jpg"
              alt="Bluemoon Tapes assortment available for sample evaluation"
              loading="lazy"
              className="h-44 w-full object-cover"
            />
            <div className="p-5">
              <h2 className="text-base font-bold text-slate-900">Sample Dispatch Process</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Our team reviews every sample request and coordinates dispatch to your factory or
                office delivery address.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to="/request-quote"
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
                >
                  Bulk Quote Instead
                </Link>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 text-xs text-slate-700">
            <p className="font-bold uppercase tracking-wider text-[#0B4F9C]">Courier Coordination</p>
            <p className="mt-2">
              Questions on sample dispatch? Reach us on WhatsApp at{' '}
              <span className="font-semibold text-slate-900">{VERIFIED_COMPANY_INFO.primaryPhone}</span>.
            </p>
          </div>
        </aside>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-8">
          <h2 className="text-xl font-bold text-slate-900">Sample Dispatch Form</h2>
          <p className="mt-1 mb-6 text-sm text-slate-600">
            Fields marked with <span className="text-rose-600">*</span> are required.
          </p>

          <SampleRequestForm
            preselectedProductId={preselectedProductId}
            preselectedCategoryId={preselectedCategoryId}
          />
        </section>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { VERIFIED_COMPANY_INFO } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';

const BASELINE_FAQS = [
  {
    q: 'What types of packaging tapes does Bluemoon Tapes manufacture and supply?',
    a: 'Bluemoon Tapes manufactures BOPP self-adhesive tapes (transparent and brown), solid colour BOPP tapes, custom-printed brand tapes, masking tapes, kraft paper tapes, and allied packaging supplies.'
  },
  {
    q: 'Can I request pre-order product samples before confirming a bulk order?',
    a: 'Yes. Use the dedicated Request a Sample page to submit your company contact details, sample quantity, preferred width, and delivery address.'
  },
  {
    q: 'What artwork file formats are accepted for custom printed tape enquiries?',
    a: 'Our Customization portal securely accepts JPEG, PNG, WebP, and PDF files (up to 5 MB per file, max 3 files) along with your roll width, base colour, and ink count preferences.'
  },
  {
    q: 'How are Minimum Order Quantity (MOQ) and bulk pricing shared?',
    a: 'MOQ and unit pricing depend on roll width, film micron thickness, print colour count, and order quantity. Submit a Request Quote or Custom Request form for an official quotation.'
  },
  {
    q: 'Where is Bluemoon Tapes located and how can I reach the trade desk?',
    a: `Our unit is located at ${VERIFIED_COMPANY_INFO.address}. You can reach us via email at ${VERIFIED_COMPANY_INFO.email} or phone/WhatsApp at ${VERIFIED_COMPANY_INFO.primaryPhone} / ${VERIFIED_COMPANY_INFO.secondaryPhone}.`
  }
];

export default function FaqPage() {
  useDocumentMeta(
    'Frequently Asked Questions',
    'Answers on Bluemoon Tapes product types, custom brand printing artwork formats, sample requests, and B2B ordering workflow.'
  );

  const { sections } = useSiteContent();
  const cmsFaqSections = Array.isArray(sections)
    ? sections.filter((s) => s.category === 'faq' || s.sectionKey === 'faq')
    : [];

  const cmsFaqs = [];
  for (const sec of cmsFaqSections) {
    if (Array.isArray(sec.items)) {
      for (const item of sec.items) {
        if (item.label) {
          cmsFaqs.push({
            q: item.label,
            a: item.description || item.value || sec.body || ''
          });
        }
      }
    }
  }

  const faqs = cmsFaqs.length > 0 ? cmsFaqs : BASELINE_FAQS;
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
          Buyer Support
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Common questions regarding B2B tape ordering, sample dispatch, artwork uploads, and custom
          printing.
        </p>
      </div>

      <div className="mt-8 space-y-3">
        {faqs.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={`${item.q}-${idx}`}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 transition hover:bg-slate-50"
              >
                <span>{item.q}</span>
                <span className="shrink-0 text-lg font-normal text-[#0B4F9C]">
                  {isOpen ? '−' : '+'}
                </span>
              </button>
              {isOpen && (
                <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 text-sm leading-relaxed text-slate-700">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-2xl border border-blue-100 bg-blue-50/60 p-6 text-sm text-slate-700">
        <p className="font-bold text-slate-900">Have a specific product or sizing question?</p>
        <p className="mt-1 text-xs text-slate-600">
          Submit your requirements directly via the Request Quote or Contact form.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/request-quote"
            className="rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1366C2]"
          >
            Request Quote
          </Link>
          <Link
            to="/contact"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C]"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}

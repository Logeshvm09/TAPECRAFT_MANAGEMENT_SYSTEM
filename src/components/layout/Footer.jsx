import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { VERIFIED_COMPANY_INFO } from '../../data/companyInfo';
import { findContentSection } from '../../utils/validators';

export default function Footer() {
  const { sections } = useSiteContent();
  const contactSection = findContentSection(sections, 'contact_info');
  const metadata = contactSection?.metadata || {};

  return (
    <footer className="border-t border-blue-900/20 bg-[#083A75] text-blue-100">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 text-sm sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
        <div>
          <img
            src="/assets/branding/bluemoon-logo-dark.svg"
            alt="Bluemoon Tapes"
            className="h-11 w-auto"
          />
          <p className="mt-3 text-xs leading-relaxed text-blue-100/85">
            {VERIFIED_COMPANY_INFO.activityLine}. Product catalogue, custom tape printing, sample
            requests, and bulk enquiry support.
          </p>
          <p className="mt-3 font-mono text-[11px] text-blue-200/90">
            GSTIN: {VERIFIED_COMPANY_INFO.gstin}
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white">
            Core Pages
          </p>
          <ul className="mt-3 space-y-2 text-xs text-blue-100/90">
            <li>
              <Link to="/" className="hover:text-white hover:underline">
                Home
              </Link>
            </li>
            <li>
              <Link to="/products" className="hover:text-white hover:underline">
                Product Catalogue
              </Link>
            </li>
            <li>
              <Link to="/customization" className="hover:text-white hover:underline">
                Custom Printed Tapes
              </Link>
            </li>
            <li>
              <Link to="/industries" className="hover:text-white hover:underline">
                Industries We Serve
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-white hover:underline">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/request-quote" className="hover:text-white hover:underline">
                Request a Quote
              </Link>
            </li>
            <li>
              <Link to="/request-sample" className="hover:text-white hover:underline">
                Request a Sample
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white">
            Operations &amp; Resources
          </p>
          <ul className="mt-3 space-y-2 text-xs text-blue-100/90">
            <li>
              <Link to="/manufacturing" className="hover:text-white hover:underline">
                Manufacturing &amp; Machinery
              </Link>
            </li>
            <li>
              <Link to="/quality" className="hover:text-white hover:underline">
                Quality &amp; Certifications
              </Link>
            </li>
            <li>
              <Link to="/gallery" className="hover:text-white hover:underline">
                Photo Gallery
              </Link>
            </li>
            <li>
              <Link to="/catalogues" className="hover:text-white hover:underline">
                PDF Catalogues &amp; Datasheets
              </Link>
            </li>
            <li>
              <Link to="/guides" className="hover:text-white hover:underline">
                Buyer Guides
              </Link>
            </li>
            <li>
              <Link to="/faq" className="hover:text-white hover:underline">
                FAQ
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-white">
            Office &amp; Contact
          </p>
          {contactSection ? (
            <div className="mt-3 space-y-1.5 text-xs text-blue-100/90">
              {metadata.address && <p>{metadata.address}</p>}
              {metadata.email && <p>Email: {metadata.email}</p>}
              {metadata.phone && <p>Phone: {metadata.phone}</p>}
              {!metadata.email && !metadata.phone && !metadata.address && contactSection.body && (
                <p>{contactSection.body}</p>
              )}
            </div>
          ) : (
            <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-blue-100/90">
              <p>{VERIFIED_COMPANY_INFO.address}</p>
              <p>
                Email:{' '}
                <a href={`mailto:${VERIFIED_COMPANY_INFO.email}`} className="hover:text-white hover:underline">
                  {VERIFIED_COMPANY_INFO.email}
                </a>
              </p>
              <p>
                Contact: {VERIFIED_COMPANY_INFO.primaryPhone} (WhatsApp),{' '}
                {VERIFIED_COMPANY_INFO.secondaryPhone}
              </p>
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={`https://wa.me/${VERIFIED_COMPANY_INFO.whatsappNumber}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-md bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
            >
              WhatsApp Enquiry
            </a>
            <Link
              to="/contact"
              className="rounded-md border border-blue-400/40 bg-blue-900/40 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-800/60"
            >
              Contact Page
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-blue-900/60 bg-[#062E5E] py-4 text-xs text-blue-200/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} Bluemoon Tapes. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy-policy" className="hover:text-white hover:underline">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white hover:underline">
              Terms &amp; Conditions
            </Link>
            <Link to="/admin" className="hover:text-white hover:underline">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

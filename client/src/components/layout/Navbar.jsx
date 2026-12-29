import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { VERIFIED_COMPANY_INFO } from '../../data/companyInfo';

const PRIMARY_NAV_LINKS = [
  { label: 'Home', to: '/', end: true },
  { label: 'Products', to: '/products' },
  { label: 'Customization', to: '/customization' },
  { label: 'Industries', to: '/industries' },
  { label: 'Manufacturing', to: '/manufacturing' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' }
];

const MORE_MENU_LINKS = [
  { label: 'Quality & Testing', to: '/quality' },
  { label: 'Request Sample', to: '/request-sample' },
  { label: 'Photo Gallery', to: '/gallery' },
  { label: 'PDF Catalogues', to: '/catalogues' },
  { label: 'Buyer Guides', to: '/guides' },
  { label: 'FAQ', to: '/faq' }
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
    setMoreMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setMoreMenuOpen(false);
      }
    };
    const onClickOutside = (event) => {
      if (moreRef.current && !moreRef.current.contains(event.target)) {
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const navLinkClass = ({ isActive }) =>
    `whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-semibold transition-colors ${
      isActive
        ? 'bg-blue-50 text-[#0B4F9C]'
        : 'text-slate-700 hover:bg-slate-50 hover:text-[#0B4F9C]'
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `rounded-md px-3 py-2 text-sm font-semibold ${
      isActive
        ? 'bg-blue-50 text-[#0B4F9C]'
        : 'text-slate-700 hover:bg-slate-50 hover:text-[#0B4F9C]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-xs backdrop-blur-md">
      {/* Corporate top utility bar */}
      <div className="bg-[#0B4F9C] text-blue-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[11px] sm:px-6 lg:px-8">
          <p className="font-medium tracking-wide">
            {VERIFIED_COMPANY_INFO.activityLine} &middot; Tirupur, Tamil Nadu
          </p>
          <div className="hidden items-center gap-4 sm:flex">
            <a
              href={`mailto:${VERIFIED_COMPANY_INFO.email}`}
              className="hover:text-white hover:underline"
            >
              {VERIFIED_COMPANY_INFO.email}
            </a>
            <span className="text-blue-300">|</span>
            <a href={`tel:${VERIFIED_COMPANY_INFO.primaryPhone}`} className="font-semibold hover:text-white">
              +91 {VERIFIED_COMPANY_INFO.primaryPhone}
            </a>
          </div>
        </div>
      </div>

      {/* Main navigation bar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex shrink-0 items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9C]"
        >
          <img
            src="/assets/branding/bluemoon-logo-light.svg"
            alt="Bluemoon Tapes — B2B Adhesive & Packaging Solutions"
            className="h-10 w-auto sm:h-11"
          />
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary navigation">
          {PRIMARY_NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}

          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreMenuOpen((prev) => !prev)}
              aria-expanded={moreMenuOpen}
              aria-haspopup="menu"
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-semibold transition-colors ${
                moreMenuOpen
                  ? 'bg-blue-50 text-[#0B4F9C]'
                  : 'text-slate-700 hover:bg-slate-50 hover:text-[#0B4F9C]'
              }`}
            >
              Resources
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </button>

            {moreMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
              >
                {MORE_MENU_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    role="menuitem"
                    onClick={() => setMoreMenuOpen(false)}
                    className={({ isActive }) =>
                      `block px-3.5 py-2 text-xs font-semibold ${
                        isActive
                          ? 'bg-blue-50 text-[#0B4F9C]'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-[#0B4F9C]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            to="/request-sample"
            className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
          >
            Request Sample
          </Link>
          <Link
            to="/request-quote"
            className="whitespace-nowrap rounded-lg bg-[#0B4F9C] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1366C2]"
          >
            Request Quote
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#0B4F9C] lg:hidden"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            {mobileMenuOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </div>

      {mobileMenuOpen && (
        <nav
          className="max-h-[75vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col gap-1">
            {PRIMARY_NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={mobileLinkClass}
              >
                {item.label}
              </NavLink>
            ))}

            <p className="mt-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Quality &amp; Resources
            </p>
            {MORE_MENU_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={mobileLinkClass}
              >
                {item.label}
              </NavLink>
            ))}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                to="/request-sample"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-center text-xs font-semibold text-slate-700 hover:border-[#0B4F9C]"
              >
                Request Sample
              </Link>
              <Link
                to="/request-quote"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg bg-[#0B4F9C] px-3 py-2.5 text-center text-xs font-semibold text-white hover:bg-[#1366C2]"
              >
                Request Quote
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', end: true },
  { label: 'Products', to: '/admin/products' },
  { label: 'Categories', to: '/admin/categories' },
  { label: 'Enquiries', to: '/admin/enquiries' },
  { label: 'Sample Requests', to: '/admin/samples' },
  { label: 'Customers', to: '/admin/customers' },
  { label: 'Website Content', to: '/admin/content' },
  { label: 'Media Library', to: '/admin/media' },
  { label: 'User Management', to: '/admin/users', roles: ['super_admin'] },
  { label: 'Account Security', to: '/admin/security' }
];

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  const visibleNavItems = ADMIN_NAV.filter(
    (item) => !item.roles || item.roles.includes(admin?.role)
  );

  const navLinkClass = ({ isActive }) =>
    `block rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
      isActive
        ? 'border border-blue-200 bg-blue-50 text-[#0B4F9C]'
        : 'border border-transparent text-slate-700 hover:bg-slate-50 hover:text-[#0B4F9C]'
    }`;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0B4F9C] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to admin content
      </a>

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <Link to="/admin" className="flex items-center">
            <img
              src="/assets/branding/bluemoon-logo-light.svg"
              alt="Bluemoon Tapes Admin"
              className="h-9 w-auto"
            />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close admin sidebar"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          >
            &times;
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4" aria-label="Admin navigation">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={navLinkClass}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-3 border-t border-slate-200 bg-slate-50/70 p-4">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="truncate text-xs font-semibold text-slate-900">{admin?.name}</p>
            <p className="truncate text-[11px] text-slate-500">{admin?.email}</p>
            <span className="mt-1.5 inline-block rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0B4F9C]">
              {admin?.role}
            </span>
          </div>

          <Link
            to="/"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-center text-xs font-semibold text-slate-700 transition hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
          >
            View Public Website
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
            <span className="text-sm font-semibold text-slate-800">
              Bluemoon Tapes &mdash; Admin Management Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="hidden text-xs font-semibold text-[#0B4F9C] hover:text-[#1366C2] sm:inline"
            >
              Public Site &rarr;
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              Logout
            </button>
          </div>
        </header>

        <main id="admin-main-content" className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

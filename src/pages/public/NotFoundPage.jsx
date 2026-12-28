import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-[#0B4F9C]">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Page Not Found</h1>
      <p className="mt-3 text-sm text-slate-600">
        The page you are looking for could not be found.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-[#0B4F9C] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1366C2]"
      >
        Return to Home
      </Link>
    </div>
  );
}

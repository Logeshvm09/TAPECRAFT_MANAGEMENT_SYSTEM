import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { fetchSetupStatus } from '../../services/api';

export default function AdminLoginPage() {
  const { isAuthenticated, loading: authLoading, sessionNotice, login, setupAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [checkingSetup, setCheckingSetup] = useState(true);
  const [isInitialized, setIsInitialized] = useState(true);
  const [setupError, setSetupError] = useState('');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState('');
  const [setupToken, setSetupToken] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let active = true;
    async function checkStatus() {
      setCheckingSetup(true);
      setSetupError('');
      try {
        const res = await fetchSetupStatus();
        if (active) setIsInitialized(Boolean(res.isInitialized));
      } catch (err) {
        if (active) setSetupError(err.message || 'Unable to verify admin initialization status.');
      } finally {
        if (active) setCheckingSetup(false);
      }
    }
    checkStatus();
    return () => {
      active = false;
    };
  }, []);

  if (!authLoading && isAuthenticated) {
    const redirectTo = location.state?.from || '/admin';
    return <Navigate to={redirectTo} replace />;
  }

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!loginEmail.trim() || !loginPassword) {
      setFormError('Please enter your admin email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: loginEmail.trim(), password: loginPassword });
      const target = location.state?.from || '/admin';
      navigate(target, { replace: true });
    } catch (err) {
      setFormError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    if (setupName.trim().length < 2) {
      setFormError('Admin full name must be at least 2 characters.');
      return;
    }
    if (!setupEmail.trim()) {
      setFormError('Please provide a valid admin email address.');
      return;
    }
    if (setupPassword !== setupConfirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await setupAdmin({
        name: setupName.trim(),
        email: setupEmail.trim(),
        password: setupPassword,
        ...(setupToken.trim() ? { setupToken: setupToken.trim() } : {})
      });
      navigate('/admin', { replace: true });
    } catch (err) {
      setFormError(err.message || 'Initial admin setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:ring-2 focus:ring-blue-100 focus:outline-none';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-slate-50 to-white px-4 py-12 text-slate-900">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="mb-6 border-b border-slate-100 pb-5">
          <img
            src="/assets/branding/bluemoon-logo-light.svg"
            alt="Bluemoon Tapes"
            className="h-11 w-auto"
          />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            {checkingSetup
              ? 'Bluemoon Tapes Admin'
              : isInitialized
                ? 'Admin Portal Sign In'
                : 'Initial Super-Admin Setup'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {isInitialized
              ? 'Authenticate with your administrator account.'
              : 'One-time setup to create the first super-admin account.'}
          </p>
        </div>

        {sessionNotice && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800"
          >
            {sessionNotice}
          </div>
        )}

        {setupError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
          >
            {setupError}
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
          >
            {formError}
          </div>
        )}

        {checkingSetup ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Checking admin setup status...
          </p>
        ) : isInitialized ? (
          <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Enter your admin email"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#0B4F9C] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1366C2] disabled:opacity-60"
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSetupSubmit} noValidate className="space-y-4">
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-[#0B4F9C]">
              No administrator exists yet. This one-time form locks automatically once the first
              super-admin account is created.
            </div>

            <div>
              <label htmlFor="setup-name" className="block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                id="setup-name"
                type="text"
                value={setupName}
                onChange={(e) => setSetupName(e.target.value)}
                placeholder="Administrator name"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="setup-email" className="block text-xs font-semibold text-slate-700">
                Admin Email
              </label>
              <input
                id="setup-email"
                type="email"
                value={setupEmail}
                onChange={(e) => setSetupEmail(e.target.value)}
                placeholder="admin@company.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="setup-password" className="block text-xs font-semibold text-slate-700">
                Strong Password
              </label>
              <input
                id="setup-password"
                type="password"
                value={setupPassword}
                onChange={(e) => setSetupPassword(e.target.value)}
                placeholder="Min 10 chars, upper, lower, digit, symbol"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="setup-confirm-password"
                className="block text-xs font-semibold text-slate-700"
              >
                Confirm Password
              </label>
              <input
                id="setup-confirm-password"
                type="password"
                value={setupConfirmPassword}
                onChange={(e) => setSetupConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="setup-token" className="block text-xs font-semibold text-slate-700">
                Setup Token <span className="text-slate-400">(if configured on server)</span>
              </label>
              <input
                id="setup-token"
                type="password"
                value={setupToken}
                onChange={(e) => setSetupToken(e.target.value)}
                placeholder="Optional ADMIN_SETUP_TOKEN"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#0B4F9C] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1366C2] disabled:opacity-60"
            >
              {submitting ? 'Creating Admin...' : 'Initialize Super-Admin'}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4 text-center">
          <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-[#0B4F9C]">
            &larr; Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}

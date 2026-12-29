/**
 * Reusable empty or error state card with optional retry action.
 */
export default function StateMessage({
  variant = 'empty',
  title,
  message,
  actionLabel,
  onAction
}) {
  const isError = variant === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`rounded-2xl border p-8 text-center shadow-xs ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-900'
          : 'border-slate-200 bg-white text-slate-800'
      }`}
    >
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className={`mx-auto mt-2 max-w-lg text-sm ${isError ? 'text-rose-700' : 'text-slate-600'}`}>
        {message}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

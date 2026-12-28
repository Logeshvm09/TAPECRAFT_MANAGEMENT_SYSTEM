/**
 * Reusable corporate status indicator pill.
 */
export default function StatusBadge({ tone = 'neutral', label }) {
  const toneClasses = {
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    error: 'bg-rose-50 text-rose-700 border-rose-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    info: 'bg-blue-50 text-[#0B4F9C] border-blue-200',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200'
  };

  const dotClasses = {
    success: 'bg-emerald-600',
    warning: 'bg-amber-500',
    error: 'bg-rose-600',
    danger: 'bg-rose-600',
    info: 'bg-[#0B4F9C]',
    neutral: 'bg-slate-500'
  };

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${toneClasses[tone] || toneClasses.neutral}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotClasses[tone] || dotClasses.neutral}`} />
      {label}
    </span>
  );
}

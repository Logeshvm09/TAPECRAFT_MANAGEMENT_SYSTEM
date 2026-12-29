/**
 * Clearly marked placeholder banner for CMS fields not yet populated in MongoDB.
 */
export default function PlaceholderNotice({ title, message }) {
  return (
    <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/80 p-5 text-left">
      <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
        Placeholder &mdash; Pending Verification
      </p>
      {title && <h3 className="mt-1.5 text-sm font-semibold text-slate-900">{title}</h3>}
      <p className="mt-1 text-sm leading-relaxed text-slate-600">{message}</p>
    </div>
  );
}

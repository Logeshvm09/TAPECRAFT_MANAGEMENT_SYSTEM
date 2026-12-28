import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import useDocumentMeta from '../../hooks/useDocumentMeta';

const BASELINE_GUIDES = [
  {
    key: 'guide-bopp-selection',
    tag: 'Selection Guide',
    title: 'How to Choose BOPP Width & Film Finish for Carton Sealing',
    summary:
      'Selecting the appropriate roll width (such as 24mm, 36mm, 48mm, or 72mm) and film transparency depends on corrugated flap size, storage dust levels, and whether clear, tan, or brand-printed visibility is needed.',
    bullets: [
      'Use Transparent BOPP when carton barcode or outer shipping labels need full visibility.',
      'Choose Brown / Tan BOPP to match natural kraft corrugated boxes seamlessly.',
      'Select wider widths (60mm–72mm) for heavier export cartons needing wider flap overlap.'
    ]
  },
  {
    key: 'guide-custom-printing',
    tag: 'Branding Guide',
    title: 'Preparing Logo Artwork for Custom Printed Packaging Tapes',
    summary:
      'Clear high-contrast artwork ensures sharp flexo print impression along the roll circumference and supports tamper-evident carton identification across transit routes.',
    bullets: [
      'Submit high-resolution PNG, JPEG, WebP, or vector PDF files via the Customization page.',
      'Keep brand marks and handling instructions high-contrast against Clear, White, or Tan base film.',
      'Confirm repeat length, ink count, and Minimum Order Quantity prior to cylinder readiness.'
    ]
  },
  {
    key: 'guide-colour-coding',
    tag: 'Warehouse Efficiency',
    title: 'Using Coloured & Kraft Tapes for Dispatch Segregation',
    summary:
      'Solid colour BOPP tapes (green, orange, purple, black) and kraft paper backing tapes help warehouse teams visually identify order batches, courier zones, or plastic-reduced parcel seals.',
    bullets: [
      'Assign distinct tape colours per customer batch or garment dispatch destination.',
      'Use Kraft Paper self-adhesive tape where paper-matched box aesthetics are preferred.',
      'Request pre-order trial sample rolls to check adhesion against your specific carton linerboard.'
    ]
  }
];

export default function BuyerGuidesPage() {
  useDocumentMeta(
    'Buyer Guides & Packaging Notes',
    'Practical B2B buyer guides for selecting BOPP tape widths, custom brand printing artwork, and dispatch colour coding.'
  );

  const { sections } = useSiteContent();
  const cmsPosts = Array.isArray(sections)
    ? sections.filter((s) => s.category === 'blog')
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
          B2B Procurement Resources
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Buyer Guides &amp; Packaging Insights
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Practical application guidance for industrial buyers specifying carton-sealing, masking,
          colour-coding, and custom printed adhesive tapes.
        </p>
      </div>

      {/* CMS Published Blog Articles */}
      {cmsPosts.length > 0 && (
        <section className="mt-10 space-y-5">
          <h2 className="text-lg font-bold text-slate-900">Published Articles</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {cmsPosts.map((post) => (
              <article
                key={post._id || post.sectionKey}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4F9C]">
                    Blog Post
                  </span>
                  {Array.isArray(post.tags) &&
                    post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-900">{post.title || post.sectionKey}</h3>
                {post.subtitle && <p className="mt-1 text-xs font-medium text-slate-500">{post.subtitle}</p>}
                {post.body && (
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {post.body}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Practical Buyer Guides */}
      <section className="mt-10 grid gap-6 lg:grid-cols-3">
        {BASELINE_GUIDES.map((guide) => (
          <article
            key={guide.key}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div>
              <span className="rounded bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                {guide.tag}
              </span>
              <h2 className="mt-3 text-lg font-bold text-slate-900">{guide.title}</h2>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{guide.summary}</p>
              <ul className="mt-4 space-y-2 text-xs text-slate-700">
                {guide.bullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B4F9C]" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4">
              <Link
                to="/request-sample"
                className="text-xs font-semibold text-[#0B4F9C] hover:underline"
              >
                Request Sample Rolls &rarr;
              </Link>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

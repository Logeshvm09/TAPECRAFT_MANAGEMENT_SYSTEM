import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StateMessage from '../../components/common/StateMessage';
import ProductCard from '../../components/products/ProductCard';
import { useSiteContent } from '../../context/SiteContentContext';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { fetchCategories, fetchProducts } from '../../services/api';
import { findContentSection } from '../../utils/validators';

const TapeRollCanvas = lazy(() => import('../../components/three/TapeRollCanvas'));

// Contact details taken directly from BPS BROUCHER NEW-1.pdf (Page 3)
const BROCHURE_CONTACT = {
  companyName: 'Bluemoon Packaging Solutions',
  address:
    '#13-B, Second Street, Muthukumar Nagar, Uppupalayam East, Vellakoil, Tirupur (DT), PIN – 638111, Tamilnadu, India.',
  phonePrimary: '+91 88385 45035',
  phonePrimaryHref: '+918838545035',
  phoneSecondary: '+91 94885 58250',
  phoneSecondaryHref: '+919488558250',
  email: 'bluemoonpackagingsolutions@gmail.com'
};

// Product categories using original images extracted from BPS BROUCHER NEW-1.pdf
// and genuine supplied product photography for Speciality Tapes
const PRODUCT_CATEGORIES = [
  {
    id: 'bopp-tapes',
    name: 'BOPP Tapes',
    subtitle: 'Plain & Printed',
    description:
      'BOPP (Biaxially Oriented Polypropylene) tapes are widely used packaging tapes known for their reliable performance and versatility.',
    features: [
      'Strong Adhesion',
      'High Tensile Strength',
      'Durability',
      'Smooth and Glossy Finish',
      'Easy Application',
      'Cost-Effective'
    ],
    applications: [
      'Carton Sealing',
      'Packaging',
      'Shipping and Logistics',
      'Inventory Management',
      'Laminating and Splicing'
    ],
    image: '/assets/media/products/bopp-tapes-bluemoon.jpg',
    alt: 'Brown and transparent BOPP self-adhesive tape rolls with Bluemoon Packaging cores',
    fitMode: 'cover',
    to: '/products'
  },
  {
    id: 'custom-printed-tapes',
    name: 'Custom Printed Tapes',
    subtitle: 'Brand & Logo Printing',
    description:
      'Self-adhesive packaging tapes custom printed for branding, handling instructions, and carton sealing requirements.',
    features: [],
    applications: [],
    image: '/assets/media/brochure/custom-printed-tapes.png',
    alt: 'Custom printed packaging tape roll',
    fitMode: 'contain',
    to: '/customization'
  },
  {
    id: 'kraft-tapes',
    name: 'Kraft Tapes',
    subtitle: 'Strong Kraft Paper Backing',
    description:
      'Kraft paper tape is a pressure-sensitive adhesive tape made from a backing of strong kraft paper.',
    features: [
      'Strong Adhesion',
      'High Tensile Strength',
      'Durability',
      'Writable Surface',
      'Easy to Tear',
      'Eco-Friendly Options'
    ],
    applications: [
      'Packaging and Shipping',
      'Branding and Labelling',
      'Arts and Crafts',
      'Home and Office Organization'
    ],
    image: '/assets/media/brochure/kraft-tapes.png',
    alt: 'Kraft paper adhesive tape rolls',
    fitMode: 'contain',
    to: '/products'
  },
  {
    id: 'color-tapes',
    name: 'Colour Tapes',
    subtitle: 'Solid Colour Options',
    description:
      'Self-adhesive colour tapes supplied for packaging, carton sealing, and easy identification in shades including blue, yellow, and red.',
    features: [],
    applications: [],
    image: '/assets/media/brochure/color-tapes.png',
    alt: 'Blue, yellow, and red colour adhesive tape rolls',
    fitMode: 'contain',
    to: '/products'
  },
  {
    id: 'speciality-tapes',
    name: 'Speciality Tapes',
    subtitle: 'Masking & Specific Uses',
    description:
      'Speciality self-adhesive and masking tape options offered alongside our BOPP and custom printed tape range.',
    features: [],
    applications: [],
    image: '/assets/media/products/masking-tapes.jpg',
    alt: 'Speciality masking tape rolls on corrugated board',
    fitMode: 'cover',
    to: '/products'
  },
  {
    id: 'bubble-wraps',
    name: 'Bubble Wraps',
    subtitle: 'Protective Packaging',
    description:
      'Bubble wrap provides cushioning and protection for products during packaging, handling and transportation.',
    features: [],
    applications: [],
    image: '/assets/media/products/bubble-wraps.jpg',
    alt: 'Protective clear air-cushion bubble wrap rolls',
    fitMode: 'contain',
    to: '/products'
  }
];

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Quality & Production Focus',
    description:
      'Guided by our Quality and Production team, we prioritize quality control, production standardization, and continuous innovation in adhesive technology.'
  },
  {
    title: 'Strong Adhesion & Binding',
    description:
      'BOPP / OPP and Kraft tapes offering strong adhesion, high tensile strength, and dependable binding for box sealing and internal packing.'
  },
  {
    title: 'Custom Sizes & Printing',
    description:
      'Available in different widths and roll sizes as per client requirements, including custom printed tapes for branding needs.'
  },
  {
    title: 'Cost-Effective Solutions',
    description:
      'High-performance packaging tapes engineered for everyday packaging, shipping and logistics, inventory management, and industrial use.'
  }
];

const QUALITY_POINTS = [
  {
    title: 'Quality Basic Material',
    description:
      'Optimum utilization of quality basic materials strictly adhering to defined industry guidelines.'
  },
  {
    title: 'Structured Checking Procedures',
    description:
      'Our quality analysts execute stringent checking procedures against well-defined industry parameters.'
  },
  {
    title: 'Complete Tape Array',
    description:
      'Quality focus covering BOPP / OPP Self-Adhesive Tapes, Printed BOPP / OPP Tapes, Packaging Tapes, and Stationery Tapes.'
  }
];

function matchDynamicCategoryLink(categoryName, dynamicCategories) {
  if (!Array.isArray(dynamicCategories) || dynamicCategories.length === 0) return null;
  const target = categoryName.toLowerCase();
  const match = dynamicCategories.find((cat) => {
    const name = String(cat?.name || '').toLowerCase();
    const firstWord = target.split(' ')[0];
    return name && (name === target || name.includes(firstWord));
  });
  return match?.slug ? `/products?category=${encodeURIComponent(match.slug)}` : null;
}

export default function HomePage() {
  useDocumentMeta(
    'Bluemoon Packaging Solutions — Self-Adhesive Tape Manufacturer in Vellakoil',
    'Bluemoon Packaging Solutions manufactures and supplies BOPP, Kraft, Colour, Speciality, Custom Printed Tapes and Bubble Wraps from Vellakoil, Tirupur (DT), Tamilnadu, India.'
  );

  const { sections } = useSiteContent();
  const heroSection = findContentSection(sections, 'hero');
  const profileSection = findContentSection(sections, 'company_profile');
  const whyChooseSection = findContentSection(sections, 'why_choose_us');

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingCatalogue, setLoadingCatalogue] = useState(true);
  const [catalogueError, setCatalogueError] = useState('');

  const loadCataloguePreview = useCallback(async () => {
    setLoadingCatalogue(true);
    setCatalogueError('');
    try {
      const [catRes, featRes] = await Promise.all([
        fetchCategories(),
        fetchProducts({ featured: true, limit: 6 })
      ]);
      const nextCategories = catRes.data || [];
      let nextProducts = featRes.data || [];

      if (nextProducts.length === 0) {
        const latestRes = await fetchProducts({ limit: 6 });
        nextProducts = latestRes.data || [];
      }

      setCategories(nextCategories);
      setProducts(nextProducts);
    } catch (error) {
      setCatalogueError(error.message || 'Failed to load catalogue preview.');
    } finally {
      setLoadingCatalogue(false);
    }
  }, []);

  useEffect(() => {
    loadCataloguePreview();
  }, [loadCataloguePreview]);

  const resolvedWhyChoose =
    Array.isArray(whyChooseSection?.items) && whyChooseSection.items.length > 0
      ? whyChooseSection.items.map((item) => ({
          title: item.label,
          description: item.description || item.value
        }))
      : WHY_CHOOSE_ITEMS;

  return (
    <div className="bg-[#EBF2FB] text-slate-900">
      {/* 1. Hero Section — Dominant Corporate Blue & Navy with Brochure Green Accent */}
      <section className="relative overflow-hidden border-b border-[#06284F] bg-[#0B4F9C]">
        <img
          src="/assets/hero/hero-industrial-nature.png"
          alt="Packaging manufacturing environment backdrop"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
        />
        <div className="absolute inset-0 bg-[#093A73]/84" aria-hidden="true" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="space-y-5 text-white lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-md border border-[#76B82A]/60 bg-[#15803D]/30 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-100">
              <span className="h-2 w-2 rounded-full bg-[#76B82A]" aria-hidden="true" />
              Vellakoil, Tirupur (DT), Tamilnadu, India
            </p>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.95rem]">
              {heroSection?.title || 'Quality Adhesive Tapes for Your Packaging Needs'}
            </h1>

            <p className="max-w-2xl text-base font-medium leading-relaxed text-blue-100 sm:text-lg">
              {heroSection?.subtitle ||
                'Bluemoon Packaging Solutions manufactures and supplies BOPP, Kraft and Custom Printed Tapes for packaging and industrial applications.'}
            </p>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-100/90 sm:text-base">
              {heroSection?.body ||
                "From everyday packaging to customized tape requirements, we offer a range of adhesive tape solutions in different types and sizes to meet our customers' needs."}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/products"
                className="rounded-lg bg-white px-6 py-3 text-sm font-bold text-[#082A52] shadow-sm transition hover:bg-blue-50"
              >
                Explore Products
              </Link>
              <Link
                to="/request-quote"
                className="rounded-lg bg-[#15803D] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#166534]"
              >
                Request a Quote
              </Link>
              <Link
                to="/contact"
                className="rounded-lg border border-white/60 bg-[#082A52]/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#082A52]/70"
              >
                Contact Us
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-white/25 bg-white p-3.5 shadow-lg">
              <div className="grid grid-cols-2 gap-3">
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <img
                    src="/assets/media/products/bopp-tapes-bluemoon.jpg"
                    alt="Brown and transparent BOPP self-adhesive tape rolls with Bluemoon Packaging cores"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <img
                    src="/assets/media/brochure/slitting-machine.png"
                    alt="High-speed BOPP tape slitting machine"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#082A52] px-4 py-3 text-white">
                <div>
                  <p className="text-xs font-bold tracking-wide text-white">
                    {BROCHURE_CONTACT.companyName}
                  </p>
                  <p className="text-[11px] text-blue-200">
                    BOPP &middot; Kraft &middot; Colour &middot; Custom Printed Tapes
                  </p>
                </div>
                <span className="rounded bg-[#15803D] px-2.5 py-1 text-[11px] font-semibold text-white">
                  Vellakoil, India
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. About Bluemoon Packaging Solutions — Soft Corporate Blue Band */}
      <section className="border-b border-[#CFE0F5] bg-[#EBF2FB]">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#C6D9F1] bg-white p-2.5 shadow-sm">
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
                <img
                  src="/assets/media/products/branded-carton-box.jpg"
                  alt="Bluemoon Packaging Solutions outer dispatch carton"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 px-2 pb-1">
                <span className="text-xs font-semibold text-[#082A52]">
                  Vellakoil, Tirupur (DT), Tamilnadu
                </span>
                <span className="h-2.5 w-2.5 rounded-full bg-[#76B82A]" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
              About Bluemoon Packaging Solutions
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-[#082A52] sm:text-3xl">
              {profileSection?.title || 'Self-Adhesive Tape Manufacturer & Supplier in Vellakoil'}
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
              {profileSection?.body ||
                'Based in Vellakoil, India, Bluemoon Packaging Solutions manufactures and supplies a comprehensive range of self-adhesive tapes, including Packaging BOPP Tapes, Speciality Tapes, and Custom Printed Tapes.'}
            </p>
            <p className="text-sm leading-relaxed text-slate-700">
              Our BOPP / OPP self-adhesive tapes are available in different widths and roll sizes
              as per client requirements, providing strong adhesive and binding strength for box
              packing and internal packing purposes.
            </p>

            <div className="rounded-xl border border-[#C6D9F1] bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
                Our Commitment
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                Committed to excellence under the guidance of our Quality and Production team, we
                prioritize quality control, production standardization, and continuous innovation in
                adhesive technology to deliver cost-effective and high-performance solutions.
              </p>
            </div>

            <div className="pt-1">
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B4F9C] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B4F9C] transition hover:bg-[#0B4F9C] hover:text-white"
              >
                Read More About Us
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Our Product Categories — Dominant Corporate Blue Band with Brochure Product Photos */}
      <section className="border-b border-[#06284F] bg-[#0B4F9C]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A3E635]">
                Our Product Categories
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Our Range of Products
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-blue-100">
                Genuine adhesive tapes and protective bubble wraps available in different widths and
                roll sizes for packaging and industrial applications.
              </p>
            </div>
            <Link
              to="/products"
              className="rounded-lg border border-white/50 bg-[#082A52]/40 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white hover:text-[#082A52]"
            >
              View All Products &rarr;
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCT_CATEGORIES.map((category) => {
              const targetHref =
                matchDynamicCategoryLink(category.name, categories) || category.to;
              return (
                <article
                  key={category.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-sm transition hover:border-[#76B82A] hover:shadow-md"
                >
                  <div
                    className={`aspect-[4/3] w-full overflow-hidden border-b border-slate-100 ${
                      category.fitMode === 'contain'
                        ? 'flex items-center justify-center bg-white p-4'
                        : 'bg-slate-100'
                    }`}
                  >
                    <img
                      src={category.image}
                      alt={category.alt}
                      loading="lazy"
                      decoding="async"
                      className={
                        category.fitMode === 'contain'
                          ? 'h-full w-full object-contain'
                          : 'h-full w-full object-cover object-center'
                      }
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#082A52]">{category.name}</h3>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#15803D]">
                      {category.subtitle}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                      {category.description}
                    </p>

                    {category.features.length > 0 && (
                      <div className="mt-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B4F9C]">
                          Key Features
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {category.features.map((feat) => (
                            <span
                              key={feat}
                              className="rounded border border-[#CFE0F5] bg-[#EBF2FB] px-2 py-0.5 text-[11px] font-medium text-[#082A52]"
                            >
                              {feat}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {category.applications.length > 0 && (
                      <div className="mt-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                          Applications
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {category.applications.join(' · ')}
                        </p>
                      </div>
                    )}

                    <div className="mt-auto pt-5">
                      <Link
                        to={targetHref}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9C] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#082A52]"
                      >
                        Explore More
                        <span aria-hidden="true">&rarr;</span>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Dynamic published products from MongoDB (displayed automatically when available) */}
          {catalogueError ? (
            <div className="mt-8 rounded-2xl bg-white p-4">
              <StateMessage
                variant="error"
                title="Unable to Load Published Products"
                message={catalogueError}
                actionLabel="Retry"
                onAction={loadCataloguePreview}
              />
            </div>
          ) : !loadingCatalogue && products.length > 0 ? (
            <div className="mt-12 rounded-2xl border border-blue-200/30 bg-[#082A52]/70 p-6">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold text-white">Featured Products</h3>
                  <p className="mt-1 text-xs text-blue-100">
                    Published products available directly from our catalogue.
                  </p>
                </div>
                <Link
                  to="/products"
                  className="text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  Open Full Catalogue &rarr;
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Preserved Interactive 3D Tape Roll Showcase */}
      <section className="border-b border-[#C6D9F1] bg-[#DCE9F8]">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-4 lg:col-span-5">
            <p className="inline-flex items-center rounded-md border border-[#15803D]/30 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#15803D]">
              Interactive 3D Preview
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-[#082A52] sm:text-3xl">
              Preview Tape Roll Finishes in 3D
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
              Rotate the roll and compare surface finishes—Corporate Blue, Kraft / Tan, Clear Film,
              and Metallic Foil—before requesting samples or a quotation.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/customization"
                className="rounded-lg bg-[#0B4F9C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#082A52]"
              >
                Custom Printed Tapes
              </Link>
              <Link
                to="/request-sample"
                className="rounded-lg border border-[#0B4F9C] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B4F9C] transition hover:bg-blue-50"
              >
                Request Sample
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <Suspense
              fallback={
                <div className="flex h-80 items-center justify-center rounded-2xl border border-[#C6D9F1] bg-white p-4 text-sm text-slate-600">
                  Loading 3D Product Showcase...
                </div>
              }
            >
              <TapeRollCanvas
                title="Interactive 3D Tape Roll Showcase"
                subtitle="Drag to rotate, toggle auto-spin, or preview surface finishes"
              />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 4. Why Choose Bluemoon — Dark Navy Section with Blue Cards & Green Accents */}
      <section className="border-b border-[#062243] bg-[#082A52] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A3E635]">
                Why Choose Bluemoon
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {whyChooseSection?.title || 'Practical Packaging & Adhesive Tape Supply'}
              </h2>
            </div>
            <Link
              to="/about"
              className="text-sm font-semibold text-blue-200 transition hover:text-white"
            >
              About Our Company &rarr;
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {resolvedWhyChoose.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="rounded-2xl border border-[#1E4F8A] bg-[#0B3C75] p-6"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#15803D] text-xs font-bold text-white">
                  0{idx + 1}
                </span>
                <h3 className="mt-4 text-base font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-blue-100">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Manufacturing and Production — Light Corporate Blue Band with Exact Brochure Machine */}
      <section className="border-b border-[#CFE0F5] bg-[#EBF2FB]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="space-y-5 lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
              Manufacturing and Production
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-[#082A52] sm:text-3xl">
              BOPP Tape Slitting Machine &amp; Converting Operations
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
              A high-speed BOPP tape slitting machine that can produce 3000 boxes a month.
            </p>
            <p className="text-sm leading-relaxed text-slate-700">
              Under the guidance of our Quality and Production team in Vellakoil, we manufacture
              and supply BOPP / OPP self-adhesive tapes in different widths and roll sizes as per
              client requirements, focusing on quality control and production standardization.
            </p>

            <div className="rounded-xl border border-[#B8D0EC] bg-white p-4">
              <p className="text-lg font-extrabold text-[#082A52]">3,000 Boxes / Month</p>
              <p className="mt-0.5 text-xs text-slate-600">
                High-speed BOPP tape slitting machine capacity.
              </p>
            </div>

            <div className="pt-1">
              <Link
                to="/manufacturing"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F9C] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#082A52]"
              >
                Explore Manufacturing
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>

          <div className="grid gap-4 lg:col-span-7">
            <figure className="overflow-hidden rounded-2xl border border-[#C6D9F1] bg-white p-2.5 shadow-sm">
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
                <img
                  src="/assets/media/brochure/slitting-machine.png"
                  alt="High-speed BOPP tape slitting machine"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <figcaption className="px-2 pt-2.5 pb-1 text-xs font-semibold text-[#082A52]">
                Slitting Machine — High-speed BOPP tape slitting machine (3000 boxes/month)
              </figcaption>
            </figure>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="overflow-hidden rounded-2xl border border-[#C6D9F1] bg-white p-2 shadow-sm">
                <div className="aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
                  <img
                    src="/assets/media/machinery/slitting-machine-1.jpg"
                    alt="BOPP slitting and rewinding machine at the Vellakoil unit"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
              </div>
              <div className="overflow-hidden rounded-2xl border border-[#C6D9F1] bg-white p-2 shadow-sm">
                <div className="aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
                  <img
                    src="/assets/media/machinery/core-cutting-machine-1.jpg"
                    alt="Paper core cutting machine at the Vellakoil unit"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_40%]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Quality Assurance — Clean White Band with Brochure Details */}
      <section className="border-b border-[#CFE0F5] bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="space-y-4 lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
              Quality Assurance
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-[#082A52] sm:text-3xl">
              Stringent Quality Checks on Every Batch
            </h2>
            <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
              We are a quality-oriented company offering an array of BOPP / OPP Self Adhesive Tapes,
              Printed BOPP / OPP Tapes, Packaging Tapes &amp; Stationery Tapes.
            </p>
            <p className="text-sm leading-relaxed text-slate-600">
              To manufacture these tapes, we make optimum utilization of quality basic materials
              adhering to defined industry guidelines. Our quality analysts execute stringent
              checking procedures on well-defined industry parameters.
            </p>
            <div className="overflow-hidden rounded-2xl border border-[#CFE0F5] bg-slate-50 p-2">
              <div className="aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">
                <img
                  src="/assets/media/products/colour-tapes-orange.jpg"
                  alt="Finished orange BOPP tape roll showing winding and Bluemoon inner core"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:col-span-7">
            {QUALITY_POINTS.map((point) => (
              <div
                key={point.title}
                className="flex items-start gap-4 rounded-2xl border border-[#C6D9F1] bg-[#EBF2FB] p-5"
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#15803D] text-white">
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.704 5.29a1 1 0 010 1.42l-7.2 7.2a1 1 0 01-1.415 0l-3.2-3.2a1 1 0 011.414-1.42l2.493 2.494 6.493-6.494a1 1 0 011.415 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#082A52]">{point.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {point.description}
                  </p>
                </div>
              </div>
            ))}
            <div>
              <Link
                to="/quality"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B4F9C] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B4F9C] transition hover:bg-[#0B4F9C] hover:text-white"
              >
                View Quality Assurance
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Request a Quote — Closing Corporate Blue & Navy Banner with Brochure Contact Info */}
      <section className="bg-[#0B4F9C]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid items-center gap-8 rounded-2xl border border-blue-300/30 bg-[#082A52] p-8 text-white shadow-md lg:grid-cols-12 lg:p-10">
            <div className="space-y-3 lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A3E635]">
                Request a Quote
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Get in Touch for Your Packaging Tape Requirements
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
                Share the tape type, width, roll size, colour, or custom printing requirements.
                Bluemoon Packaging Solutions will respond with quotation details.
              </p>

              <address className="not-italic space-y-1.5 pt-2 text-xs leading-relaxed text-blue-100 sm:text-sm">
                <p>{BROCHURE_CONTACT.address}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  <a
                    href={`tel:${BROCHURE_CONTACT.phonePrimaryHref}`}
                    className="hover:text-white"
                  >
                    Phone: {BROCHURE_CONTACT.phonePrimary}
                  </a>
                  <a
                    href={`tel:${BROCHURE_CONTACT.phoneSecondaryHref}`}
                    className="hover:text-white"
                  >
                    {BROCHURE_CONTACT.phoneSecondary}
                  </a>
                  <a
                    href={`mailto:${BROCHURE_CONTACT.email}`}
                    className="underline decoration-blue-300/60 underline-offset-4 hover:text-white"
                  >
                    {BROCHURE_CONTACT.email}
                  </a>
                </div>
              </address>
            </div>

            <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
              <Link
                to="/request-quote"
                className="rounded-lg bg-[#15803D] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#166534]"
              >
                Request a Quote
              </Link>
              <Link
                to="/contact"
                className="rounded-lg bg-white px-6 py-3 text-sm font-bold text-[#082A52] transition hover:bg-blue-50"
              >
                Contact Us
              </Link>
              <Link
                to="/products"
                className="rounded-lg border border-white/45 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                Explore Products
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

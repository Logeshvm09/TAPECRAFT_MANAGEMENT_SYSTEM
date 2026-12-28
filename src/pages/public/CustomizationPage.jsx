import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { DEFAULT_CUSTOMIZATION_OPTIONS } from '../../data/companyInfo';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import {
  fetchCategories,
  submitCustomizationRequest,
  uploadArtworkFiles
} from '../../services/api';
import { findContentSection, validateCustomizationForm } from '../../utils/validators';

const CUSTOM_SAMPLE_PHOTOS = [
  {
    src: '/assets/media/products/custom-printed-tapes-1.jpg',
    alt: 'Custom logo printed BOPP packaging tape with Bluemoon inner core'
  },
  {
    src: '/assets/media/products/custom-printed-tapes-2.jpg',
    alt: 'Commercial custom printed packing tape roll'
  },
  {
    src: '/assets/media/products/custom-printed-tapes-3.jpg',
    alt: 'Closeup of custom surface printed BOPP tape roll'
  }
];

const ALLOWED_ARTWORK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_ARTWORK_BYTES = 5 * 1024 * 1024;

export default function CustomizationPage() {
  useDocumentMeta(
    'Custom Printed Tapes & Branding',
    'Order custom-printed BOPP tapes with your logo, preferred width, base film colour, and secure artwork upload at Bluemoon Tapes.'
  );

  const { sections } = useSiteContent();
  const customSection = findContentSection(sections, 'customization_config');
  const metadata = customSection?.metadata || {};

  const widthOptions = metadata.widths
    ? metadata.widths.split(',').map((s) => s.trim()).filter(Boolean)
    : DEFAULT_CUSTOMIZATION_OPTIONS.widths;
  const colourOptions = metadata.colours
    ? metadata.colours.split(',').map((s) => s.trim()).filter(Boolean)
    : DEFAULT_CUSTOMIZATION_OPTIONS.baseColours;
  const printingOptions = metadata.printingOptions
    ? metadata.printingOptions.split(',').map((s) => s.trim()).filter(Boolean)
    : DEFAULT_CUSTOMIZATION_OPTIONS.printingOptions;
  const moqDisplay = metadata.moq || DEFAULT_CUSTOMIZATION_OPTIONS.moqNote;

  const [categories, setCategories] = useState([]);
  const [values, setValues] = useState({
    customerName: '',
    companyName: '',
    email: '',
    phone: '',
    category: '',
    tapeSize: widthOptions[2] || '48 mm',
    baseColor: colourOptions[0] || 'Transparent / Clear',
    printingOption: printingOptions[0] || 'Single-Colour Brand Logo Print',
    printColorsCount: '1 Colour',
    requiredQuantity: '',
    logoText: '',
    requirements: ''
  });

  const [artworkFiles, setArtworkFiles] = useState([]);
  const [uploadingArtwork, setUploadingArtwork] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const successRef = useRef(null);

  useEffect(() => {
    if (submittedRecord) {
      successRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [submittedRecord]);

  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((res) => {
        if (active) setCategories(res.data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleArtworkSelect = async (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (selected.length === 0) return;

    setUploadError('');
    if (artworkFiles.length + selected.length > 3) {
      setUploadError('You can attach at most 3 artwork files per request.');
      return;
    }

    for (const file of selected) {
      if (!ALLOWED_ARTWORK_TYPES.includes(file.type)) {
        setUploadError('Unsupported artwork format. Allowed: JPEG, PNG, WebP, or PDF.');
        return;
      }
      if (file.size > MAX_ARTWORK_BYTES) {
        setUploadError(`File "${file.name}" exceeds the 5 MB limit.`);
        return;
      }
    }

    setUploadingArtwork(true);
    try {
      const res = await uploadArtworkFiles(selected);
      setArtworkFiles((prev) => [...prev, ...(res.data || [])]);
    } catch (err) {
      setUploadError(err.message || 'Artwork upload failed.');
    } finally {
      setUploadingArtwork(false);
    }
  };

  const removeArtwork = (idx) => {
    setArtworkFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const errors = validateCustomizationForm(values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: values.customerName.trim(),
        companyName: values.companyName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        tapeSize: values.tapeSize.trim(),
        baseColor: values.baseColor.trim(),
        printingOption: values.printingOption.trim(),
        printColorsCount: values.printColorsCount.trim(),
        requiredQuantity: values.requiredQuantity.trim(),
        logoText: values.logoText.trim(),
        requirements: values.requirements.trim(),
        artworkFiles,
        ...(values.category && { category: values.category })
      };

      const res = await submitCustomizationRequest(payload);
      setSubmittedRecord(res.data);
      setArtworkFiles([]);
      setFieldErrors({});
      setValues({
        customerName: '',
        companyName: '',
        email: '',
        phone: '',
        category: '',
        tapeSize: widthOptions[2] || '48 mm',
        baseColor: colourOptions[0] || 'Transparent / Clear',
        printingOption: printingOptions[0] || 'Single-Colour Brand Logo Print',
        printColorsCount: '1 Colour',
        requiredQuantity: '',
        logoText: '',
        requirements: ''
      });
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit customization request.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:ring-2 focus:ring-blue-100 focus:outline-none';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0B4F9C]">
          Brand Printing &amp; Custom Converting
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {customSection?.title || 'Custom Printed Adhesive Tapes'}
        </h1>
        <p className="mt-3 text-base text-slate-600">
          {customSection?.subtitle ||
            'Configure custom tape widths, base film colours, logo printing options, and upload your artwork securely for B2B quotation.'}
        </p>
      </div>

      {/* Real Printed Tape Sample Gallery */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {CUSTOM_SAMPLE_PHOTOS.map((photo) => (
          <div
            key={photo.src}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
          >
            <img
              src={photo.src}
              alt={photo.alt}
              loading="lazy"
              className="h-48 w-full object-cover"
            />
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Customization Process & Configurable MOQ */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Customization Workflow</h2>
            <ol className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600">
              <li className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <strong className="block text-slate-900">1. Choose Tape Specifications</strong>
                Select preferred tape width, film base colour, and ink print count.
              </li>
              <li className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <strong className="block text-slate-900">2. Upload Brand Artwork</strong>
                Attach JPEG, PNG, WebP, or vector PDF logo files (up to 5 MB per file).
              </li>
              <li className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <strong className="block text-slate-900">3. Cylinder &amp; Print Confirmation</strong>
                Our Tirupur team reviews print layout, MOQ, and dispatch schedule before production.
              </li>
            </ol>

            <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs">
              <p className="font-bold uppercase tracking-wider text-[#0B4F9C]">
                Minimum Order Quantity (MOQ)
              </p>
              <p className="mt-1.5 leading-relaxed text-slate-700">{moqDisplay}</p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                to="/request-sample"
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
              >
                Request Plain/Printed Sample
              </Link>
              <Link
                to="/products"
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#0B4F9C] hover:text-[#0B4F9C]"
              >
                Browse Products
              </Link>
            </div>
          </div>
        </aside>

        {/* Custom Tape Request Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">Request Custom Printed Quote</h2>
            <p className="mt-1 text-sm text-slate-600">
              Submit your branding specifications and optional artwork file below.
            </p>
          </div>

          {submittedRecord ? (
            <div
              ref={successRef}
              role="status"
              data-testid="customization-success"
              className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950"
            >
              <h3 className="text-lg font-semibold text-emerald-900">
                Customization Request Submitted Successfully
              </h3>
              <p className="mt-2 text-sm text-emerald-800">
                Your custom printing request for <strong>{submittedRecord.companyName}</strong> has
                been logged with status <span className="font-semibold uppercase">{submittedRecord.status}</span>.
              </p>
              <p className="mt-1 font-mono text-xs text-emerald-700">
                Reference ID: {submittedRecord.id}
              </p>
              <button
                type="button"
                onClick={() => setSubmittedRecord(null)}
                className="mt-4 rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                Submit Another Custom Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
                >
                  {submitError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cust-name" className="block text-xs font-semibold text-slate-700">
                    Contact Person <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="cust-name"
                    name="customerName"
                    type="text"
                    value={values.customerName}
                    onChange={handleChange}
                    placeholder="Full name"
                    className={inputClass}
                  />
                  {fieldErrors.customerName && (
                    <p className="mt-1 text-xs text-rose-600">{fieldErrors.customerName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cust-company" className="block text-xs font-semibold text-slate-700">
                    Company Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="cust-company"
                    name="companyName"
                    type="text"
                    value={values.companyName}
                    onChange={handleChange}
                    placeholder="Your organization name"
                    className={inputClass}
                  />
                  {fieldErrors.companyName && (
                    <p className="mt-1 text-xs text-rose-600">{fieldErrors.companyName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cust-email" className="block text-xs font-semibold text-slate-700">
                    Business Email <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="cust-email"
                    name="email"
                    type="email"
                    value={values.email}
                    onChange={handleChange}
                    placeholder="buyer@company.com"
                    className={inputClass}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-semibold text-slate-700">
                    Phone Number
                  </label>
                  <input
                    id="cust-phone"
                    name="phone"
                    type="text"
                    value={values.phone}
                    onChange={handleChange}
                    placeholder="Optional contact phone"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="cust-tapeSize" className="block text-xs font-semibold text-slate-700">
                    Tape Size / Width <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="cust-tapeSize"
                    name="tapeSize"
                    value={values.tapeSize}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    {widthOptions.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.tapeSize && (
                    <p className="mt-1 text-xs text-rose-600">{fieldErrors.tapeSize}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cust-baseColor" className="block text-xs font-semibold text-slate-700">
                    Base Film Colour
                  </label>
                  <select
                    id="cust-baseColor"
                    name="baseColor"
                    value={values.baseColor}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    {colourOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="cust-printingOption"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Printing Option
                  </label>
                  <select
                    id="cust-printingOption"
                    name="printingOption"
                    value={values.printingOption}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    {printingOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cust-qty" className="block text-xs font-semibold text-slate-700">
                    Required Order Quantity <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="cust-qty"
                    name="requiredQuantity"
                    type="text"
                    value={values.requiredQuantity}
                    onChange={handleChange}
                    placeholder="e.g., 500 rolls / 20 cartons"
                    className={inputClass}
                  />
                  {fieldErrors.requiredQuantity && (
                    <p className="mt-1 text-xs text-rose-600">{fieldErrors.requiredQuantity}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="cust-category" className="block text-xs font-semibold text-slate-700">
                    Related Category (Optional)
                  </label>
                  <select
                    id="cust-category"
                    name="category"
                    value={values.category}
                    onChange={handleChange}
                    className={inputClass}
                  >
                    <option value="">Custom Printed Tapes</option>
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cust-logoText" className="block text-xs font-semibold text-slate-700">
                    Logo / Brand Text to Print
                  </label>
                  <input
                    id="cust-logoText"
                    name="logoText"
                    type="text"
                    value={values.logoText}
                    onChange={handleChange}
                    placeholder="Company name, handling mark, website, etc."
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Secure Artwork Upload Box */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Artwork / Logo Upload (Optional)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      JPEG, PNG, WebP, or PDF &middot; max 5 MB per file &middot; up to 3 files
                    </p>
                  </div>
                  <label className="cursor-pointer rounded-lg border border-[#0B4F9C]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B4F9C] shadow-xs transition hover:bg-blue-50">
                    {uploadingArtwork ? 'Uploading...' : '+ Upload Artwork'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                      multiple
                      disabled={uploadingArtwork}
                      onChange={handleArtworkSelect}
                      className="sr-only"
                    />
                  </label>
                </div>

                {uploadError && (
                  <p role="alert" className="text-xs font-medium text-rose-700">
                    {uploadError}
                  </p>
                )}

                {artworkFiles.length > 0 && (
                  <ul className="space-y-2">
                    {artworkFiles.map((file, idx) => (
                      <li
                        key={`${file.filename}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        <span className="truncate font-medium text-slate-800">
                          {file.originalName || file.filename}{' '}
                          <span className="text-slate-400">
                            ({Math.max(1, Math.round((file.size || 0) / 1024))} KB)
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeArtwork(idx)}
                          className="shrink-0 font-semibold text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label htmlFor="cust-requirements" className="block text-xs font-semibold text-slate-700">
                  Additional Printing / Roll Requirements
                </label>
                <textarea
                  id="cust-requirements"
                  name="requirements"
                  rows={3}
                  value={values.requirements}
                  onChange={handleChange}
                  placeholder="Share roll length, Pantone/ink colour preference, or core branding notes..."
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={submitting || uploadingArtwork}
                className="w-full rounded-lg bg-[#0B4F9C] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1366C2] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {submitting ? 'Submitting Request...' : 'Submit Custom Tape Request'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

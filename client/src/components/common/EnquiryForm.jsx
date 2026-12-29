import { useEffect, useRef, useState } from 'react';
import { fetchCategories, fetchProducts, submitEnquiry } from '../../services/api';
import { validateEnquiryForm } from '../../utils/validators';

/**
 * Reusable validated B2B product enquiry & quotation form.
 */
export default function EnquiryForm({
  preselectedProductId = '',
  preselectedCategoryId = '',
  preselectedProductName = '',
  compact = false,
  enquiryType = 'quote'
}) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const [formValues, setFormValues] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    location: '',
    category: preselectedCategoryId,
    product: preselectedProductId,
    subject: preselectedProductName ? `Quotation enquiry: ${preselectedProductName}` : '',
    estimatedQuantity: '',
    tapeSize: '',
    customizationRequirements: '',
    message: ''
  });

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
    setFormValues((prev) => ({
      ...prev,
      category: preselectedCategoryId || prev.category,
      product: preselectedProductId || prev.product,
      subject:
        preselectedProductName && !prev.subject
          ? `Quotation enquiry: ${preselectedProductName}`
          : prev.subject
    }));
  }, [preselectedCategoryId, preselectedProductId, preselectedProductName]);

  useEffect(() => {
    let active = true;
    async function loadOptions() {
      setLoadingOptions(true);
      try {
        const [catRes, prodRes] = await Promise.all([
          fetchCategories(),
          fetchProducts({ limit: 100 })
        ]);
        if (!active) return;
        setCategories(catRes.data || []);
        setProducts(prodRes.data || []);
      } catch {
        // Dropdown options remain optional if API is momentarily unavailable
      } finally {
        if (active) setLoadingOptions(false);
      }
    }
    loadOptions();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const errors = validateEnquiryForm(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const qty = formValues.estimatedQuantity.trim();
      const payload = {
        companyName: formValues.companyName.trim(),
        contactName: formValues.contactName.trim(),
        email: formValues.email.trim(),
        phone: formValues.phone.trim(),
        location: formValues.location.trim(),
        subject: formValues.subject.trim(),
        estimatedQuantity: qty,
        requiredQuantity: qty,
        tapeSize: formValues.tapeSize.trim(),
        customizationRequirements: formValues.customizationRequirements.trim(),
        enquiryType,
        message: formValues.message.trim(),
        ...(formValues.category && { category: formValues.category }),
        ...(formValues.product && { product: formValues.product })
      };

      const response = await submitEnquiry(payload);
      setSubmittedRecord(response.data);
      setFieldErrors({});
      setFormValues({
        companyName: '',
        contactName: '',
        email: '',
        phone: '',
        location: '',
        category: preselectedCategoryId,
        product: preselectedProductId,
        subject: preselectedProductName ? `Quotation enquiry: ${preselectedProductName}` : '',
        estimatedQuantity: '',
        tapeSize: '',
        customizationRequirements: '',
        message: ''
      });
    } catch (error) {
      setSubmitError(error.message || 'Failed to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B4F9C] focus:ring-2 focus:ring-blue-100 focus:outline-none';

  if (submittedRecord) {
    return (
      <div
        ref={successRef}
        role="status"
        data-testid="enquiry-success"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950"
      >
        <h3 className="text-lg font-semibold text-emerald-900">Enquiry Submitted Successfully</h3>
        <p className="mt-2 text-sm text-emerald-800">
          Thank you. Your enquiry for <strong>{submittedRecord.companyName}</strong> has been
          recorded with status <span className="font-semibold uppercase">{submittedRecord.status}</span>.
        </p>
        <p className="mt-1 text-xs font-mono text-emerald-700">
          Reference ID: {submittedRecord.id}
        </p>
        <button
          type="button"
          onClick={() => setSubmittedRecord(null)}
          className="mt-4 rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
        >
          Submit Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          {submitError}
        </div>
      )}

      <div className={`grid gap-4 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
        <div>
          <label htmlFor="enquiry-companyName" className="block text-xs font-semibold text-slate-700">
            Company Name <span className="text-rose-600">*</span>
          </label>
          <input
            id="enquiry-companyName"
            name="companyName"
            type="text"
            value={formValues.companyName}
            onChange={handleChange}
            placeholder="Your organization name"
            className={inputClass}
          />
          {fieldErrors.companyName && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.companyName}</p>
          )}
        </div>

        <div>
          <label htmlFor="enquiry-contactName" className="block text-xs font-semibold text-slate-700">
            Contact Person <span className="text-rose-600">*</span>
          </label>
          <input
            id="enquiry-contactName"
            name="contactName"
            type="text"
            value={formValues.contactName}
            onChange={handleChange}
            placeholder="Full name"
            className={inputClass}
          />
          {fieldErrors.contactName && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.contactName}</p>
          )}
        </div>

        <div>
          <label htmlFor="enquiry-email" className="block text-xs font-semibold text-slate-700">
            Business Email <span className="text-rose-600">*</span>
          </label>
          <input
            id="enquiry-email"
            name="email"
            type="email"
            value={formValues.email}
            onChange={handleChange}
            placeholder="buyer@company.com"
            className={inputClass}
          />
          {fieldErrors.email && <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="enquiry-phone" className="block text-xs font-semibold text-slate-700">
            Phone Number
          </label>
          <input
            id="enquiry-phone"
            name="phone"
            type="text"
            value={formValues.phone}
            onChange={handleChange}
            placeholder="Optional contact phone"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="enquiry-location" className="block text-xs font-semibold text-slate-700">
            City / Country
          </label>
          <input
            id="enquiry-location"
            name="location"
            type="text"
            value={formValues.location}
            onChange={handleChange}
            placeholder="Delivery location"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-estimatedQuantity"
            className="block text-xs font-semibold text-slate-700"
          >
            Estimated Quantity / Order Volume
          </label>
          <input
            id="enquiry-estimatedQuantity"
            name="estimatedQuantity"
            type="text"
            value={formValues.estimatedQuantity}
            onChange={handleChange}
            placeholder="e.g., rolls, cartons, or custom run"
            className={inputClass}
          />
        </div>

        {!preselectedCategoryId && (
          <div>
            <label htmlFor="enquiry-category" className="block text-xs font-semibold text-slate-700">
              Product Category
            </label>
            <select
              id="enquiry-category"
              name="category"
              value={formValues.category}
              onChange={handleChange}
              disabled={loadingOptions}
              className={`${inputClass} disabled:bg-slate-100 disabled:opacity-70`}
            >
              <option value="">
                {loadingOptions
                  ? 'Loading categories...'
                  : categories.length > 0
                    ? 'Select category (optional)'
                    : 'General enquiry'}
              </option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {!preselectedProductId && (
          <div>
            <label htmlFor="enquiry-product" className="block text-xs font-semibold text-slate-700">
              Product Reference
            </label>
            <select
              id="enquiry-product"
              name="product"
              value={formValues.product}
              onChange={handleChange}
              disabled={loadingOptions}
              className={`${inputClass} disabled:bg-slate-100 disabled:opacity-70`}
            >
              <option value="">
                {loadingOptions
                  ? 'Loading products...'
                  : products.length > 0
                    ? 'Select product (optional)'
                    : 'Specify product in message below'}
              </option>
              {products.map((prod) => (
                <option key={prod._id} value={prod._id}>
                  {prod.name}
                  {prod.sku ? ` (${prod.sku})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="enquiry-tapeSize" className="block text-xs font-semibold text-slate-700">
            Tape Size / Dimensions
          </label>
          <input
            id="enquiry-tapeSize"
            name="tapeSize"
            type="text"
            value={formValues.tapeSize}
            onChange={handleChange}
            placeholder="e.g., 48mm x 65m, 72mm x 100m"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-customizationRequirements"
            className="block text-xs font-semibold text-slate-700"
          >
            Customization / Printing Needs
          </label>
          <input
            id="enquiry-customizationRequirements"
            name="customizationRequirements"
            type="text"
            value={formValues.customizationRequirements}
            onChange={handleChange}
            placeholder="Plain clear/brown or printed logo details"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="enquiry-subject" className="block text-xs font-semibold text-slate-700">
          Subject
        </label>
        <input
          id="enquiry-subject"
          name="subject"
          type="text"
          value={formValues.subject}
          onChange={handleChange}
          placeholder="Quotation request, custom dimensions, or sample request"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="enquiry-message" className="block text-xs font-semibold text-slate-700">
          Requirement Details <span className="text-rose-600">*</span>
        </label>
        <textarea
          id="enquiry-message"
          name="message"
          rows={compact ? 4 : 5}
          value={formValues.message}
          onChange={handleChange}
          placeholder="Describe application, roll dimensions, adhesive preference, or delivery schedule..."
          className={inputClass}
        />
        {fieldErrors.message && <p className="mt-1 text-xs text-rose-600">{fieldErrors.message}</p>}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-[#0B4F9C] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1366C2] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {submitting ? 'Submitting Enquiry...' : 'Submit B2B Enquiry'}
      </button>
    </form>
  );
}

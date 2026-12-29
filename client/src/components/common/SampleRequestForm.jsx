import { useEffect, useRef, useState } from 'react';
import { fetchCategories, fetchProducts, submitSampleRequest } from '../../services/api';
import { validateSampleForm } from '../../utils/validators';

/**
 * Validated B2B sample request form connected to POST /api/samples.
 */
export default function SampleRequestForm({
  preselectedProductId = '',
  preselectedCategoryId = ''
}) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const [values, setValues] = useState({
    customerName: '',
    companyName: '',
    email: '',
    phone: '',
    category: preselectedCategoryId,
    product: preselectedProductId,
    productLabel: '',
    sampleQuantity: '',
    tapeSize: '',
    addressLine1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    additionalRequirements: ''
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
        // Categories and products remain optional if catalogue is still empty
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
    setValues((prev) => ({ ...prev, [name]: value }));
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

    const errors = validateSampleForm(values);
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
        sampleQuantity: values.sampleQuantity.trim(),
        tapeSize: values.tapeSize.trim(),
        productLabel: values.productLabel.trim(),
        deliveryAddress: {
          line1: values.addressLine1.trim(),
          city: values.city.trim(),
          state: values.state.trim(),
          postalCode: values.postalCode.trim(),
          country: values.country.trim() || 'India'
        },
        additionalRequirements: values.additionalRequirements.trim(),
        ...(values.category && { category: values.category }),
        ...(values.product && { product: values.product })
      };

      const res = await submitSampleRequest(payload);
      setSubmittedRecord(res.data);
      setFieldErrors({});
      setValues({
        customerName: '',
        companyName: '',
        email: '',
        phone: '',
        category: preselectedCategoryId,
        product: preselectedProductId,
        productLabel: '',
        sampleQuantity: '',
        tapeSize: '',
        addressLine1: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        additionalRequirements: ''
      });
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit sample request.');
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
        data-testid="sample-success"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950"
      >
        <h3 className="text-lg font-semibold text-emerald-900">
          Sample Request Submitted Successfully
        </h3>
        <p className="mt-2 text-sm text-emerald-800">
          Thank you. Your sample request for <strong>{submittedRecord.companyName}</strong> has been
          received with status <span className="font-semibold uppercase">{submittedRecord.status}</span>.
        </p>
        <p className="mt-1 font-mono text-xs text-emerald-700">
          Reference ID: {submittedRecord.id}
        </p>
        <button
          type="button"
          onClick={() => setSubmittedRecord(null)}
          className="mt-4 rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
        >
          Submit Another Sample Request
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="sample-customerName" className="block text-xs font-semibold text-slate-700">
            Contact Person <span className="text-rose-600">*</span>
          </label>
          <input
            id="sample-customerName"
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
          <label htmlFor="sample-companyName" className="block text-xs font-semibold text-slate-700">
            Company Name <span className="text-rose-600">*</span>
          </label>
          <input
            id="sample-companyName"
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
          <label htmlFor="sample-email" className="block text-xs font-semibold text-slate-700">
            Business Email <span className="text-rose-600">*</span>
          </label>
          <input
            id="sample-email"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            placeholder="buyer@company.com"
            className={inputClass}
          />
          {fieldErrors.email && <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="sample-phone" className="block text-xs font-semibold text-slate-700">
            Phone / WhatsApp Number <span className="text-rose-600">*</span>
          </label>
          <input
            id="sample-phone"
            name="phone"
            type="text"
            value={values.phone}
            onChange={handleChange}
            placeholder="Contact number for courier dispatch"
            className={inputClass}
          />
          {fieldErrors.phone && <p className="mt-1 text-xs text-rose-600">{fieldErrors.phone}</p>}
        </div>

        <div>
          <label htmlFor="sample-category" className="block text-xs font-semibold text-slate-700">
            Product Category
          </label>
          <select
            id="sample-category"
            name="category"
            value={values.category}
            onChange={handleChange}
            disabled={loadingOptions}
            className={`${inputClass} disabled:bg-slate-100 disabled:opacity-70`}
          >
            <option value="">
              {loadingOptions
                ? 'Loading categories...'
                : categories.length > 0
                  ? 'Select category (optional)'
                  : 'General sample request'}
            </option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sample-product" className="block text-xs font-semibold text-slate-700">
            Published Product
          </label>
          <select
            id="sample-product"
            name="product"
            value={values.product}
            onChange={handleChange}
            disabled={loadingOptions}
            className={`${inputClass} disabled:bg-slate-100 disabled:opacity-70`}
          >
            <option value="">
              {loadingOptions
                ? 'Loading products...'
                : products.length > 0
                  ? 'Select product (optional)'
                  : 'Specify tape variety below'}
            </option>
            {products.map((prod) => (
              <option key={prod._id} value={prod._id}>
                {prod.name}
                {prod.sku ? ` (${prod.sku})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sample-productLabel" className="block text-xs font-semibold text-slate-700">
            Tape Variety / Description
          </label>
          <input
            id="sample-productLabel"
            name="productLabel"
            type="text"
            value={values.productLabel}
            onChange={handleChange}
            placeholder="e.g., Clear BOPP, Kraft Paper, Masking"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="sample-sampleQuantity" className="block text-xs font-semibold text-slate-700">
            Required Sample Quantity <span className="text-rose-600">*</span>
          </label>
          <input
            id="sample-sampleQuantity"
            name="sampleQuantity"
            type="text"
            value={values.sampleQuantity}
            onChange={handleChange}
            placeholder="e.g., 2 test rolls"
            className={inputClass}
          />
          {fieldErrors.sampleQuantity && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.sampleQuantity}</p>
          )}
        </div>

        <div>
          <label htmlFor="sample-tapeSize" className="block text-xs font-semibold text-slate-700">
            Preferred Width / Length
          </label>
          <input
            id="sample-tapeSize"
            name="tapeSize"
            type="text"
            value={values.tapeSize}
            onChange={handleChange}
            placeholder="e.g., 48mm x 65m"
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Sample Delivery Address
        </p>

        <div>
          <label htmlFor="sample-addressLine1" className="block text-xs font-semibold text-slate-700">
            Street / Factory / Office Address <span className="text-rose-600">*</span>
          </label>
          <input
            id="sample-addressLine1"
            name="addressLine1"
            type="text"
            value={values.addressLine1}
            onChange={handleChange}
            placeholder="Plot / Door No., Street, Industrial Area"
            className={inputClass}
          />
          {fieldErrors.addressLine1 && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.addressLine1}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label htmlFor="sample-city" className="block text-xs font-semibold text-slate-700">
              City
            </label>
            <input
              id="sample-city"
              name="city"
              type="text"
              value={values.city}
              onChange={handleChange}
              placeholder="City"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="sample-state" className="block text-xs font-semibold text-slate-700">
              State
            </label>
            <input
              id="sample-state"
              name="state"
              type="text"
              value={values.state}
              onChange={handleChange}
              placeholder="State"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="sample-postalCode" className="block text-xs font-semibold text-slate-700">
              PIN / Postal Code
            </label>
            <input
              id="sample-postalCode"
              name="postalCode"
              type="text"
              value={values.postalCode}
              onChange={handleChange}
              placeholder="638111"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="sample-country" className="block text-xs font-semibold text-slate-700">
              Country
            </label>
            <input
              id="sample-country"
              name="country"
              type="text"
              value={values.country}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="sample-additionalRequirements" className="block text-xs font-semibold text-slate-700">
          Additional Testing Requirements
        </label>
        <textarea
          id="sample-additionalRequirements"
          name="additionalRequirements"
          rows={3}
          value={values.additionalRequirements}
          onChange={handleChange}
          placeholder="Specify carton surface, temperature condition, or application test notes..."
          className={inputClass}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-[#0B4F9C] px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1366C2] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {submitting ? 'Submitting Sample Request...' : 'Submit Sample Request'}
      </button>
    </form>
  );
}

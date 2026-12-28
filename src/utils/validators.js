const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEnquiryForm(values) {
  const errors = {};

  if (!values.companyName || values.companyName.trim().length < 2) {
    errors.companyName = 'Company name must be at least 2 characters.';
  }
  if (!values.contactName || values.contactName.trim().length < 2) {
    errors.contactName = 'Contact name must be at least 2 characters.';
  }
  if (!values.email || !EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Please enter a valid business email address.';
  }
  if (!values.message || values.message.trim().length < 10) {
    errors.message = 'Please provide at least 10 characters describing your requirement.';
  }

  return errors;
}

export function validateSampleForm(values) {
  const errors = {};

  if (!values.customerName || values.customerName.trim().length < 2) {
    errors.customerName = 'Customer name must be at least 2 characters.';
  }
  if (!values.companyName || values.companyName.trim().length < 2) {
    errors.companyName = 'Company name must be at least 2 characters.';
  }
  if (!values.email || !EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Please enter a valid business email address.';
  }
  if (!values.phone || values.phone.trim().length < 7) {
    errors.phone = 'Phone number (min 7 digits) is required for sample dispatch.';
  }
  if (!values.sampleQuantity || !values.sampleQuantity.trim()) {
    errors.sampleQuantity = 'Required sample quantity is required.';
  }
  if (!values.addressLine1 || values.addressLine1.trim().length < 5) {
    errors.addressLine1 = 'Delivery address (min 5 characters) is required.';
  }

  return errors;
}

export function validateCustomizationForm(values) {
  const errors = {};

  if (!values.customerName || values.customerName.trim().length < 2) {
    errors.customerName = 'Customer name must be at least 2 characters.';
  }
  if (!values.companyName || values.companyName.trim().length < 2) {
    errors.companyName = 'Company name must be at least 2 characters.';
  }
  if (!values.email || !EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Please enter a valid business email address.';
  }
  if (!values.tapeSize || !values.tapeSize.trim()) {
    errors.tapeSize = 'Please select or specify tape width / size.';
  }
  if (!values.requiredQuantity || !values.requiredQuantity.trim()) {
    errors.requiredQuantity = 'Please enter your estimated order quantity.';
  }

  return errors;
}

/**
 * Helper to look up a SiteContent section by key from an array.
 * @param {Array} sections
 * @param {string} key
 */
export function findContentSection(sections, key) {
  if (!Array.isArray(sections)) return null;
  return sections.find((item) => item.sectionKey === key) || null;
}

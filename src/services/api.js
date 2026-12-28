const TOKEN_STORAGE_KEY = 'bluemoon_admin_token';
const unauthorizedListeners = new Set();

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredToken() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function subscribeUnauthorized(callback) {
  unauthorizedListeners.add(callback);
  return () => unauthorizedListeners.delete(callback);
}

function notifyUnauthorized() {
  for (const listener of unauthorizedListeners) {
    listener();
  }
}

/**
 * Lightweight fetch wrapper for Bluemoon Tapes API requests.
 * Supports JSON and FormData payloads, attaches JWT when requested.
 * @param {string} path
 * @param {RequestInit & { auth?: boolean }} [options]
 */
export async function apiRequest(path, options = {}) {
  const { auth = false, headers: customHeaders = {}, body, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const headers = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...customHeaders
  };

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(path, {
    headers,
    body,
    ...rest
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && auth) {
      notifyUnauthorized();
    }
    const firstDetail = Array.isArray(data?.details) && data.details[0]?.message;
    const message = firstDetail || data?.message || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.details = data?.details || null;
    throw error;
  }

  return data;
}

// Public endpoints
export function fetchSystemHealth() {
  return apiRequest('/api/health');
}

export function fetchCategories() {
  return apiRequest('/api/categories');
}

export function fetchProducts(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.category) searchParams.set('category', params.category);
  if (params.search) searchParams.set('search', params.search);
  if (params.featured) searchParams.set('featured', 'true');
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const query = searchParams.toString();
  return apiRequest(`/api/products${query ? `?${query}` : ''}`);
}

export function fetchProductByIdOrSlug(idOrSlug) {
  return apiRequest(`/api/products/${encodeURIComponent(idOrSlug)}`);
}

export function fetchSiteContent(category = '') {
  const qs = category ? `?category=${encodeURIComponent(category)}` : '';
  return apiRequest(`/api/content${qs}`);
}

export function fetchSiteContentSection(sectionKey) {
  return apiRequest(`/api/content/${encodeURIComponent(sectionKey)}`);
}

export function submitEnquiry(payload) {
  return apiRequest('/api/enquiries', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function submitSampleRequest(payload) {
  return apiRequest('/api/samples', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function submitCustomizationRequest(payload) {
  return apiRequest('/api/customizations', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function uploadArtworkFiles(files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('artwork', file);
  }
  return apiRequest('/api/uploads/artwork', {
    method: 'POST',
    body: formData
  });
}

// Admin Authentication
export function fetchSetupStatus() {
  return apiRequest('/api/auth/setup-status');
}

export function setupInitialAdmin(payload) {
  return apiRequest('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function loginAdmin(payload) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function fetchCurrentAdmin() {
  return apiRequest('/api/auth/me', { auth: true });
}

// Admin Category Management
export function fetchAdminCategories() {
  return apiRequest('/api/categories?includeInactive=true', { auth: true });
}

export function createCategory(payload) {
  return apiRequest('/api/categories', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function updateCategory(id, payload) {
  return apiRequest(`/api/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function deleteCategory(id) {
  return apiRequest(`/api/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true
  });
}

// Admin Product Management
export function fetchAdminProducts(params = {}) {
  const searchParams = new URLSearchParams();
  searchParams.set('includeInactive', 'true');
  if (params.category) searchParams.set('category', params.category);
  if (params.search) searchParams.set('search', params.search);
  if (params.featured) searchParams.set('featured', 'true');
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  return apiRequest(`/api/products?${searchParams.toString()}`, { auth: true });
}

export function createProduct(payload) {
  return apiRequest('/api/products', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function updateProduct(id, payload) {
  return apiRequest(`/api/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function deleteProduct(id) {
  return apiRequest(`/api/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true
  });
}

// Admin Product Image Uploads
export function uploadProductImages(files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('images', file);
  }
  return apiRequest('/api/uploads/products', {
    method: 'POST',
    auth: true,
    body: formData
  });
}

export function deleteUploadedImage(filename) {
  return apiRequest(`/api/uploads/products/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
    auth: true
  });
}

// Admin Enquiry Management
export function fetchAdminEnquiries(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.status) searchParams.set('status', params.status);
  if (params.search) searchParams.set('search', params.search);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const query = searchParams.toString();
  return apiRequest(`/api/enquiries${query ? `?${query}` : ''}`, { auth: true });
}

export function fetchEnquiryById(id) {
  return apiRequest(`/api/enquiries/${encodeURIComponent(id)}`, { auth: true });
}

export function updateEnquiry(id, payload) {
  return apiRequest(`/api/enquiries/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function deleteEnquiry(id) {
  return apiRequest(`/api/enquiries/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true
  });
}

// Admin CMS Content Management
export function fetchAdminContent() {
  return apiRequest('/api/content?includeUnpublished=true', { auth: true });
}

export function upsertContentSection(sectionKey, payload) {
  return apiRequest(`/api/content/${encodeURIComponent(sectionKey)}`, {
    method: 'PUT',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function deleteContentSection(sectionKey) {
  return apiRequest(`/api/content/${encodeURIComponent(sectionKey)}`, {
    method: 'DELETE',
    auth: true
  });
}

// Admin Dashboard Analytics
export function fetchDashboardAnalytics() {
  return apiRequest('/api/analytics/dashboard', { auth: true });
}

// Admin Datasheet & Media Uploads
export function uploadDatasheetPdf(file) {
  const formData = new FormData();
  formData.append('datasheet', file);
  return apiRequest('/api/uploads/datasheets', {
    method: 'POST',
    auth: true,
    body: formData
  });
}

export function fetchMediaLibrary(folder = '') {
  const qs = folder ? `?folder=${encodeURIComponent(folder)}` : '';
  return apiRequest(`/api/uploads/media${qs}`, { auth: true });
}

export function uploadMediaFiles(files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }
  return apiRequest('/api/uploads/media', {
    method: 'POST',
    auth: true,
    body: formData
  });
}

export function deleteMediaFile(folder, filename) {
  return apiRequest(
    `/api/uploads/media/${encodeURIComponent(folder)}/${encodeURIComponent(filename)}`,
    {
      method: 'DELETE',
      auth: true
    }
  );
}

// Admin Sample Requests Management
export function fetchAdminSamples(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.status) searchParams.set('status', params.status);
  if (params.search) searchParams.set('search', params.search);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();
  return apiRequest(`/api/samples${query ? `?${query}` : ''}`, { auth: true });
}

export function updateSampleRequest(id, payload) {
  return apiRequest(`/api/samples/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function deleteSampleRequest(id) {
  return apiRequest(`/api/samples/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true
  });
}

// Admin Customization Requests Management
export function fetchAdminCustomizations(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.status) searchParams.set('status', params.status);
  if (params.search) searchParams.set('search', params.search);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();
  return apiRequest(`/api/customizations${query ? `?${query}` : ''}`, { auth: true });
}

export function updateCustomizationRequest(id, payload) {
  return apiRequest(`/api/customizations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function deleteCustomizationRequest(id) {
  return apiRequest(`/api/customizations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true
  });
}

// Admin Customer History & Management
export function fetchAdminCustomers(params = {}) {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set('search', params.search);
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  const query = searchParams.toString();
  return apiRequest(`/api/customers${query ? `?${query}` : ''}`, { auth: true });
}

export function fetchCustomerHistory(email) {
  return apiRequest(`/api/customers/${encodeURIComponent(email)}`, { auth: true });
}

// Admin User & Role Management
export function fetchAdminUsers() {
  return apiRequest('/api/users', { auth: true });
}

export function createAdminUser(payload) {
  return apiRequest('/api/users', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function updateAdminUser(id, payload) {
  return apiRequest(`/api/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    auth: true,
    body: JSON.stringify(payload)
  });
}

export function deleteAdminUser(id) {
  return apiRequest(`/api/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true
  });
}

export function changeOwnPassword(payload) {
  return apiRequest('/api/auth/change-password', {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload)
  });
}

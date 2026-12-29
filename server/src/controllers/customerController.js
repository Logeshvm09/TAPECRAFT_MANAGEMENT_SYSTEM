import Enquiry from '../models/Enquiry.js';
import SampleRequest from '../models/SampleRequest.js';
import CustomizationRequest from '../models/CustomizationRequest.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createHttpError } from '../utils/httpError.js';
import { isValidEmail, parsePagination } from '../utils/validators.js';

function mergeCustomerMap(map, record, sourceKey) {
  const email = (record.email || '').trim().toLowerCase();
  if (!email) return;

  const existing = map.get(email) || {
    email,
    companyName: record.companyName || '',
    contactName: record.contactName || record.customerName || '',
    phone: record.phone || '',
    location: record.location || record.deliveryAddress?.city || '',
    enquiryCount: 0,
    sampleCount: 0,
    customizationCount: 0,
    totalInteractions: 0,
    firstContactAt: record.createdAt,
    lastActivityAt: record.createdAt
  };

  existing[sourceKey] += 1;
  existing.totalInteractions += 1;

  if (!existing.companyName && record.companyName) existing.companyName = record.companyName;
  if (!existing.contactName && (record.contactName || record.customerName)) {
    existing.contactName = record.contactName || record.customerName;
  }
  if (!existing.phone && record.phone) existing.phone = record.phone;
  if (!existing.location && (record.location || record.deliveryAddress?.city)) {
    existing.location = record.location || record.deliveryAddress?.city;
  }

  if (new Date(record.createdAt) < new Date(existing.firstContactAt)) {
    existing.firstContactAt = record.createdAt;
  }
  if (new Date(record.createdAt) > new Date(existing.lastActivityAt)) {
    existing.lastActivityAt = record.createdAt;
  }

  map.set(email, existing);
}

/**
 * GET /api/customers (Admin)
 * Derives unique B2B customer summaries across enquiries, sample requests, and customization requests.
 */
export const listCustomers = asyncHandler(async (req, res) => {
  const [enquiries, samples, customizations] = await Promise.all([
    Enquiry.find({}, 'email companyName contactName phone location createdAt').lean(),
    SampleRequest.find({}, 'email companyName customerName phone deliveryAddress createdAt').lean(),
    CustomizationRequest.find({}, 'email companyName customerName phone createdAt').lean()
  ]);

  const map = new Map();
  for (const e of enquiries) mergeCustomerMap(map, e, 'enquiryCount');
  for (const s of samples) mergeCustomerMap(map, s, 'sampleCount');
  for (const c of customizations) mergeCustomerMap(map, c, 'customizationCount');

  let customers = Array.from(map.values()).sort(
    (a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt)
  );

  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  if (search) {
    customers = customers.filter(
      (c) =>
        c.email.includes(search) ||
        c.companyName.toLowerCase().includes(search) ||
        c.contactName.toLowerCase().includes(search) ||
        c.phone.toLowerCase().includes(search)
    );
  }

  const total = customers.length;
  const { page, limit, skip } = parsePagination(req.query);
  const paginated = customers.slice(skip, skip + limit);

  res.json({
    status: 'ok',
    data: paginated,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  });
});

/**
 * GET /api/customers/:email (Admin)
 * Returns customer profile summary and chronological enquiry/sample/customization history.
 */
export const getCustomerHistory = asyncHandler(async (req, res) => {
  const email = decodeURIComponent(req.params.email || '').trim().toLowerCase();
  if (!isValidEmail(email)) {
    throw createHttpError(400, 'Valid customer email parameter is required');
  }

  const [enquiries, sampleRequests, customizationRequests] = await Promise.all([
    Enquiry.find({ email })
      .populate('product', 'name slug sku')
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .lean(),
    SampleRequest.find({ email })
      .populate('product', 'name slug sku')
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .lean(),
    CustomizationRequest.find({ email })
      .populate('product', 'name slug sku')
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .lean()
  ]);

  if (enquiries.length === 0 && sampleRequests.length === 0 && customizationRequests.length === 0) {
    throw createHttpError(404, 'No customer records found for this email address');
  }

  const map = new Map();
  for (const e of enquiries) mergeCustomerMap(map, e, 'enquiryCount');
  for (const s of sampleRequests) mergeCustomerMap(map, s, 'sampleCount');
  for (const c of customizationRequests) mergeCustomerMap(map, c, 'customizationCount');

  res.json({
    status: 'ok',
    data: {
      customer: map.get(email),
      enquiries,
      sampleRequests,
      customizationRequests
    }
  });
});

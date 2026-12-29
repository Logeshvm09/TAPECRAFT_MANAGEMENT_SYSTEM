import Product from '../models/Product.js';
import ProductCategory from '../models/ProductCategory.js';
import Enquiry, { ENQUIRY_STATUSES } from '../models/Enquiry.js';
import SampleRequest, { SAMPLE_STATUSES } from '../models/SampleRequest.js';
import CustomizationRequest from '../models/CustomizationRequest.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /api/analytics/dashboard (Admin)
 * Returns live database metrics, monthly enquiry volume, status distribution, and recent activities.
 */
export const getDashboardAnalytics = asyncHandler(async (_req, res) => {
  const now = new Date();
  const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    totalProducts,
    activeProducts,
    totalCategories,
    activeCategories,
    totalEnquiries,
    totalSamples,
    totalCustomizations,
    enquiryStatusAgg,
    sampleStatusAgg,
    monthlyEnquiryAgg,
    recentEnquiries,
    recentSamples,
    recentCustomizations,
    uniqueEmailsAgg
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    ProductCategory.countDocuments(),
    ProductCategory.countDocuments({ isActive: true }),
    Enquiry.countDocuments(),
    SampleRequest.countDocuments(),
    CustomizationRequest.countDocuments(),
    Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    SampleRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Enquiry.aggregate([
      { $match: { createdAt: { $gte: sixMonthsStart } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]),
    Enquiry.find({}, 'companyName contactName email status subject createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    SampleRequest.find({}, 'companyName customerName email status sampleQuantity createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    CustomizationRequest.find({}, 'companyName customerName email status tapeSize createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Enquiry.distinct('email')
  ]);

  const sampleEmails = await SampleRequest.distinct('email');
  const customEmails = await CustomizationRequest.distinct('email');
  const uniqueCustomers = new Set([...uniqueEmailsAgg, ...sampleEmails, ...customEmails]).size;

  const enquiryStatusDistribution = ENQUIRY_STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
  for (const row of enquiryStatusAgg) {
    enquiryStatusDistribution[row._id] = row.count;
  }

  const sampleStatusDistribution = SAMPLE_STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
  for (const row of sampleStatusAgg) {
    sampleStatusDistribution[row._id] = row.count;
  }

  const pendingEnquiries =
    (enquiryStatusDistribution.new || 0) +
    (enquiryStatusDistribution.pending || 0) +
    (enquiryStatusDistribution.in_review || 0) +
    (enquiryStatusDistribution.in_progress || 0);

  const completedEnquiries =
    (enquiryStatusDistribution.completed || 0) +
    (enquiryStatusDistribution.closed || 0) +
    (enquiryStatusDistribution.quoted || 0) +
    (enquiryStatusDistribution.quotation_sent || 0);

  const monthlyMap = new Map();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const dt = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    monthlyMap.set(key, {
      month: key,
      label: dt.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
      count: 0
    });
  }
  for (const row of monthlyEnquiryAgg) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    if (monthlyMap.has(key)) {
      monthlyMap.get(key).count = row.count;
    }
  }

  const recentActivities = [
    ...recentEnquiries.map((e) => ({
      type: 'enquiry',
      id: e._id,
      companyName: e.companyName,
      contactName: e.contactName,
      summary: e.subject || 'B2B Product Enquiry',
      status: e.status,
      createdAt: e.createdAt
    })),
    ...recentSamples.map((s) => ({
      type: 'sample',
      id: s._id,
      companyName: s.companyName,
      contactName: s.customerName,
      summary: `Sample Request (${s.sampleQuantity})`,
      status: s.status,
      createdAt: s.createdAt
    })),
    ...recentCustomizations.map((c) => ({
      type: 'customization',
      id: c._id,
      companyName: c.companyName,
      contactName: c.customerName,
      summary: `Custom Tape (${c.tapeSize})`,
      status: c.status,
      createdAt: c.createdAt
    }))
  ]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  res.json({
    status: 'ok',
    data: {
      cards: {
        totalProducts,
        activeProducts,
        totalCategories,
        activeCategories,
        totalEnquiries,
        pendingEnquiries,
        completedEnquiries,
        totalSamples,
        pendingSamples: sampleStatusDistribution.pending || 0,
        totalCustomizations,
        uniqueCustomers
      },
      enquiryStatusDistribution,
      sampleStatusDistribution,
      monthlyEnquiries: Array.from(monthlyMap.values()),
      recentEnquiries,
      recentActivities
    }
  });
});

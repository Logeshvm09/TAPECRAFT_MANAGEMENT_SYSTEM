import mongoose from 'mongoose';
import env from '../config/env.js';
import { connectDatabase } from '../config/db.js';
import ProductCategory from '../models/ProductCategory.js';
import Product from '../models/Product.js';
import Enquiry from '../models/Enquiry.js';
import SiteContent from '../models/SiteContent.js';

/**
 * Seed clearly labeled [TEST DATA] records for API & DB verification only.
 * Does NOT create any admin user and does NOT invent real company specifications.
 * Pass `--clean` to remove all records marked `isTestRecord: true`.
 */
async function run() {
  const shouldCleanOnly = process.argv.includes('--clean');

  try {
    await connectDatabase(env.mongoUri);
    console.log(`[DB] Connected to ${mongoose.connection.name}`);

    const cleanResult = await Promise.all([
      Product.deleteMany({ isTestRecord: true }),
      ProductCategory.deleteMany({ isTestRecord: true }),
      Enquiry.deleteMany({ isTestRecord: true }),
      SiteContent.deleteMany({ isTestRecord: true })
    ]);

    if (shouldCleanOnly) {
      console.log('[Clean] Removed test records:', {
        products: cleanResult[0].deletedCount,
        categories: cleanResult[1].deletedCount,
        enquiries: cleanResult[2].deletedCount,
        siteContent: cleanResult[3].deletedCount
      });
      return;
    }

    const category = await ProductCategory.create({
      name: '[TEST DATA] Sample Tape Category',
      slug: 'test-sample-tape-category',
      description: '[TEST DATA] Placeholder category created strictly for automated API verification.',
      displayOrder: 99,
      isActive: true,
      isTestRecord: true
    });

    const product = await Product.create({
      name: '[TEST DATA] Sample Industrial Roll',
      slug: 'test-sample-industrial-roll',
      sku: 'TEST-SKU-001',
      category: category._id,
      shortDescription: '[TEST DATA] Placeholder product record for schema and endpoint testing.',
      description: '[TEST DATA] Replace or remove via the Admin Dashboard.',
      specifications: [
        { label: '[TEST DATA] Sample Attribute', value: 'Configurable', unit: '' }
      ],
      applications: ['[TEST DATA] API Verification'],
      viewerConfig: {
        colorHex: '#0284c7',
        coreColorHex: '#a17c58',
        opacity: 0.95
      },
      isFeatured: true,
      isActive: true,
      isTestRecord: true
    });

    const enquiry = await Enquiry.create({
      companyName: '[TEST DATA] Sample Buyer Corp',
      contactName: '[TEST DATA] Test Contact',
      email: 'test-buyer@example.invalid',
      subject: '[TEST DATA] API Verification Enquiry',
      estimatedQuantity: '[TEST DATA] Sample Quantity',
      message: '[TEST DATA] Placeholder B2B enquiry record for testing enquiry persistence.',
      product: product._id,
      category: category._id,
      status: 'new',
      isTestRecord: true
    });

    const content = await SiteContent.create({
      sectionKey: 'test_sample_section',
      title: '[TEST DATA] Sample CMS Section',
      subtitle: '[TEST DATA] Placeholder editable section',
      body: '[TEST DATA] This record exists only for CMS endpoint verification.',
      isPublished: true,
      isTestRecord: true
    });

    console.log('[Seed] Created clearly labeled test records:', {
      categoryId: category._id.toString(),
      productId: product._id.toString(),
      enquiryId: enquiry._id.toString(),
      contentKey: content.sectionKey
    });
  } finally {
    await mongoose.connection.close();
  }
}

run().catch((err) => {
  console.error('[Seed Error]', err.message);
  process.exit(1);
});

import mongoose from 'mongoose';
import { SAFE_ARTWORK_URL_REGEX } from '../utils/validators.js';

export const ENQUIRY_STATUSES = [
  'new',
  'pending',
  'in_review',
  'in_progress',
  'quoted',
  'quotation_sent',
  'completed',
  'closed',
  'rejected'
];

export const ENQUIRY_TYPES = ['quote', 'general', 'contact', 'customization'];

const artworkFileSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
      trim: true,
      match: [SAFE_ARTWORK_URL_REGEX, 'Artwork URL must reference an uploaded artwork asset']
    },
    filename: {
      type: String,
      trim: true,
      maxlength: [160, 'Filename cannot exceed 160 characters'],
      default: ''
    },
    originalName: {
      type: String,
      trim: true,
      maxlength: [160, 'Original filename cannot exceed 160 characters'],
      default: ''
    },
    mimeType: {
      type: String,
      trim: true,
      maxlength: [80, 'MIME type cannot exceed 80 characters'],
      default: ''
    },
    size: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      required: true
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Status history note cannot exceed 500 characters'],
      default: ''
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AdminUser',
      default: null
    },
    changedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const enquirySchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [140, 'Company name cannot exceed 140 characters']
    },
    contactName: {
      type: String,
      required: [true, 'Contact person name is required'],
      trim: true,
      minlength: [2, 'Contact name must be at least 2 characters'],
      maxlength: [100, 'Contact name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address']
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'Phone number cannot exceed 30 characters'],
      default: ''
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
      default: ''
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductCategory',
      default: null
    },
    subject: {
      type: String,
      trim: true,
      maxlength: [160, 'Subject cannot exceed 160 characters'],
      default: ''
    },
    estimatedQuantity: {
      type: String,
      trim: true,
      maxlength: [100, 'Estimated quantity cannot exceed 100 characters'],
      default: ''
    },
    requiredQuantity: {
      type: String,
      trim: true,
      maxlength: [100, 'Required quantity cannot exceed 100 characters'],
      default: ''
    },
    tapeSize: {
      type: String,
      trim: true,
      maxlength: [100, 'Tape size cannot exceed 100 characters'],
      default: ''
    },
    enquiryType: {
      type: String,
      enum: ENQUIRY_TYPES,
      default: 'quote'
    },
    customizationRequirements: {
      type: String,
      trim: true,
      maxlength: [2000, 'Customization requirements cannot exceed 2000 characters'],
      default: ''
    },
    printingOptions: {
      type: String,
      trim: true,
      maxlength: [500, 'Printing options cannot exceed 500 characters'],
      default: ''
    },
    artworkFiles: {
      type: [artworkFileSchema],
      default: []
    },
    message: {
      type: String,
      required: [true, 'Enquiry message is required'],
      trim: true,
      minlength: [10, 'Enquiry message must be at least 10 characters'],
      maxlength: [3000, 'Enquiry message cannot exceed 3000 characters']
    },
    status: {
      type: String,
      enum: {
        values: ENQUIRY_STATUSES,
        message: `Status must be one of: ${ENQUIRY_STATUSES.join(', ')}`
      },
      default: 'new'
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: [3000, 'Admin notes cannot exceed 3000 characters'],
      default: ''
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AdminUser',
      default: null
    },
    isTestRecord: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ email: 1 });

const Enquiry = mongoose.model('Enquiry', enquirySchema);

export default Enquiry;

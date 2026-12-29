import mongoose from 'mongoose';
import { SAFE_ARTWORK_URL_REGEX } from '../utils/validators.js';

export const CUSTOMIZATION_STATUSES = [
  'new',
  'pending',
  'in_review',
  'in_progress',
  'quoted',
  'completed',
  'rejected'
];

const artworkAssetSchema = new mongoose.Schema(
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

const customStatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: CUSTOMIZATION_STATUSES,
      required: true
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Status note cannot exceed 500 characters'],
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

const customizationRequestSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      minlength: [2, 'Customer name must be at least 2 characters'],
      maxlength: [100, 'Customer name cannot exceed 100 characters']
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [140, 'Company name cannot exceed 140 characters']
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
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductCategory',
      default: null
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null
    },
    tapeSize: {
      type: String,
      required: [true, 'Tape size is required'],
      trim: true,
      maxlength: [100, 'Tape size cannot exceed 100 characters']
    },
    baseColor: {
      type: String,
      trim: true,
      maxlength: [60, 'Base color cannot exceed 60 characters'],
      default: ''
    },
    printingOption: {
      type: String,
      trim: true,
      maxlength: [160, 'Printing option cannot exceed 160 characters'],
      default: ''
    },
    printColorsCount: {
      type: String,
      trim: true,
      maxlength: [40, 'Print colors count cannot exceed 40 characters'],
      default: ''
    },
    requiredQuantity: {
      type: String,
      required: [true, 'Required order quantity is required'],
      trim: true,
      maxlength: [100, 'Required quantity cannot exceed 100 characters']
    },
    logoText: {
      type: String,
      trim: true,
      maxlength: [300, 'Logo/brand printing text cannot exceed 300 characters'],
      default: ''
    },
    artworkFiles: {
      type: [artworkAssetSchema],
      default: []
    },
    requirements: {
      type: String,
      trim: true,
      maxlength: [2000, 'Customization details cannot exceed 2000 characters'],
      default: ''
    },
    status: {
      type: String,
      enum: CUSTOMIZATION_STATUSES,
      default: 'new'
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Admin notes cannot exceed 2000 characters'],
      default: ''
    },
    statusHistory: {
      type: [customStatusHistorySchema],
      default: []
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

customizationRequestSchema.index({ status: 1, createdAt: -1 });
customizationRequestSchema.index({ email: 1, createdAt: -1 });

const CustomizationRequest = mongoose.model('CustomizationRequest', customizationRequestSchema);

export default CustomizationRequest;

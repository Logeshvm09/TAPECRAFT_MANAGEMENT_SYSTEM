import mongoose from 'mongoose';

export const SAMPLE_STATUSES = ['pending', 'approved', 'rejected', 'dispatched', 'delivered'];

const sampleStatusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: SAMPLE_STATUSES,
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

const sampleRequestSchema = new mongoose.Schema(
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
      required: [true, 'Phone number is required'],
      trim: true,
      minlength: [7, 'Phone number must be at least 7 characters'],
      maxlength: [30, 'Phone number cannot exceed 30 characters']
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
    productLabel: {
      type: String,
      trim: true,
      maxlength: [160, 'Product label cannot exceed 160 characters'],
      default: ''
    },
    sampleQuantity: {
      type: String,
      required: [true, 'Required sample quantity is required'],
      trim: true,
      minlength: [1, 'Sample quantity is required'],
      maxlength: [100, 'Sample quantity cannot exceed 100 characters']
    },
    tapeSize: {
      type: String,
      trim: true,
      maxlength: [100, 'Tape size cannot exceed 100 characters'],
      default: ''
    },
    deliveryAddress: {
      line1: {
        type: String,
        required: [true, 'Delivery address is required'],
        trim: true,
        minlength: [5, 'Delivery address must be at least 5 characters'],
        maxlength: [300, 'Address line cannot exceed 300 characters']
      },
      city: {
        type: String,
        trim: true,
        maxlength: [80, 'City cannot exceed 80 characters'],
        default: ''
      },
      state: {
        type: String,
        trim: true,
        maxlength: [80, 'State cannot exceed 80 characters'],
        default: ''
      },
      postalCode: {
        type: String,
        trim: true,
        maxlength: [20, 'Postal code cannot exceed 20 characters'],
        default: ''
      },
      country: {
        type: String,
        trim: true,
        maxlength: [80, 'Country cannot exceed 80 characters'],
        default: 'India'
      }
    },
    additionalRequirements: {
      type: String,
      trim: true,
      maxlength: [2000, 'Additional requirements cannot exceed 2000 characters'],
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: SAMPLE_STATUSES,
        message: `Status must be one of: ${SAMPLE_STATUSES.join(', ')}`
      },
      default: 'pending'
    },
    trackingInfo: {
      type: String,
      trim: true,
      maxlength: [200, 'Tracking info cannot exceed 200 characters'],
      default: ''
    },
    adminNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Admin notes cannot exceed 2000 characters'],
      default: ''
    },
    statusHistory: {
      type: [sampleStatusHistorySchema],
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

sampleRequestSchema.index({ status: 1, createdAt: -1 });
sampleRequestSchema.index({ email: 1, createdAt: -1 });

const SampleRequest = mongoose.model('SampleRequest', sampleRequestSchema);

export default SampleRequest;

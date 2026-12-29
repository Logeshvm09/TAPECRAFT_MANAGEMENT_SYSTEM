import mongoose from 'mongoose';
import { SAFE_MEDIA_IMAGE_REGEX, SAFE_PDF_URL_REGEX } from '../utils/validators.js';

const specificationItemSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, 'Specification label is required'],
      trim: true,
      maxlength: [80, 'Specification label cannot exceed 80 characters']
    },
    value: {
      type: String,
      required: [true, 'Specification value is required'],
      trim: true,
      maxlength: [160, 'Specification value cannot exceed 160 characters']
    },
    unit: {
      type: String,
      trim: true,
      maxlength: [30, 'Specification unit cannot exceed 30 characters'],
      default: ''
    }
  },
  { _id: false }
);

const productImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required'],
      trim: true,
      maxlength: [500, 'Image URL cannot exceed 500 characters'],
      match: [SAFE_MEDIA_IMAGE_REGEX, 'Image URL must be an uploaded product image or an http(s) URL']
    },
    alt: {
      type: String,
      trim: true,
      maxlength: [150, 'Image alt text cannot exceed 150 characters'],
      default: ''
    }
  },
  { _id: false }
);

const productDatasheetSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      trim: true,
      maxlength: [500, 'Datasheet URL cannot exceed 500 characters'],
      default: '',
      validate: {
        validator: (val) => !val || SAFE_PDF_URL_REGEX.test(val),
        message: 'Datasheet URL must be an uploaded PDF or an http(s) URL'
      }
    },
    filename: {
      type: String,
      trim: true,
      maxlength: [160, 'Datasheet filename cannot exceed 160 characters'],
      default: ''
    },
    title: {
      type: String,
      trim: true,
      maxlength: [160, 'Datasheet title cannot exceed 160 characters'],
      default: ''
    },
    uploadedAt: {
      type: Date,
      default: null
    }
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [120, 'Product name cannot exceed 120 characters']
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, and hyphens only']
    },
    sku: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [40, 'SKU cannot exceed 40 characters'],
      unique: true,
      sparse: true
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductCategory',
      required: [true, 'Product category is required']
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: [300, 'Short description cannot exceed 300 characters'],
      default: ''
    },
    description: {
      type: String,
      trim: true,
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
      default: ''
    },
    specifications: {
      type: [specificationItemSchema],
      default: []
    },
    customAttributes: {
      type: Map,
      of: String,
      default: {}
    },
    applications: {
      type: [String],
      default: []
    },
    availableSizes: {
      type: [String],
      default: []
    },
    availableColours: {
      type: [String],
      default: []
    },
    moq: {
      type: String,
      trim: true,
      maxlength: [100, 'MOQ cannot exceed 100 characters'],
      default: ''
    },
    datasheet: {
      type: productDatasheetSchema,
      default: () => ({ url: '', filename: '', title: '', uploadedAt: null })
    },
    images: {
      type: [productImageSchema],
      default: []
    },
    viewerConfig: {
      colorHex: {
        type: String,
        trim: true,
        match: [/^#[0-9A-Fa-f]{6}$/, 'colorHex must be a valid 6-digit hex color'],
        default: '#0284c7'
      },
      coreColorHex: {
        type: String,
        trim: true,
        match: [/^#[0-9A-Fa-f]{6}$/, 'coreColorHex must be a valid 6-digit hex color'],
        default: '#a17c58'
      },
      opacity: {
        type: Number,
        min: [0.1, 'Opacity must be at least 0.1'],
        max: [1, 'Opacity cannot exceed 1'],
        default: 0.95
      }
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    isActive: {
      type: Boolean,
      default: true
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

productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ isFeatured: 1, isActive: 1 });
productSchema.index({ name: 'text', shortDescription: 'text', description: 'text' });

const Product = mongoose.model('Product', productSchema);

export default Product;

import mongoose from 'mongoose';
import { SAFE_MEDIA_IMAGE_REGEX } from '../utils/validators.js';

const categoryImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      trim: true,
      maxlength: [500, 'Category image URL cannot exceed 500 characters'],
      default: '',
      validate: {
        validator: (val) => !val || SAFE_MEDIA_IMAGE_REGEX.test(val),
        message: 'Category image URL must be an uploaded image or http(s) URL'
      }
    },
    alt: {
      type: String,
      trim: true,
      maxlength: [150, 'Category image alt text cannot exceed 150 characters'],
      default: ''
    }
  },
  { _id: false }
);

const productCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      unique: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [80, 'Category name cannot exceed 80 characters']
    },
    slug: {
      type: String,
      required: [true, 'Category slug is required'],
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must contain lowercase letters, numbers, and hyphens only']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: ''
    },
    image: {
      type: categoryImageSchema,
      default: () => ({ url: '', alt: '' })
    },
    displayOrder: {
      type: Number,
      default: 0,
      min: [0, 'Display order cannot be negative']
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

productCategorySchema.index({ isActive: 1, displayOrder: 1 });

const ProductCategory = mongoose.model('ProductCategory', productCategorySchema);

export default ProductCategory;

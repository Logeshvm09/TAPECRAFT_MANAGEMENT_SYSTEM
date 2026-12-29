import mongoose from 'mongoose';
import { SAFE_MEDIA_IMAGE_REGEX } from '../utils/validators.js';

export const CONTENT_CATEGORIES = [
  'general',
  'banner',
  'about',
  'manufacturing',
  'quality',
  'industry',
  'customization',
  'blog',
  'faq',
  'testimonial',
  'gallery',
  'career',
  'policy',
  'contact'
];

const contentItemSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: [true, 'Content item label is required'],
      trim: true,
      maxlength: [160, 'Label cannot exceed 160 characters']
    },
    value: {
      type: String,
      trim: true,
      maxlength: [300, 'Value cannot exceed 300 characters'],
      default: ''
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Item description cannot exceed 2000 characters'],
      default: ''
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Image URL cannot exceed 500 characters'],
      default: '',
      validate: {
        validator: (val) => !val || SAFE_MEDIA_IMAGE_REGEX.test(val),
        message: 'Item imageUrl must be a verified local asset, uploaded image, or http(s) URL'
      }
    },
    link: {
      type: String,
      trim: true,
      maxlength: [300, 'Link cannot exceed 300 characters'],
      default: ''
    }
  },
  { _id: false }
);

const siteContentSchema = new mongoose.Schema(
  {
    sectionKey: {
      type: String,
      required: [true, 'sectionKey is required'],
      trim: true,
      lowercase: true,
      unique: true,
      match: [/^[a-z0-9]+(?:_[a-z0-9]+)*$/, 'sectionKey must use lowercase letters, numbers, and underscores only']
    },
    title: {
      type: String,
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
      default: ''
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: [300, 'Subtitle cannot exceed 300 characters'],
      default: ''
    },
    body: {
      type: String,
      trim: true,
      maxlength: [8000, 'Body cannot exceed 8000 characters'],
      default: ''
    },
    items: {
      type: [contentItemSchema],
      default: []
    },
    metadata: {
      type: Map,
      of: String,
      default: {}
    },
    category: {
      type: String,
      enum: CONTENT_CATEGORIES,
      default: 'general'
    },
    tags: {
      type: [String],
      default: []
    },
    displayOrder: {
      type: Number,
      default: 0,
      min: [0, 'Display order cannot be negative']
    },
    publishedAt: {
      type: Date,
      default: null
    },
    isPublished: {
      type: Boolean,
      default: true
    },
    isTestRecord: {
      type: Boolean,
      default: false
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AdminUser',
      default: null
    }
  },
  {
    timestamps: true
  }
);

const SiteContent = mongoose.model('SiteContent', siteContentSchema);

export default SiteContent;

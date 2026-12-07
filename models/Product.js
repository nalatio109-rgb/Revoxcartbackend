import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    code: {
      type: String,
      required: [true, 'Vui lòng cung cấp mã sản phẩm'],
      trim: true
    },
    name: {
      type: String,
      required: [true, 'Vui lòng cung cấp tên sản phẩm'],
      trim: true
    },
    price: {
      type: Number,
      default: 0,
      min: 0
    },
    category: {
      type: String,
      enum: ['plastic', 'leather', 'felt', 'tools'],
      default: 'leather',
      index: true
    },
    categoryName: {
      type: String,
      default: 'Phục hồi da nội thất'
    },
    surfaceType: {
      type: String,
      default: 'Nội thất ô tô'
    },
    summary: {
      type: String,
      default: ''
    },
    description: {
      type: String,
      default: ''
    },
    features: {
      type: [String],
      default: []
    },
    application: {
      type: String,
      default: ''
    },
    specifications: {
      capacity: { type: String, default: '' },
      base: { type: String, default: '' },
      coverage: { type: String, default: '' },
      cureTime: { type: String, default: '' }
    },
    imageUrl: {
      type: String,
      default: ''
    },
    images: {
      type: [String],
      default: []
    },
    isFeatured: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);

import mongoose from 'mongoose';

const quoteSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      default: ''
    },
    workshopName: {
      type: String,
      default: 'Cá nhân / Chưa có tên xưởng'
    },
    city: {
      type: String,
      default: 'Toàn quốc'
    },
    productCategory: {
      type: String,
      default: 'Gói Detailing Studio Pro'
    },
    estimatedQuantity: {
      type: String,
      default: '1 - 3 Bộ / Tháng'
    },
    notes: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['pending', 'quoted', 'dealing', 'closed', 'cancelled'],
      default: 'pending'
    },
    quotedAmount: {
      type: String,
      default: ''
    },
    adminNotes: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

export const Quote = mongoose.models.Quote || mongoose.model('Quote', quoteSchema);

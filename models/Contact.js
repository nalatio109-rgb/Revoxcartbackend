import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      default: ''
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    subject: {
      type: String,
      default: 'Liên hệ từ website'
    },
    message: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      default: 'new'
    }
  },
  {
    timestamps: true
  }
);

export const Contact = mongoose.models.Contact || mongoose.model('Contact', contactSchema);

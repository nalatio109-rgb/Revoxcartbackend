import mongoose from 'mongoose';

const consultationSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Vui lòng cung cấp họ tên'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Vui lòng cung cấp số điện thoại'],
      trim: true
    },
    email: {
      type: String,
      trim: true,
      default: ''
    },
    carModel: {
      type: String,
      default: 'Chưa rõ dòng xe'
    },
    interiorCurrent: {
      type: String,
      default: ''
    },
    serviceNeed: {
      type: String,
      default: 'Tư vấn đổi màu / phục hồi nội thất'
    },
    notes: {
      type: String,
      default: ''
    },
    source: {
      type: String,
      default: 'Website REVOX Pop-up'
    },
    status: {
      type: String,
      enum: ['pending', 'contacted', 'in_progress', 'completed', 'cancelled'],
      default: 'pending'
    },
    adminNotes: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true // Tự động tạo createdAt và updatedAt
  }
);

export const Consultation = mongoose.models.Consultation || mongoose.model('Consultation', consultationSchema);

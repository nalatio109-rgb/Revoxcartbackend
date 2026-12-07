import mongoose from 'mongoose';

const reviewMediaSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['image', 'video'], default: 'image' },
    url: { type: String, required: true }
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    author: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, default: 'Khách hàng REVOX', trim: true, maxlength: 140 },
    carTagged: { type: String, default: 'Khách hàng trải nghiệm', trim: true, maxlength: 80 },
    rating: { type: Number, required: true, min: 1, max: 5, default: 5 },
    quote: { type: String, required: true, trim: true, maxlength: 1000 },
    media: { type: [reviewMediaSchema], default: [] }
  },
  { timestamps: true }
);

export const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema);

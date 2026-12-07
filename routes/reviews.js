import { Router } from 'express';
import mongoose from 'mongoose';
import { jsonDb } from '../db/jsonDb.js';
import { Review } from '../models/Review.js';

const router = Router();
const COLLECTION = 'reviews';
const isMongo = () => mongoose.connection?.readyState === 1;

const sanitizeMediaList = (rawMedia) => {
  if (!Array.isArray(rawMedia)) return [];
  return rawMedia
    .slice(0, 6)
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const url = String(item.url || '').trim();
      if (!url) return null;
      const type = item.type === 'video' || url.startsWith('data:video/') ? 'video' : 'image';
      return { type, url };
    })
    .filter(Boolean);
};

// GET /api/reviews - Công khai lấy tất cả đánh giá
router.get('/', async (req, res) => {
  try {
    if (isMongo()) {
      const list = await Review.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, count: list.length, data: list });
    }
    const list = await jsonDb.getAll(COLLECTION);
    const sorted = [...list].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    return res.json({ success: true, count: sorted.length, data: sorted });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/reviews - Công khai gửi đánh giá mới (hỗ trợ nhiều ảnh & video)
router.post('/', async (req, res) => {
  try {
    const author = String(req.body?.author || '').trim();
    const quote = String(req.body?.quote || '').trim();
    const role = String(req.body?.role || '').trim() || 'Khách hàng REVOX';
    const carTagged = String(req.body?.carTagged || '').trim() || 'Trải nghiệm REVOX';
    const rawRating = Number(req.body?.rating);
    const rating = Number.isFinite(rawRating)
      ? Math.min(5, Math.max(1, Math.round(rawRating)))
      : 5;
    const media = sanitizeMediaList(req.body?.media);

    if (!author || author.length < 2) {
      return res.status(400).json({ success: false, error: 'Vui lòng nhập họ tên của bạn.' });
    }
    if (!quote || quote.length < 5) {
      return res.status(400).json({ success: false, error: 'Vui lòng nhập nội dung đánh giá (tối thiểu 5 ký tự).' });
    }

    const payload = {
      id: `REV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      author: author.slice(0, 100),
      role: role.slice(0, 140),
      carTagged: carTagged.slice(0, 80),
      rating,
      quote: quote.slice(0, 1000),
      media,
      createdAt: new Date().toISOString()
    };

    if (isMongo()) {
      const created = await Review.create(payload);
      return res.status(201).json({
        success: true,
        message: 'Cảm ơn bạn đã gửi đánh giá cho REVOX!',
        data: created.toObject()
      });
    }

    const created = await jsonDb.create(COLLECTION, payload);
    return res.status(201).json({
      success: true,
      message: 'Cảm ơn bạn đã gửi đánh giá cho REVOX!',
      data: created
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/reviews/:id - Quản trị viên xóa đánh giá (không hỗ trợ chỉnh sửa)
router.delete('/:id', async (req, res) => {
  try {
    const idParam = decodeURIComponent(req.params.id || '').trim();
    if (!idParam) {
      return res.status(400).json({ success: false, error: 'Thiếu mã đánh giá cần xóa.' });
    }

    if (isMongo()) {
      const query = mongoose.Types.ObjectId.isValid(idParam)
        ? { $or: [{ id: idParam }, { _id: idParam }] }
        : { id: idParam };
      const deleted = await Review.findOneAndDelete(query).lean();
      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Không tìm thấy đánh giá.' });
      }
      return res.json({ success: true, message: 'Đã xóa đánh giá.', data: deleted });
    }

    const removed = await jsonDb.delete(COLLECTION, idParam);
    if (!removed) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy đánh giá.' });
    }
    return res.json({ success: true, message: 'Đã xóa đánh giá.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

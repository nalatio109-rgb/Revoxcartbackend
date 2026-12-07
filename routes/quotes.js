import { Router } from 'express';
import mongoose from 'mongoose';
import { jsonDb } from '../db/jsonDb.js';
import { Quote } from '../models/Quote.js';

const router = Router();
const COLLECTION = 'quotes';
const isMongo = () => mongoose.connection?.readyState === 1;

// GET all quotes
router.get('/', async (req, res) => {
  try {
    const { status, limit } = req.query;

    if (isMongo()) {
      const filter = status ? { status } : {};
      const query = Quote.find(filter).sort({ createdAt: -1 });
      if (limit) query.limit(parseInt(limit, 10));
      const list = await query.exec();
      return res.json({ success: true, count: list.length, data: list });
    }

    let list = await jsonDb.getAll(COLLECTION);
    if (status) {
      list = list.filter(item => item.status === status);
    }
    if (limit) {
      list = list.slice(0, parseInt(limit, 10));
    }
    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET single quote by ID
router.get('/:id', async (req, res) => {
  try {
    if (isMongo()) {
      const item = await Quote.findById(req.params.id);
      if (!item) return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu báo giá' });
      return res.json({ success: true, data: item });
    }

    const item = await jsonDb.getById(COLLECTION, req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu báo giá' });
    }
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST new quote request
router.post('/', async (req, res) => {
  try {
    const { fullName, phone, email, workshopName, city, productCategory, estimatedQuantity, notes } = req.body;

    const contactPhone = phone?.trim();
    if (!contactPhone) {
      return res.status(400).json({ success: false, error: 'Vui lòng cung cấp số điện thoại để gửi báo giá!' });
    }

    const payload = {
      fullName: fullName || 'Khách hàng xưởng',
      phone: contactPhone,
      email: email || '',
      workshopName: workshopName || 'Cá nhân / Chưa có tên xưởng',
      city: city || 'Toàn quốc',
      productCategory: productCategory || 'Gói Detailing Studio Pro',
      estimatedQuantity: estimatedQuantity || '1 - 3 Bộ / Tháng',
      notes: notes || '',
      status: 'pending'
    };

    let newRecord;
    if (isMongo()) {
      newRecord = await Quote.create(payload);
    } else {
      newRecord = await jsonDb.create(COLLECTION, payload);
    }

    console.log(`[REVOX Backend] Tiếp nhận báo giá mới từ: ${fullName} (${workshopName}) [${isMongo() ? 'MongoDB' : 'JSON DB'}]`);

    res.status(201).json({
      success: true,
      message: 'Hệ thống REVOX đã ghi nhận yêu cầu báo giá của bạn. Bảng báo giá chi tiết sẽ được gửi qua Zalo/Email trong 15 phút!',
      data: newRecord
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH update quote status
router.patch('/:id', async (req, res) => {
  try {
    const { status, quotedAmount, adminNotes } = req.body;

    if (isMongo()) {
      const updated = await Quote.findByIdAndUpdate(
        req.params.id,
        {
          ...(status && { status }),
          ...(quotedAmount && { quotedAmount }),
          ...(adminNotes && { adminNotes })
        },
        { new: true }
      );
      if (!updated) return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu báo giá để cập nhật' });
      return res.json({ success: true, message: 'Cập nhật trạng thái báo giá thành công', data: updated });
    }

    const updated = await jsonDb.update(COLLECTION, req.params.id, {
      ...(status && { status }),
      ...(quotedAmount && { quotedAmount }),
      ...(adminNotes && { adminNotes })
    });

    if (!updated) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu báo giá để cập nhật' });
    }

    res.json({ success: true, message: 'Cập nhật trạng thái báo giá thành công', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE a quote
router.delete('/:id', async (req, res) => {
  try {
    if (isMongo()) {
      const deleted = await Quote.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu báo giá để xóa' });
      return res.json({ success: true, message: 'Đã xóa yêu cầu báo giá' });
    }

    const deleted = await jsonDb.delete(COLLECTION, req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu báo giá để xóa' });
    }
    res.json({ success: true, message: 'Đã xóa yêu cầu báo giá' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

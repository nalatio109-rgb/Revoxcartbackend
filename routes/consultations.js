import { Router } from 'express';
import mongoose from 'mongoose';
import { jsonDb } from '../db/jsonDb.js';
import { Consultation } from '../models/Consultation.js';

const router = Router();
const COLLECTION = 'consultations';
const isMongo = () => mongoose.connection?.readyState === 1;

// GET all consultations with optional status filtering
router.get('/', async (req, res) => {
  try {
    const { status, limit } = req.query;

    if (isMongo()) {
      const filter = status ? { status } : {};
      const query = Consultation.find(filter).sort({ createdAt: -1 });
      if (limit) query.limit(parseInt(limit, 10));
      const list = await query.exec();
      return res.json({ success: true, count: list.length, data: list });
    }

    // Fallback JSON DB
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

// GET single consultation by ID
router.get('/:id', async (req, res) => {
  try {
    if (isMongo()) {
      const item = await Consultation.findById(req.params.id);
      if (!item) return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu tư vấn' });
      return res.json({ success: true, data: item });
    }

    const item = await jsonDb.getById(COLLECTION, req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu tư vấn' });
    }
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST new consultation request (from Hero, popup, etc.)
router.post('/', async (req, res) => {
  try {
    const { fullName, name, phone, email, carModel, interiorCurrent, serviceNeed, notes, source } = req.body;

    const contactName = fullName || name || 'Khách hàng';
    const contactPhone = phone?.trim();

    if (!contactPhone) {
      return res.status(400).json({ success: false, error: 'Vui lòng cung cấp số điện thoại liên hệ!' });
    }

    const payload = {
      fullName: contactName,
      phone: contactPhone,
      email: email || '',
      carModel: carModel || 'Chưa xác định',
      interiorCurrent: interiorCurrent || '',
      serviceNeed: serviceNeed || 'Tư vấn đổi màu / phục hồi nội thất',
      notes: notes || '',
      source: source || 'Website REVOX Pop-up',
      status: 'pending'
    };

    let newRecord;
    if (isMongo()) {
      newRecord = await Consultation.create(payload);
    } else {
      newRecord = await jsonDb.create(COLLECTION, payload);
    }

    console.log(`[REVOX Backend] Tiếp nhận yêu cầu tư vấn mới: ${contactName} - ${contactPhone} [${isMongo() ? 'MongoDB' : 'JSON DB'}]`);

    res.status(201).json({
      success: true,
      message: 'Yêu cầu tư vấn của bạn đã được tiếp nhận thành công. Chuyên viên REVOX sẽ liên hệ lại trong vòng 15 phút!',
      data: newRecord
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH update status or notes of a consultation
router.patch('/:id', async (req, res) => {
  try {
    const { status, adminNotes } = req.body;

    if (isMongo()) {
      const updated = await Consultation.findByIdAndUpdate(
        req.params.id,
        {
          ...(status && { status }),
          ...(adminNotes && { adminNotes })
        },
        { new: true }
      );
      if (!updated) return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu tư vấn để cập nhật' });
      return res.json({ success: true, message: 'Cập nhật trạng thái thành công', data: updated });
    }

    const updated = await jsonDb.update(COLLECTION, req.params.id, {
      ...(status && { status }),
      ...(adminNotes && { adminNotes })
    });

    if (!updated) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu tư vấn để cập nhật' });
    }

    res.json({ success: true, message: 'Cập nhật trạng thái thành công', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE a consultation
router.delete('/:id', async (req, res) => {
  try {
    if (isMongo()) {
      const deleted = await Consultation.findByIdAndDelete(req.params.id);
      if (!deleted) return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu tư vấn để xóa' });
      return res.json({ success: true, message: 'Đã xóa yêu cầu tư vấn' });
    }

    const deleted = await jsonDb.delete(COLLECTION, req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu tư vấn để xóa' });
    }
    res.json({ success: true, message: 'Đã xóa yêu cầu tư vấn' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

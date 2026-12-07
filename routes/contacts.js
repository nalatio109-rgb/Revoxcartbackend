import { Router } from 'express';
import { jsonDb } from '../db/jsonDb.js';

const router = Router();
const COLLECTION = 'contacts';

// GET all contact messages
router.get('/', async (req, res) => {
  try {
    const list = await jsonDb.getAll(COLLECTION);
    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST new contact message
router.post('/', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;

    if (!name || (!phone && !email)) {
      return res.status(400).json({ success: false, error: 'Vui lòng cung cấp họ tên và số điện thoại hoặc email!' });
    }

    const newRecord = await jsonDb.create(COLLECTION, {
      name,
      email: email || '',
      phone: phone || '',
      subject: subject || 'Liên hệ từ website',
      message: message || '',
      status: 'new'
    });

    console.log(`[REVOX Backend] Nhận tin nhắn liên hệ mới từ: ${name} (${phone || email})`);

    res.status(201).json({
      success: true,
      message: 'Cảm ơn bạn đã gửi tin nhắn. REVOX sẽ phản hồi sớm nhất có thể!',
      data: newRecord
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

import { Router } from 'express';
import { jsonDb } from '../db/jsonDb.js';

const router = Router();
const COLLECTION = 'newsletter';

// GET all newsletter subscriptions
router.get('/', async (req, res) => {
  try {
    const list = await jsonDb.getAll(COLLECTION);
    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST new subscription
router.post('/', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, error: 'Địa chỉ email không hợp lệ!' });
    }

    const list = await jsonDb.getAll(COLLECTION);
    const exists = list.some(item => item.email?.toLowerCase() === email.toLowerCase());

    if (exists) {
      return res.json({ success: true, message: 'Email này đã được đăng ký nhận bản tin REVOX trước đó.' });
    }

    const newRecord = await jsonDb.create(COLLECTION, {
      email: email.trim().toLowerCase(),
      subscribedAt: new Date().toISOString()
    });

    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công! REVOX đã gửi tài liệu kỹ thuật vào hòm thư của bạn.',
      data: newRecord
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

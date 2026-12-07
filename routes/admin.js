import { Router } from 'express';
import mongoose from 'mongoose';
import { jsonDb } from '../db/jsonDb.js';
import { Consultation } from '../models/Consultation.js';
import { Quote } from '../models/Quote.js';
import { Contact } from '../models/Contact.js';
import { Newsletter } from '../models/Newsletter.js';

const router = Router();
const isMongo = () => mongoose.connection?.readyState === 1;

// GET /api/admin/stats - Tổng quan số liệu leads, báo giá, tin nhắn
router.get('/stats', async (req, res) => {
  try {
    if (isMongo()) {
      const [totalConsultations, pendingConsultations, totalQuotes, pendingQuotes, totalContacts, totalNewsletterSubs, recentConsultations, recentQuotes] = await Promise.all([
        Consultation.countDocuments(),
        Consultation.countDocuments({ status: 'pending' }),
        Quote.countDocuments(),
        Quote.countDocuments({ status: 'pending' }),
        Contact.countDocuments(),
        Newsletter.countDocuments(),
        Consultation.find().sort({ createdAt: -1 }).limit(5),
        Quote.find().sort({ createdAt: -1 }).limit(5)
      ]);

      const recentActivity = [
        ...recentConsultations.map(c => ({
          type: 'consultation',
          title: `Tư vấn: ${c.fullName || c.phone}`,
          time: c.createdAt,
          status: c.status,
          data: c
        })),
        ...recentQuotes.map(q => ({
          type: 'quote',
          title: `Báo giá: ${q.fullName || q.workshopName || q.phone}`,
          time: q.createdAt,
          status: q.status,
          data: q
        }))
      ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);

      return res.json({
        success: true,
        database: 'MongoDB',
        data: {
          totalConsultations,
          pendingConsultations,
          totalQuotes,
          pendingQuotes,
          totalContacts,
          totalNewsletterSubs,
          recentActivity
        }
      });
    }

    const stats = await jsonDb.getStats();
    res.json({ success: true, database: 'JSON DB (Local fallback)', data: stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/admin/export - Xuất toàn bộ dữ liệu lead dạng JSON
router.get('/export', async (req, res) => {
  try {
    let consultations, quotes, contacts, newsletter;

    if (isMongo()) {
      [consultations, quotes, contacts, newsletter] = await Promise.all([
        Consultation.find().sort({ createdAt: -1 }),
        Quote.find().sort({ createdAt: -1 }),
        Contact.find().sort({ createdAt: -1 }),
        Newsletter.find().sort({ createdAt: -1 })
      ]);
    } else {
      [consultations, quotes, contacts, newsletter] = await Promise.all([
        jsonDb.getAll('consultations'),
        jsonDb.getAll('quotes'),
        jsonDb.getAll('contacts'),
        jsonDb.getAll('newsletter')
      ]);
    }

    res.json({
      success: true,
      exportedAt: new Date().toISOString(),
      database: isMongo() ? 'MongoDB' : 'JSON DB',
      data: {
        consultations,
        quotes,
        contacts,
        newsletter
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

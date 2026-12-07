import { Router } from 'express';
import mongoose from 'mongoose';
import { jsonDb } from '../db/jsonDb.js';
import { Article } from '../models/Article.js';

const router = Router();
const COLLECTION = 'articles';
const isMongo = () => mongoose.connection?.readyState === 1;

const CATEGORY_NAME_MAP = {
  'phuc-hoi-da': 'Phục hồi da nội thất',
  'son-nhua': 'Sơn nhựa nội thất',
  'doi-mau': 'Đổi màu khoang lái',
  garage: 'Cẩm nang Garage',
  'dao-tao': 'Đào tạo nghề 3 tháng',
  'vat-tu': 'Vật tư & Thiết bị'
};

const slugify = (text = '') =>
  String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const formatVietnameseDate = (date = new Date()) => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day} Tháng ${month}, ${year}`;
};

const buildFindQuery = (idParam) => {
  if (mongoose.Types.ObjectId.isValid(idParam)) {
    return { $or: [{ id: idParam }, { slug: idParam }, { _id: idParam }] };
  }
  return { $or: [{ id: idParam }, { slug: idParam }] };
};

const sanitizePayload = (body = {}, existing = null) => {
  const title = String(body.title ?? existing?.title ?? '').trim();
  const category = CATEGORY_NAME_MAP[body.category] ? body.category : (existing?.category || 'phuc-hoi-da');
  const categoryName = String(body.categoryName || CATEGORY_NAME_MAP[category] || 'Phục hồi da nội thất').trim();

  const baseSlug = slugify(body.slug || title) || `bai-viet-${Date.now()}`;
  const id = existing?.id || String(body.id || '').trim() || baseSlug;
  const slug = String(body.slug || existing?.slug || id).trim();

  const rawAuthor = body.author || existing?.author || {};
  const author = {
    name: String(rawAuthor.name || 'Đội Kỹ Thuật REVOX').trim(),
    role: String(rawAuthor.role || 'Chuyên Gia Phục Hồi Nội Thất Ô Tô').trim(),
    avatar: String(rawAuthor.avatar || '/images/about/about-02.jpg').trim()
  };

  const rawToc = Array.isArray(body.toc) ? body.toc : (Array.isArray(existing?.toc) ? existing.toc : []);
  const toc = rawToc
    .map((item) => ({
      id: String(item?.id || '').trim(),
      title: String(item?.title || '').trim()
    }))
    .filter((item) => item.id && item.title);

  return {
    id,
    slug,
    title,
    category,
    categoryName,
    isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : Boolean(existing?.isFeatured),
    publishedAt: String(body.publishedAt ?? existing?.publishedAt ?? formatVietnameseDate()).trim() || formatVietnameseDate(),
    readTime: String(body.readTime ?? existing?.readTime ?? '5 phút đọc').trim() || '5 phút đọc',
    views: String(body.views ?? existing?.views ?? 'Mới đăng').trim() || 'Mới đăng',
    image: String(body.image ?? existing?.image ?? '/images/blog/blog-04.jpg').trim() || '/images/blog/blog-04.jpg',
    summary: String(body.summary ?? existing?.summary ?? '').trim(),
    author,
    toc,
    contentHtml: String(body.contentHtml ?? existing?.contentHtml ?? '').trim()
  };
};

// GET /api/articles
router.get('/', async (req, res) => {
  try {
    if (isMongo()) {
      const items = await Article.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: items });
    }
    const items = await jsonDb.findAll(COLLECTION);
    return res.json({ success: true, data: items });
  } catch (err) {
    console.error('[GET /api/articles] Error:', err);
    return res.status(500).json({ success: false, message: 'Không thể tải danh sách bài viết.' });
  }
});

// GET /api/articles/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (isMongo()) {
      const item = await Article.findOne(buildFindQuery(id)).lean();
      if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
      return res.json({ success: true, data: item });
    }
    const items = await jsonDb.findAll(COLLECTION);
    const item = items.find((a) => a.id === id || a.slug === id);
    if (!item) return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết.' });
    return res.json({ success: true, data: item });
  } catch (err) {
    console.error('[GET /api/articles/:id] Error:', err);
    return res.status(500).json({ success: false, message: 'Lỗi khi tải chi tiết bài viết.' });
  }
});

// POST /api/articles
router.post('/', async (req, res) => {
  try {
    const clean = sanitizePayload(req.body);
    if (!clean.title) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập tiêu đề bài viết.' });
    }

    if (isMongo()) {
      const dup = await Article.findOne({ id: clean.id }).lean();
      if (dup) {
        clean.id = `${clean.id}-${Date.now().toString().slice(-4)}`;
        clean.slug = clean.id;
      }
      const created = await Article.create(clean);
      return res.status(201).json({
        success: true,
        message: 'Đã thêm bài viết mới thành công.',
        data: created.toObject()
      });
    }

    const existingList = await jsonDb.findAll(COLLECTION);
    if (existingList.some((a) => a.id === clean.id)) {
      clean.id = `${clean.id}-${Date.now().toString().slice(-4)}`;
      clean.slug = clean.id;
    }
    const created = await jsonDb.insert(COLLECTION, clean);
    return res.status(201).json({
      success: true,
      message: 'Đã thêm bài viết mới thành công.',
      data: created
    });
  } catch (err) {
    console.error('[POST /api/articles] Error:', err);
    return res.status(500).json({ success: false, message: 'Không thể tạo bài viết mới.' });
  }
});

// PUT /api/articles/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (isMongo()) {
      const existing = await Article.findOne(buildFindQuery(id)).lean();
      if (!existing) {
        const cleanNew = sanitizePayload({ ...req.body, id });
        const created = await Article.create(cleanNew);
        return res.json({ success: true, message: 'Đã lưu bài viết.', data: created.toObject() });
      }
      const clean = sanitizePayload(req.body, existing);
      const updated = await Article.findOneAndUpdate(
        { _id: existing._id },
        { $set: clean },
        { new: true }
      ).lean();
      return res.json({ success: true, message: 'Đã cập nhật bài viết.', data: updated });
    }

    const existingList = await jsonDb.findAll(COLLECTION);
    const existing = existingList.find((a) => a.id === id || a.slug === id);
    const clean = sanitizePayload(req.body, existing || { id });
    if (existing) {
      const updated = await jsonDb.updateById(COLLECTION, existing.id, clean);
      return res.json({ success: true, message: 'Đã cập nhật bài viết.', data: updated || clean });
    }
    const created = await jsonDb.insert(COLLECTION, clean);
    return res.json({ success: true, message: 'Đã lưu bài viết.', data: created });
  } catch (err) {
    console.error('[PUT /api/articles/:id] Error:', err);
    return res.status(500).json({ success: false, message: 'Không thể cập nhật bài viết.' });
  }
});

// DELETE /api/articles/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (isMongo()) {
      const deleted = await Article.findOneAndDelete(buildFindQuery(id)).lean();
      if (!deleted) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết để xóa.' });
      }
      return res.json({ success: true, message: 'Đã xóa bài viết.' });
    }
    await jsonDb.deleteById(COLLECTION, id);
    return res.json({ success: true, message: 'Đã xóa bài viết.' });
  } catch (err) {
    console.error('[DELETE /api/articles/:id] Error:', err);
    return res.status(500).json({ success: false, message: 'Không thể xóa bài viết.' });
  }
});

export default router;

import { Router } from 'express';
import mongoose from 'mongoose';
import { jsonDb } from '../db/jsonDb.js';
import { Product } from '../models/Product.js';

const router = Router();
const COLLECTION = 'products';
const isMongo = () => mongoose.connection?.readyState === 1;

const CATEGORY_NAME_MAP = {
  plastic: 'Sơn nhựa nội thất',
  leather: 'Phục hồi da nội thất',
  felt: 'Phục hồi nỉ',
  tools: 'Dụng cụ thi công'
};

const LEGACY_CATEGORY_MAP = {
  care: 'leather',
  supplies: 'tools'
};

const resolveCategory = (raw) => {
  const mapped = LEGACY_CATEGORY_MAP[raw] || raw;
  return CATEGORY_NAME_MAP[mapped] ? mapped : 'leather';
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

const buildFindQuery = (idParam) => {
  if (mongoose.Types.ObjectId.isValid(idParam)) {
    return { $or: [{ id: idParam }, { _id: idParam }] };
  }
  return { id: idParam };
};

const sanitizePayload = (body = {}, existing = null) => {
  const category = resolveCategory(body.category ?? existing?.category);

  const code = (body.code ?? existing?.code ?? '').trim();
  const name = (body.name ?? existing?.name ?? '').trim();
  const baseSlug = slugify(code || name) || `revox-${Date.now()}`;
  const id = existing?.id || body.id?.trim() || (baseSlug.startsWith('revox-') ? baseSlug : `revox-${baseSlug}`);

  const rawFeatures = body.features ?? existing?.features ?? [];
  const features = Array.isArray(rawFeatures)
    ? rawFeatures.map((f) => String(f).trim()).filter(Boolean)
    : String(rawFeatures)
        .split('\n')
        .map((f) => f.trim())
        .filter(Boolean);

  const specs = body.specifications || existing?.specifications || {};

  let images;
  if (Array.isArray(body.images)) {
    images = [...new Set(body.images.map((u) => String(u || '').trim()).filter(Boolean))];
  } else if (body.imageUrl !== undefined) {
    const single = String(body.imageUrl || '').trim();
    const prevRest = Array.isArray(existing?.images) ? existing.images.slice(1) : [];
    images = single ? [...new Set([single, ...prevRest])] : [];
  } else if (Array.isArray(existing?.images) && existing.images.length > 0) {
    images = existing.images.map((u) => String(u || '').trim()).filter(Boolean);
  } else if (existing?.imageUrl) {
    images = [String(existing.imageUrl).trim()];
  } else {
    images = [];
  }

  const imageUrl = images[0] || (body.imageUrl ?? existing?.imageUrl ?? '').trim();

  const rawPrice = body.price !== undefined ? body.price : existing?.price;
  const parsedPrice = Number(String(rawPrice ?? 0).replace(/[^\d.]/g, ''));
  const price = Number.isFinite(parsedPrice) && parsedPrice > 0 ? Math.round(parsedPrice) : 0;

  return {
    id,
    code,
    name,
    price,
    category,
    categoryName: CATEGORY_NAME_MAP[category] || 'Phục hồi da nội thất',
    surfaceType: (body.surfaceType ?? existing?.surfaceType ?? 'Nội thất ô tô').trim(),
    summary: (body.summary ?? existing?.summary ?? '').trim(),
    description: (body.description ?? existing?.description ?? body.summary ?? '').trim(),
    features,
    application: (body.application ?? existing?.application ?? '').trim(),
    specifications: {
      capacity: (specs.capacity ?? existing?.specifications?.capacity ?? '').trim(),
      base: (specs.base ?? existing?.specifications?.base ?? '').trim(),
      coverage: (specs.coverage ?? existing?.specifications?.coverage ?? '').trim(),
      cureTime: (specs.cureTime ?? existing?.specifications?.cureTime ?? '').trim()
    },
    imageUrl,
    images,
    isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : Boolean(existing?.isFeatured)
  };
};

// GET all products (optional category / search / featured filter)
router.get('/', async (req, res) => {
  try {
    const { category, search, featured } = req.query;

    if (isMongo()) {
      const filter = {};
      if (category && category !== 'all') filter.category = category;
      if (featured === 'true') filter.isFeatured = true;
      if (search) {
        const regex = new RegExp(search.trim(), 'i');
        filter.$or = [
          { code: regex },
          { name: regex },
          { surfaceType: regex },
          { summary: regex }
        ];
      }
      const list = await Product.find(filter).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, count: list.length, data: list });
    }

    let list = await jsonDb.getAll(COLLECTION);
    if (category && category !== 'all') {
      list = list.filter((p) => p.category === category);
    }
    if (featured === 'true') {
      list = list.filter((p) => p.isFeatured);
    }
    if (search) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.code || '').toLowerCase().includes(q) ||
          (p.name || '').toLowerCase().includes(q) ||
          (p.surfaceType || '').toLowerCase().includes(q) ||
          (p.summary || '').toLowerCase().includes(q)
      );
    }
    res.json({ success: true, count: list.length, data: list });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET single product by id or _id
router.get('/:id', async (req, res) => {
  try {
    if (isMongo()) {
      const item = await Product.findOne(buildFindQuery(req.params.id)).lean();
      if (!item) return res.status(404).json({ success: false, error: 'Không tìm thấy sản phẩm' });
      return res.json({ success: true, data: item });
    }

    const item = await jsonDb.getById(COLLECTION, req.params.id);
    if (!item) return res.status(404).json({ success: false, error: 'Không tìm thấy sản phẩm' });
    res.json({ success: true, data: item });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create new product
router.post('/', async (req, res) => {
  try {
    const payload = sanitizePayload(req.body);
    if (!payload.code || !payload.name) {
      return res.status(400).json({ success: false, error: 'Vui lòng cung cấp mã và tên sản phẩm!' });
    }

    if (isMongo()) {
      const exists = await Product.findOne({ id: payload.id }).lean();
      if (exists) {
        payload.id = `${payload.id}-${Date.now().toString().slice(-4)}`;
      }
      const created = await Product.create(payload);
      return res.status(201).json({
        success: true,
        message: 'Đã thêm sản phẩm mới thành công',
        data: created
      });
    }

    const existingList = await jsonDb.getAll(COLLECTION);
    if (existingList.some((p) => p.id === payload.id)) {
      payload.id = `${payload.id}-${Date.now().toString().slice(-4)}`;
    }
    const created = await jsonDb.create(COLLECTION, { ...payload, status: 'active' });
    res.status(201).json({
      success: true,
      message: 'Đã thêm sản phẩm mới thành công',
      data: created
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT / PATCH update product
const handleUpdate = async (req, res) => {
  try {
    if (isMongo()) {
      const existing = await Product.findOne(buildFindQuery(req.params.id)).lean();
      if (!existing) {
        return res.status(404).json({ success: false, error: 'Không tìm thấy sản phẩm để cập nhật' });
      }
      const payload = sanitizePayload(req.body, existing);
      const updated = await Product.findOneAndUpdate(
        { _id: existing._id },
        { $set: payload },
        { new: true, runValidators: true }
      ).lean();
      return res.json({
        success: true,
        message: 'Đã cập nhật sản phẩm thành công',
        data: updated
      });
    }

    const existing = await jsonDb.getById(COLLECTION, req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy sản phẩm để cập nhật' });
    }
    const payload = sanitizePayload(req.body, existing);
    const updated = await jsonDb.update(COLLECTION, req.params.id, payload);
    res.json({
      success: true,
      message: 'Đã cập nhật sản phẩm thành công',
      data: updated
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

router.put('/:id', handleUpdate);
router.patch('/:id', handleUpdate);

// DELETE product
router.delete('/:id', async (req, res) => {
  try {
    if (isMongo()) {
      const deleted = await Product.findOneAndDelete(buildFindQuery(req.params.id));
      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Không tìm thấy sản phẩm để xóa' });
      }
      return res.json({ success: true, message: 'Đã xóa sản phẩm thành công' });
    }

    const deleted = await jsonDb.delete(COLLECTION, req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy sản phẩm để xóa' });
    }
    res.json({ success: true, message: 'Đã xóa sản phẩm thành công' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

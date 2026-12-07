import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Product } from '../models/Product.js';
import { jsonDb } from '../db/jsonDb.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') });

const CATEGORY_NAME_MAP = {
  plastic: 'Sơn nhựa nội thất',
  leather: 'Sơn da & Vật tư phục hồi',
  felt: 'Sơn nỉ nội thất',
  care: 'Làm sạch & Chăm sóc',
  supplies: 'Vật tư & Phụ kiện'
};

async function run() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node scripts/seedProducts.js <path-to-products.json>');
    process.exit(1);
  }

  const raw = await fs.readFile(inputPath, 'utf-8');
  const items = JSON.parse(raw);
  if (!Array.isArray(items) || items.length === 0) {
    console.error('Input JSON does not contain a valid non-empty array of products.');
    process.exit(1);
  }

  const baseTime = Date.now() - items.length * 1000;
  const normalized = items.map((item, idx) => {
    const ts = new Date(baseTime + (items.length - idx) * 1000);
    return {
      id: item.id,
      code: item.code || item.id,
      name: item.name,
      category: CATEGORY_NAME_MAP[item.category] ? item.category : 'leather',
      categoryName: item.categoryName || CATEGORY_NAME_MAP[item.category] || 'Sơn da & Vật tư phục hồi',
      surfaceType: item.surfaceType || 'Nội thất ô tô',
      summary: item.summary || '',
      description: item.description || item.summary || '',
      features: Array.isArray(item.features) ? item.features : [],
      application: item.application || '',
      specifications: {
        capacity: item.specifications?.capacity || '',
        base: item.specifications?.base || '',
        coverage: item.specifications?.coverage || '',
        cureTime: item.specifications?.cureTime || ''
      },
      imageUrl: item.imageUrl || '',
      isFeatured: Boolean(item.isFeatured),
      createdAt: ts,
      updatedAt: ts
    };
  });

  const isMongoConnected = await connectDB();

  if (isMongoConnected) {
    let inserted = 0;
    let existing = 0;
    for (const prod of normalized) {
      const found = await Product.findOne({ id: prod.id }).lean();
      if (!found) {
        await Product.create(prod);
        inserted += 1;
      } else {
        existing += 1;
      }
    }
    const total = await Product.countDocuments();
    console.log(`[Seed MongoDB] Inserted: ${inserted}, Existing: ${existing}, Total in DB: ${total}`);
    await mongoose.disconnect();
  } else {
    const dataFile = path.join(BACKEND_ROOT, 'data', 'products.json');
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    await jsonDb.initCollection('products', []);
    const current = await jsonDb.getAll('products');
    const existingIds = new Set(current.map((p) => p.id));
    const toAdd = normalized
      .filter((p) => !existingIds.has(p.id))
      .map((p) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString()
      }));
    const merged = [...current, ...toAdd];
    await fs.writeFile(dataFile, JSON.stringify(merged, null, 2), 'utf-8');
    console.log(`[Seed JSON DB] Inserted: ${toAdd.length}, Total in JSON DB: ${merged.length}`);
  }
}

run().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});

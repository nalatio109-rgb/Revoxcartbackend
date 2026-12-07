import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Product } from '../models/Product.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') });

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

async function run() {
  const connected = await connectDB();
  if (!connected) {
    console.error('MongoDB not connected.');
    process.exit(1);
  }

  const all = await Product.collection.find({}).toArray();
  let updated = 0;

  for (const doc of all) {
    const nextCat = CATEGORY_NAME_MAP[LEGACY_CATEGORY_MAP[doc.category] || doc.category]
      ? (LEGACY_CATEGORY_MAP[doc.category] || doc.category)
      : 'leather';
    const nextCatName = CATEGORY_NAME_MAP[nextCat];

    if (doc.category !== nextCat || doc.categoryName !== nextCatName) {
      await Product.collection.updateOne(
        { _id: doc._id },
        { $set: { category: nextCat, categoryName: nextCatName, updatedAt: new Date() } }
      );
      updated += 1;
    }
  }

  const counts = await Product.aggregate([
    { $group: { _id: { category: '$category', categoryName: '$categoryName' }, count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  console.log(`[Migrate Categories] Updated: ${updated} / ${all.length}`);
  counts.forEach((c) => console.log(`  - ${c._id.category} (${c._id.categoryName}): ${c.count}`));

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[Migrate Error]', err);
  process.exit(1);
});

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');

// Ensure data directory exists
async function ensureDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (err) {
    console.error('Error creating data directory:', err);
  }
}

function getFilePath(collection) {
  return path.join(DATA_DIR, `${collection}.json`);
}

export const jsonDb = {
  async initCollection(collection, initialData = []) {
    await ensureDir();
    const filePath = getFilePath(collection);
    try {
      await fs.access(filePath);
    } catch {
      await fs.writeFile(filePath, JSON.stringify(initialData, null, 2), 'utf-8');
    }
  },

  async getAll(collection) {
    await ensureDir();
    const filePath = getFilePath(collection);
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(content || '[]');
    } catch (err) {
      if (err.code === 'ENOENT') {
        await this.initCollection(collection, []);
        return [];
      }
      throw err;
    }
  },

  async getById(collection, id) {
    const list = await this.getAll(collection);
    return list.find(item => item.id === id) || null;
  },

  async create(collection, item) {
    const list = await this.getAll(collection);
    const newRecord = {
      id: item.id || `${collection.slice(0, 3).toUpperCase()}-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: item.status || 'pending',
      ...item
    };
    list.unshift(newRecord);
    const filePath = getFilePath(collection);
    await fs.writeFile(filePath, JSON.stringify(list, null, 2), 'utf-8');
    return newRecord;
  },

  async update(collection, id, updates) {
    const list = await this.getAll(collection);
    const index = list.findIndex(item => item.id === id);
    if (index === -1) return null;

    list[index] = {
      ...list[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    const filePath = getFilePath(collection);
    await fs.writeFile(filePath, JSON.stringify(list, null, 2), 'utf-8');
    return list[index];
  },

  async delete(collection, id) {
    const list = await this.getAll(collection);
    const filtered = list.filter(item => item.id !== id);
    if (filtered.length === list.length) return false;

    const filePath = getFilePath(collection);
    await fs.writeFile(filePath, JSON.stringify(filtered, null, 2), 'utf-8');
    return true;
  },

  async getStats() {
    const [consultations, quotes, contacts, newsletter] = await Promise.all([
      this.getAll('consultations'),
      this.getAll('quotes'),
      this.getAll('contacts'),
      this.getAll('newsletter')
    ]);

    return {
      totalConsultations: consultations.length,
      pendingConsultations: consultations.filter(c => c.status === 'pending').length,
      totalQuotes: quotes.length,
      pendingQuotes: quotes.filter(q => q.status === 'pending').length,
      totalContacts: contacts.length,
      totalNewsletterSubs: newsletter.length,
      recentActivity: [
        ...consultations.slice(0, 5).map(c => ({ type: 'consultation', title: `Tư vấn: ${c.fullName || c.name || c.phone}`, time: c.createdAt, status: c.status, data: c })),
        ...quotes.slice(0, 5).map(q => ({ type: 'quote', title: `Báo giá: ${q.fullName || q.workshopName || q.phone}`, time: q.createdAt, status: q.status, data: q }))
      ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8)
    };
  }
};

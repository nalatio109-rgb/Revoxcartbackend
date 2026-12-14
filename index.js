import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB } from './config/db.js';
import consultationsRouter from './routes/consultations.js';
import quotesRouter from './routes/quotes.js';
import contactsRouter from './routes/contacts.js';
import newsletterRouter from './routes/newsletter.js';
import adminRouter from './routes/admin.js';
import authRouter from './routes/auth.js';
import productsRouter from './routes/products.js';
import reviewsRouter from './routes/reviews.js';
import articlesRouter from './routes/articles.js';
import { jsonDb } from './db/jsonDb.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  'https://www.revox.vn',
  'https://revox.vn',
  ...(process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
    : [])
];

// Middleware
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || process.env.CORS_STRICT !== 'true') {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '35mb' }));
app.use(express.urlencoded({ extended: true, limit: '35mb' }));

// Simple request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    system: 'REVOX Automotive Interior Coating Backend',
    version: '1.0.0',
    health: '/api/health'
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'REVOX Automotive Interior Coating Backend',
    version: '1.0.0',
    database: process.env.MONGODB_URI ? 'MongoDB Configured' : 'JSON DB (Local)',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/consultations', consultationsRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/contacts', contactsRouter);
app.use('/api/newsletter', newsletterRouter);
app.use('/api/admin', adminRouter);
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/articles', articlesRouter);

// Initialize server & database
async function startServer() {
  // 1. Thử kết nối MongoDB nếu có cấu hình trong .env
  const isMongoConnected = await connectDB();

  // 2. Khởi tạo dữ liệu JSON DB (hoạt động song song hoặc dự phòng khi chưa có MongoDB)
  if (!isMongoConnected) {
    await jsonDb.initCollection('consultations', [
      {
        id: "CNS-DEMO-01",
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        fullName: "Nguyễn Văn Tuấn",
        phone: "0912345678",
        email: "tuan.nguyen@gmail.com",
        carModel: "Mercedes C300 AMG 2021",
        serviceNeed: "Đổi màu nội thất da Nappa sang đỏ mận Bordeaux",
        notes: "Tư vấn báo giá thi công trong 3 ngày",
        source: "Website Pop-up",
        status: "pending"
      },
      {
        id: "CNS-DEMO-02",
        createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        fullName: "Trần Anh Đức",
        phone: "0988776655",
        email: "duc.tran@auto88.vn",
        carModel: "Porsche Macan 2018",
        serviceNeed: "Phục hồi bề mặt da ghế lái bị nứt rạn và bạc màu",
        notes: "Đã gọi điện tư vấn lần 1, khách hẹn cuối tuần mang xe qua",
        source: "Hero Banner",
        status: "contacted"
      }
    ]);

    await jsonDb.initCollection('quotes', [
      {
        id: "QUO-DEMO-01",
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        fullName: "Lê Hoàng Nam",
        phone: "0909123888",
        email: "nam.le@autocare.vn",
        workshopName: "Nam Auto Detailing",
        city: "Hà Nội",
        productCategory: "Gói Detailing Studio Pro",
        estimatedQuantity: "3 - 5 Bộ / Tháng",
        notes: "Cần tư vấn thiết bị súng phun HVLP và bảng màu Nappa OEM",
        status: "pending"
      }
    ]);

    await jsonDb.initCollection('contacts', []);
    await jsonDb.initCollection('newsletter', []);
    await jsonDb.initCollection('products', []);
    await jsonDb.initCollection('reviews', []);
    await jsonDb.initCollection('articles', []);
  }

  // 3. Khởi động lắng nghe cổng
  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 REVOX Automotive Backend API running at:`);
    console.log(`   ➜ Local:   http://localhost:${PORT}/api/health`);
    console.log(`   ➜ Leads:   http://localhost:${PORT}/api/consultations`);
    console.log(`   ➜ Quotes:  http://localhost:${PORT}/api/quotes`);
    console.log(`   ➜ Admin:   http://localhost:${PORT}/api/admin/stats`);
    console.log(`   ➜ Database: ${isMongoConnected ? 'MongoDB (Cloud/Local)' : 'JSON DB (Data Folder)'}`);
    console.log(`====================================================`);
  });
}

startServer().catch(err => {
  console.error('Lỗi khởi động server:', err);
});

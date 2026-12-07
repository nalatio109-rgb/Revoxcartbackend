import { Router } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { jsonDb } from '../db/jsonDb.js';

const router = Router();
const isMongo = () => mongoose.connection?.readyState === 1;

// Helper hash password
function hashPassword(pwd) {
  return crypto.createHash('sha256').update(pwd + '_revox_salt_2026').digest('hex');
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { email, password, fullName, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Vui lòng nhập email và mật khẩu!' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const hashedPassword = hashPassword(password);

    if (isMongo()) {
      const existing = await User.findOne({ email: cleanEmail });
      if (existing) {
        return res.status(400).json({ success: false, error: 'Email này đã được đăng ký tài khoản!' });
      }

      const newUser = await User.create({
        email: cleanEmail,
        password: hashedPassword,
        fullName: fullName || 'Quản trị viên',
        role: role || 'admin'
      });

      return res.status(201).json({
        success: true,
        message: 'Đăng ký tài khoản thành công!',
        user: { id: newUser._id, email: newUser.email, fullName: newUser.fullName, role: newUser.role }
      });
    }

    // JSON DB fallback
    const users = await jsonDb.getAll('users');
    if (users.some(u => u.email === cleanEmail)) {
      return res.status(400).json({ success: false, error: 'Email này đã được đăng ký tài khoản!' });
    }

    const newUser = await jsonDb.create('users', {
      email: cleanEmail,
      password: hashedPassword,
      fullName: fullName || 'Quản trị viên',
      role: role || 'admin'
    });

    res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công!',
      user: { id: newUser.id, email: newUser.email, fullName: newUser.fullName, role: newUser.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Vui lòng nhập đầy đủ email và mật khẩu!' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const hashedPassword = hashPassword(password);

    // Mặc định tài khoản Root Admin
    if (cleanEmail === 'admin@revox.vn' && password === 'revox123') {
      const token = crypto.randomBytes(24).toString('hex');
      return res.json({
        success: true,
        message: 'Đăng nhập Quản trị viên thành công!',
        token,
        user: {
          email: 'admin@revox.vn',
          fullName: 'Root Admin REVOX',
          role: 'admin'
        }
      });
    }

    if (isMongo()) {
      const user = await User.findOne({ email: cleanEmail, password: hashedPassword });
      if (!user) {
        return res.status(401).json({ success: false, error: 'Email hoặc mật khẩu không chính xác!' });
      }

      const token = crypto.randomBytes(24).toString('hex');
      return res.json({
        success: true,
        message: 'Đăng nhập thành công!',
        token,
        user: { id: user._id, email: user.email, fullName: user.fullName, role: user.role }
      });
    }

    // Fallback JSON DB
    const users = await jsonDb.getAll('users');
    const user = users.find(u => u.email === cleanEmail && u.password === hashedPassword);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Email hoặc mật khẩu không chính xác!' });
    }

    const token = crypto.randomBytes(24).toString('hex');
    res.json({
      success: true,
      message: 'Đăng nhập thành công!',
      token,
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

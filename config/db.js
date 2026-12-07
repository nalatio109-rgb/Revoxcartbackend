import mongoose from 'mongoose';

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.log('ℹ️  [MongoDB] Không tìm thấy biến MONGODB_URI trong file .env -> Server đang dùng tạm bộ nhớ file JSON (data/*.json).');
    return false;
  }

  try {
    const conn = await mongoose.connect(uri, {
      // Các tuỳ chọn tối ưu mặc định trong mongoose v8+
    });
    console.log(`✅ [MongoDB] Kết nối thành công tới Database: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (error) {
    console.error('❌ [MongoDB] Lỗi kết nối:', error.message);
    console.log('⚠️  Đang tự động chuyển sang dùng CSDL JSON dự phòng...');
    return false;
  }
};

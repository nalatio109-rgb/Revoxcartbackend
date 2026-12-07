import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    slug: {
      type: String,
      trim: true,
      default: ''
    },
    title: {
      type: String,
      required: [true, 'Vui lòng cung cấp tiêu đề bài viết'],
      trim: true
    },
    category: {
      type: String,
      default: 'phuc-hoi-da',
      index: true
    },
    categoryName: {
      type: String,
      default: 'Phục hồi da nội thất'
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    publishedAt: {
      type: String,
      default: ''
    },
    readTime: {
      type: String,
      default: '5 phút đọc'
    },
    views: {
      type: String,
      default: 'Mới đăng'
    },
    image: {
      type: String,
      default: '/images/blog/blog-04.jpg'
    },
    summary: {
      type: String,
      default: ''
    },
    author: {
      name: { type: String, default: 'Đội Kỹ Thuật REVOX' },
      role: { type: String, default: 'Chuyên Gia Phục Hồi Nội Thất Ô Tô' },
      avatar: { type: String, default: '/images/about/about-02.jpg' }
    },
    toc: {
      type: [
        {
          id: { type: String, default: '' },
          title: { type: String, default: '' }
        }
      ],
      default: []
    },
    contentHtml: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

export const Article = mongoose.models.Article || mongoose.model('Article', articleSchema);

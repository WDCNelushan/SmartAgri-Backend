import mongoose from 'mongoose';

const articleContentSchema = new mongoose.Schema({
  
  title: {
    type: String,
    required: true,
    trim: true,
    unique: true,
    maxlength: 200
  },

  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000 // Slightly longer summary
  },

  body: {
    type: String,
    required: true // Full article content
  },

  source_url: {
    type: String,
    required: true,
    trim: true
  },

  author: {
    type: String,
    required: true,
    trim: true
  },

  department: {
    type: String,
    required: false,
    trim: true
  },

  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],

  publish_date: {
    type: Date,
    default: Date.now
  },

  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },

  view_count: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true // Adds createdAt, updatedAt
});

const ArticleContent = mongoose.model('ArticleContent', articleContentSchema);

module.exports = ArticleContent;
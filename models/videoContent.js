import mongoose from 'mongoose';

const videoContentSchema = new mongoose.Schema({
  
  title: {
    type: String,
    required: true,
    trim: true,
    unique: true,
    maxlength: 150
  },

  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 300
  },

  content_url: {
    type: String,
    required: true,
    trim: true
  },

  thumbnail_image: {
    type: String,
    required: true
  },

  category: {
    type: String,
    enum: [
      'crop cultivation',
      'soil & water management',
      'pest & disease control',
      'modern farming technologies',
      'government schemes',
      'sustainable agriculture',
      'market access'
    ],
    required: true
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
}, {timestamps: true // Adds createdAt, updatedAt
});

const VideoContent = mongoose.model("VideoContent", videoContentSchema);

export default VideoContent;
import mongoose from 'mongoose';

const articleContentSchema = new mongoose.Schema({
  
  title: {
    type: String,
    required: true,
    unique: true,
    maxlength: 5000
  },

  description: {
    type: String,
    required: true,
    maxlength: 5000
  },

  body: {
    type: String,
    required: true,
    maxlength: 10000 // Full article content
  },

  image: {
    type: String, 
    default: null,
    validate: {
      validator: function(value) {
        if (!value) return true; // Allow null/empty values
        // Validate Azure blob URL format
        const azureUrlPattern = /^https:\/\/.*\.blob\.core\.windows\.net\/awareness\/articles\/.*\.(jpg|jpeg|png|gif|webp)$/i;
        return azureUrlPattern.test(value);
      },
      message: 'Image must be a valid Azure blob URL from the awareness container articles folder'
    }
  },

  image_filename: {
    type: String,
    default: null,
    trim: true
  },

  author: {
    type: String,
    required: true,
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

export default ArticleContent;

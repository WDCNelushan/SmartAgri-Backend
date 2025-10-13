import mongoose from 'mongoose';

const videoContentSchema = new mongoose.Schema({
  
  title: {
    type: String,
    required: true,
    trim: true,
    unique: true,
    maxlength: 1000
  },

  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },

  video_url: {
    type: String,
    required: true,
    validate: {
      validator: function(value) {
        // Validate Azure blob URL format for video files
        const azureUrlPattern = /^https:\/\/.*\.blob\.core\.windows\.net\/awareness\/videos\/.*\.(mp4|mov|avi|mkv|webm|flv|wmv)$/i;
        return azureUrlPattern.test(value);
      },
      message: 'Video must be a valid Azure blob URL from the awareness container videos folder'
    }
  },

  video_filename: {
    type: String,
    required: true,
    trim: true
  },

  video_size: {
    type: Number,
    required: true,
    min: 0
  },

  video_duration: {
    type: Number, // Duration in seconds
    required: false,
    min: 0
  },

  thumbnail_image: {
    type: String,
    required: true,
    validate: {
      validator: function(value) {
        // Validate Azure blob URL format
        const azureUrlPattern = /^https:\/\/.*\.blob\.core\.windows\.net\/awareness\/videos\/.*\.(jpg|jpeg|png|gif|webp)$/i;
        return azureUrlPattern.test(value);
      },
      message: 'Thumbnail image must be a valid Azure blob URL from the awareness container videos folder'
    }
  },

  thumbnail_filename: {
    type: String,
    required: true,
    trim: true
  },

  category: {
    type: String,
    enum: [
      'crop cultivation',
      'soil & water management',
      'pest & disease control',
      'modern farming technologies',
      'sustainable agriculture'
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
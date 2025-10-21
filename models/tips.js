import mongoose from "mongoose";

const tipSchema = new mongoose.Schema({

  title: { 
    type: String, 
    required: true 
},

  tip_text: {
    type: String, 
    required: true 
},

  category: {
    type: String, 
    enum: ['store', 'soil', 'crop care', 'fertilizer', 'Machinery','other'], 
    required: true 
},

  image: {
    type: String, 
    required: true,
    validate: {
      validator: function(value) {
        // Validate Azure blob URL format
        const azureUrlPattern = /^https:\/\/.*\.blob\.core\.windows\.net\/awareness\/tips\/.*\.(jpg|jpeg|png|gif|webp)$/i;
        return azureUrlPattern.test(value);
      },
      message: 'Image must be a valid Azure blob URL from the awareness container tips folder'
    }
  },

  image_filename: {
    type: String,
    required: true,
    trim: true
  },

  role: {
    type: String, 
    enum: ['agriofficer', 'admin'],
    default: 'agriofficer'
  },

  liked_users: {
    type: Array,
    default: []
  },

  publish_date: { 
    type: Date, 
    default: Date.now 
  },

  status: { 
    type: String, 
    enum: ['active', 'inactive'], 
    default: 'active' 
  },

  tags: [{ type: String }],

  likes_count: { 
    type: Number, 
    default: 0 
},

}, { timestamps: true });

const Tip = mongoose.model("Tip", tipSchema);

export default Tip;

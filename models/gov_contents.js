import mongoose from "mongoose";

const gov_contentSchema = new mongoose.Schema({

  title :{ 
    type: String, 
    required: true,
    unique: true 
  },

  type :{ 
    type: String,
    enum: ['video', 'article'], 
    required: true 
  },

  description :{ 
    type: String 
  },

  content_url :{
    type: String, 
    required: true 
  },

  thumbnail_image :{
     type: String 
  },

  role :{ 
    type: String, 
    required: true 
  },

  category: { type: String },

  publish_date :{
    type: Date, 
    default: Date.now 
  },

  status: {
    type: String, 
    enum: ['active', 'inactive'], 
    default: 'active' 
  },

  tags: [{ type: String }],

  views_count: {
    type: Number, 
    default: 0 
  },

}, { timestamps: true }); 

const Gov_Content = mongoose.model("Gov_Content", gov_contentSchema);

export default Gov_Content;

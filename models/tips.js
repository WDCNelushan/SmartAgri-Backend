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
    require: true
},

  role: {
    type: String, 
    enum: ['agriofficer', 'admin'],
    default: 'agriofficer'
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

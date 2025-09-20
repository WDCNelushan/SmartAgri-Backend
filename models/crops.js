import mongoose from "mongoose";

const cropSchema = new mongoose.Schema({
  
    cropID :{
        type: String,
        unique: true
    },
    
    farmerId: {
        type: String,
        ref: 'Farmer',
        required: true 
    },
    farmerName: {
        type: String,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    quantity: {
        type: Number,
        required: true
    },
    harvestDate: { 
        type: Date,
        required: true
    },
    expectedPeriod: {
        type : Number,
        default: 7
    },
    isTransportProvided: {
        type: Boolean,
        default: false
    },
    price :{
        type: Number,
        required: true
    },
    ControlPrice: {
        type: Number,
        required: true
    },
    main_image: {
        type: String, // Azure blob URL for main image
        default: null
    },
    additional_images: [
        {
            type: String // Azure blob URLs for additional images
        }
    ],
    description: {
        type: String,
        required: true
    },
    state:  {
        type: String,
        enum: ['NotApprov', 'Approv', 'reject'],
        default: 'NotApprov'
    }

});

// Auto-generate cropID before saving
cropSchema.pre('save', async function(next) {
    if (!this.cropID) {
        try {
            // Get the current count of crops to generate unique ID
            const count = await mongoose.model('Crop').countDocuments();
            this.cropID = `CROP${String(count + 1).padStart(4, '0')}`;
        } catch (error) {
            return next(error);
        }
    }
    next();
});

const Crop = mongoose.model("Crop", cropSchema);

export default Crop;
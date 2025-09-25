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
            const CropModel = mongoose.model('Crop');
            let isUnique = false;
            let cropID;
            let attempts = 0;
            const maxAttempts = 100; // Prevent infinite loops
            
            while (!isUnique && attempts < maxAttempts) {
                // Find the highest existing crop ID number
                const lastCrop = await CropModel.findOne(
                    { cropID: { $regex: /^CROP\d{4}$/ } },
                    { cropID: 1 }
                ).sort({ cropID: -1 }).lean();
                
                let nextNumber = 1;
                if (lastCrop && lastCrop.cropID) {
                    // Extract the number from the last crop ID (e.g., "CROP0005" -> 5)
                    const lastNumber = parseInt(lastCrop.cropID.substring(4));
                    nextNumber = lastNumber + 1;
                }
                
                // Generate the new crop ID
                cropID = `CROP${String(nextNumber).padStart(4, '0')}`;
                
                // Check if this ID already exists
                const existingCrop = await CropModel.findOne({ cropID }).lean();
                if (!existingCrop) {
                    isUnique = true;
                } else {
                    // If ID exists, increment and try again
                    attempts++;
                }
            }
            
            if (!isUnique) {
                return next(new Error('Unable to generate unique crop ID after maximum attempts'));
            }
            
            this.cropID = cropID;
        } catch (error) {
            return next(error);
        }
    }
    next();
});

const Crop = mongoose.model("Crop", cropSchema);

export default Crop;
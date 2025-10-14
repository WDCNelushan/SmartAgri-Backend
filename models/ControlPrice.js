import mongoose from "mongoose";

const controlPriceSchema = new mongoose.Schema({
    ControlPriceCropName: {
        type: String,
        required: true,
        unique: true
    },
    ControlPriceID: {
        type: String,
        unique: true
    },
    ControlPrice: {
        type: Number,
        required: true
    },
    ControlPriceCropImage: {
        type: String,
        required: true
    }
});

// Auto-generate ControlPriceID before saving
controlPriceSchema.pre('save', async function(next) {
    if (!this.ControlPriceID) {
        try {
            // Get the current count of control prices to generate unique ID
            const count = await mongoose.model('ControlPrice').countDocuments();
            this.ControlPriceID = `CP${String(count + 1).padStart(3, '0')}`;
        } catch (error) {
            return next(error);
        }
    }
    next();
});

const ControlPrice = mongoose.model("ControlPrice", controlPriceSchema);

export default ControlPrice;
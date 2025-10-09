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
            // Find the highest existing ControlPriceID to generate unique ID
            const lastControlPrice = await mongoose.model('ControlPrice')
                .findOne({}, { ControlPriceID: 1 })
                .sort({ ControlPriceID: -1 })
                .exec();
            
            let nextIdNumber = 1;
            if (lastControlPrice && lastControlPrice.ControlPriceID) {
                // Extract the number from the last ID (e.g., "CP008" -> 8)
                const lastIdNumber = parseInt(lastControlPrice.ControlPriceID.replace('CP', ''));
                if (!isNaN(lastIdNumber)) {
                    nextIdNumber = lastIdNumber + 1;
                }
            }
            
            // Ensure we don't create duplicates by checking if the generated ID exists
            let attempts = 0;
            let candidateId;
            do {
                candidateId = `CP${String(nextIdNumber + attempts).padStart(3, '0')}`;
                const existingDoc = await mongoose.model('ControlPrice').findOne({ ControlPriceID: candidateId });
                if (!existingDoc) {
                    break;
                }
                attempts++;
            } while (attempts < 100); // Prevent infinite loop
            
            if (attempts >= 100) {
                throw new Error('Unable to generate unique ControlPriceID after 100 attempts');
            }
            
            this.ControlPriceID = candidateId;
        } catch (error) {
            return next(error);
        }
    }
    next();
});

const ControlPrice = mongoose.model("ControlPrice", controlPriceSchema);

export default ControlPrice;
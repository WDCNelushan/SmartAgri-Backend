import mongoose from "mongoose";

const controlPriceSchema = new mongoose.Schema({
    ControlPriceCropName: {
        type: String,
        required: true,
        unique: true
    },
    ControlPriceID: {
        type: String,
        required: true,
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

const ControlPrice = mongoose.model("ControlPrice", controlPriceSchema);

export default ControlPrice;
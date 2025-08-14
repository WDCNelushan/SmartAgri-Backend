import mongoose from "mongoose";

const cropSchema = new mongoose.Schema({
  
    cropID :{
        type: String,
        required: true,
        unique: true
    },
    
    farmerId: {
        type: String,
        ref: 'Farmer',
        required: true 
    },
    name: {
        type: String,
        required: true
    },
    vegetableId: {
        type: String,
        ref: 'Vegetable',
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
    images: [
        {
            type : String
        }
    ],
    state:  {
        type: String,
        enum: ['NotApprov', 'Approv', 'reject'],
        default: 'NotApprov'
    }


});

const Crop = mongoose.model("Crop", cropSchema);

export default Crop;
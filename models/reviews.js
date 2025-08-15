import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({

    reviewer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true 
    },

    targetType: {
        type: String,
        enum: ["system", "farmer", "driver"],
        required: true
    },

    targteId: {
         type: mongoose.Schema.Types.ObjectId, 
         refPath: "targetType" 
    },

    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },

    comment: {
        type: String,
        trim: true
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

})

const Review = mongoose.model("reviews", reviewSchema);

export default Review;
import mongoose from "mongoose";

// Helper function to check string length
const reviewTextLengthValidator = (value) => {
    return !value || (value.length >= 10 && value.length <= 500);
};

const reviewSchema = new mongoose.Schema({

    reviewer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        // required: [true, 'Reviewer is required']
    },

    targetType: {
        type: String,
        enum: ["system", "farmer", "driver"],
        required: [true, 'Target type is required']
    },

    targetId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'users',
    required: function() {
        return this.targetType !== "system"; // only required for farmer/driver
    }
    },


    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },

    comment: {
        type: String,
        trim: true,
        validate: [reviewTextLengthValidator, 'Comment must be between 10 and 500 characters']
    },

    createdAt: {
        type: Date,
        default: Date.now
    },

    updatedAt: {
        type : Date,
        default: Date.now
    }

})

// Auto-populate reviewer details whenever a review is queried
reviewSchema.pre(/^find/, function(next) {
    this.populate({
        path: 'reviewer',
        select: 'name email role profilePic' // include profilePic in the selection
    });
    next();
});



const Review = mongoose.model("reviews", reviewSchema);

export default Review;
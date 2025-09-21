import mongoose from "mongoose";

const farmerNotificationSchema = new mongoose.Schema({
    notification_id: {
        type: String,
        unique: true,
        required: true
    },
    farmer_id: {
        type: String,
        required: true,
        ref: 'Farmer'
    },
    message: {
        type: String,
        required: true
    },
    created_at: {
        type: Date,
        default: Date.now
    },
    is_read: {
        type: Boolean,
        default: false
    },
    notification_type: {
        type: String,
        enum: ['order_placed', 'order_cancelled'],
        required: true
    }
});

// Auto-generate notification_id before saving
farmerNotificationSchema.pre('save', async function(next) {
    if (!this.notification_id) {
        try {
            // Get the current count of notifications to generate unique ID
            const count = await mongoose.model('FarmerNotification').countDocuments();
            this.notification_id = `NOTIFY${String(count + 1).padStart(4, '0')}`;
        } catch (error) {
            return next(error);
        }
    }
    next();
});

const FarmerNotification = mongoose.model("FarmerNotification", farmerNotificationSchema);

export default FarmerNotification;
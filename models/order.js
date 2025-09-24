import mongoose from "mongoose";

const orderSchema = mongoose.Schema({

    orderId : {

        type : String,
        required : true,
        unique : true
    },
    email : {
        type : String,
        required : true
    },
    orderedItems : [
        {
            cropId: {
                type: String,
                required: true,
                ref: 'Crop'
            },
            quantity: {
                type: Number,
                required: true
            }
        }
    ],
    date : {
        type : Date,
        default : Date.now
    },
    status : {
        type : String,
        default : "pending"
    },
    address : {
        type : String,
        required : true
    },
    phone : {
        type : String,
        required : true
    },
    driverId: {
        type: String,
        ref: 'User',  // References the users collection
        default: null // Can be null until driver is assigned
    },
    deliveryStatus: {
        type: String,
        enum: ['pending_pickup', 'picked_up', 'in_transit', 'delivered', 'failed'],
        default: 'pending_pickup'
    },
    assignedAt: {
        type: Date,
        default: null  // Will be set when a driver is assigned
    }
})

// Update assignedAt timestamp when driverId is set
orderSchema.pre('save', function(next) {
    if (this.isModified('driverId') && this.driverId) {
        this.assignedAt = new Date();
    }
    next();
});

const Order = mongoose.model("orders",orderSchema);

export default Order;
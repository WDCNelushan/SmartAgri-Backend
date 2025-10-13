import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
    notification_id: {
        type: String,
        unique: true
    },
    recipient_id: {
        type: String,
        required: true,
        index: true // Index for faster queries
    },
    recipient_type: {
        type: String,
        required: true,
        enum: ['farmer', 'buyer', 'driver', 'officer', 'admin', 'all_users']
    },
    sender_id: {
        type: String,
        default: 'system'
    },
    sender_type: {
        type: String,
        default: 'system',
        enum: ['system', 'farmer', 'buyer', 'driver', 'officer', 'admin']
    },
    title: {
        type: String,
        required: true,
        maxlength: 200
    },
    message: {
        type: String,
        required: true,
        maxlength: 1000
    },
    notification_type: {
        type: String,
        required: true,
        enum: [
            // User Management
            'farmer_registration', 'account_approval', 'account_rejection', 'document_verification',
            'account_deactivation_request', 'account_blocked', 'account_unblocked', 'profile_updated',
            'suspicious_login',
            
            // Inventory Management
            'crop_approved', 'crop_rejected', 'crop_harvest_reminder', 'crop_low_quantity',
            'favorite_crop_available', 'control_price_changed', 'price_above_control', 
            'price_below_control', 'pricing_anomaly',
            
            // Order & Delivery
            'order_placed', 'order_processing', 'order_confirmed', 'order_ready_pickup',
            'driver_assigned', 'order_in_transit', 'order_delivered', 'delivery_completed',
            
            // Educational Content
            'article_published', 'video_uploaded', 'farming_tip', 'content_updated',
            'content_removed',
            
            // Communication
            'ticket_created', 'ticket_status_changed', 'ticket_message', 'review_received',
            'review_deleted', 'contact_form_submitted', 'query_replied', 'faq_added',
            'faq_updated',
            
            // System-wide
            'maintenance_notice', 'new_feature', 'performance_issue', 'policy_change',
            'security_update', 'compliance_issue'
        ]
    },
    category: {
        type: String,
        required: true,
        enum: ['user_management', 'inventory', 'orders', 'education', 'communication', 'system']
    },
    priority: {
        type: String,
        default: 'medium',
        enum: ['low', 'medium', 'high', 'urgent']
    },
    is_read: {
        type: Boolean,
        default: false,
        index: true
    },
    read_at: {
        type: Date,
        default: null
    },
    created_at: {
        type: Date,
        default: Date.now,
        index: true
    },
    expires_at: {
        type: Date,
        default: null // Optional expiration for temporary notifications
    },
    metadata: {
        // Additional data specific to notification type
        order_id: String,
        crop_id: String,
        ticket_id: String,
        article_id: String,
        video_id: String,
        review_id: String,
        control_price_id: String,
        user_id: String,
        officer_id: String,
        driver_id: String,
        action_url: String, // URL for frontend navigation
        image_url: String,
        additional_data: mongoose.Schema.Types.Mixed
    }
}, {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// Auto-generate notification_id before saving
notificationSchema.pre('save', async function(next) {
    if (!this.notification_id) {
        try {
            const count = await mongoose.model('Notification').countDocuments();
            this.notification_id = `NOTIFY${String(count + 1).padStart(6, '0')}`;
        } catch (error) {
            return next(error);
        }
    }
    
    // Set read_at when is_read is set to true
    if (this.is_read && !this.read_at) {
        this.read_at = new Date();
    }
    
    next();
});

// Indexes for better performance
notificationSchema.index({ recipient_id: 1, is_read: 1 });
notificationSchema.index({ recipient_id: 1, created_at: -1 });
notificationSchema.index({ notification_type: 1 });
notificationSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 }); // Auto-delete expired notifications

// Instance methods
notificationSchema.methods.markAsRead = function() {
    this.is_read = true;
    this.read_at = new Date();
    return this.save();
};

// Static methods
notificationSchema.statics.getUnreadCount = function(recipientId) {
    return this.countDocuments({ 
        recipient_id: recipientId, 
        is_read: false,
        $or: [
            { expires_at: null },
            { expires_at: { $gt: new Date() } }
        ]
    });
};

notificationSchema.statics.markAllAsRead = function(recipientId) {
    return this.updateMany(
        { recipient_id: recipientId, is_read: false },
        { 
            is_read: true, 
            read_at: new Date() 
        }
    );
};

notificationSchema.statics.deleteOldNotifications = function(daysOld = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);
    
    return this.deleteMany({
        created_at: { $lt: cutoffDate },
        is_read: true
    });
};

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  // Recipient information
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'recipientModel'
  },
  recipientModel: {
    type: String,
    required: true,
    enum: ['users', 'officers'] // Can be sent to users (farmers, buyers, drivers) or officers
  },
  recipientRole: {
    type: [String], // Changed to array to support multiple roles
    enum: ['farmer', 'buyer', 'driver', 'agriOfficer', 'admin', 'all'],
    required: true,
    validate: {
      validator: function(roles) {
        // Ensure at least one role is specified
        return roles && roles.length > 0;
      },
      message: 'At least one recipient role must be specified'
    }
  },

  // Notification content
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  type: {
    type: String,
    required: true,
    enum: [
      // User Management
      'farmer_registration',
      'profile_update',
      'suspicious_activity',
      
      // Inventory Management
      'crop_status_change',
      'crop_harvest_reminder',
      'low_quantity_alert',
      'favorite_crop_available',
      'control_price_change',
      'price_deviation',
      'pricing_anomaly',
      
      // Order & Delivery
      'new_order',
      'order_processing',
      'order_confirmed',
      'ready_for_pickup',
      'ready_for_driver',
      'driver_assigned',
      'order_in_transit',
      'order_delivered',
      'order_completed',
      'order_cancelled',
      
      // Awareness Management
      'new_article',
      'new_video',
      'new_tip',
      'content_updated',
      'content_removed',
      
      // Communication Management
      'new_ticket',
      'ticket_status_change',
      'new_ticket_message',
      'new_review',
      'review_removed',
      'new_contact_form',
      'query_replied',
      'new_faq',
      'faq_updated'
    ]
  },

  // Related entity reference (for linking to specific content)
  relatedEntity: {
    type: String,
    enum: [
      'User', 'Crop', 'Order', 'ArticleContent', 'VideoContent', 'Tip', 
      'Ticket', 'Review', 'Contact', 'FAQ', 'ControlPrice', 'WeatherAlert'
    ]
  },
  relatedEntityId: {
    type: mongoose.Schema.Types.ObjectId,
    // refPath will be determined by relatedEntity field
  },

  // Sender/Creator information
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'creatorModel'
  },
  creatorModel: {
    type: String,
    required: true,
    enum: ['users', 'officers', 'system']
  },
  creatorRole: {
    type: String,
    required: true,
    enum: ['farmer', 'buyer', 'driver', 'agriOfficer', 'admin', 'system']
  },

  // Notification status and metadata
  status: {
    type: String,
    enum: ['unread', 'read', 'dismissed'],
    default: 'unread'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  isActionRequired: {
    type: Boolean,
    default: false
  },
  actionUrl: {
    type: String,
    default: null // URL to redirect user when clicking notification
  },

  // Expiration for time-sensitive notifications
  expiresAt: {
    type: Date,
    default: null
  },

  // Additional data for specific notification types
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  }

}, {
  timestamps: true // Adds createdAt, updatedAt
});

// Indexes for better query performance
notificationSchema.index({ recipient: 1, status: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, status: 1 }); // This will work with arrays automatically
notificationSchema.index({ type: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // Auto-delete expired notifications
notificationSchema.index({ relatedEntity: 1, relatedEntityId: 1 });

// Static method to create system notifications
notificationSchema.statics.createSystemNotification = function(data) {
  return this.create({
    ...data,
    creator: new mongoose.Types.ObjectId(), // Dummy ID for system
    creatorModel: 'system',
    creatorRole: 'system'
  });
};

// Method to mark as read
notificationSchema.methods.markAsRead = function() {
  this.status = 'read';
  return this.save();
};

// Method to mark as dismissed
notificationSchema.methods.markAsDismissed = function() {
  this.status = 'dismissed';
  return this.save();
};

// Virtual for checking if notification is expired
notificationSchema.virtual('isExpired').get(function() {
  return this.expiresAt && this.expiresAt < new Date();
});

// Pre-save middleware to set expiration for certain notification types
notificationSchema.pre('save', function(next) {
  if (!this.expiresAt) {
    // Set default expiration based on notification type
    const expirationMap = {
      'crop_harvest_reminder': 7 * 24 * 60 * 60 * 1000, // 7 days
      'low_quantity_alert': 3 * 24 * 60 * 60 * 1000, // 3 days
      'favorite_crop_available': 2 * 24 * 60 * 60 * 1000, // 2 days
      'price_deviation': 24 * 60 * 60 * 1000, // 1 day
      'order_processing': 2 * 60 * 60 * 1000, // 2 hours
      'ready_for_pickup': 6 * 60 * 60 * 1000 // 6 hours
    };

    if (expirationMap[this.type]) {
      this.expiresAt = new Date(Date.now() + expirationMap[this.type]);
    }
  }
  next();
});

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
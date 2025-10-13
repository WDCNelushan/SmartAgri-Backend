import Notification from "../models/notifications.js";

class NotificationService {
    
    /**
     * Create a new notification
     * @param {Object} notificationData - The notification data
     * @param {string} notificationData.recipient_id - ID of the recipient
     * @param {string} notificationData.recipient_type - Type of recipient (farmer, buyer, driver, officer, admin)
     * @param {string} notificationData.title - Notification title
     * @param {string} notificationData.message - Notification message
     * @param {string} notificationData.notification_type - Type of notification
     * @param {string} notificationData.category - Category of notification
     * @param {string} [notificationData.priority] - Priority level (low, medium, high, urgent)
     * @param {string} [notificationData.sender_id] - ID of the sender
     * @param {string} [notificationData.sender_type] - Type of sender
     * @param {Object} [notificationData.metadata] - Additional metadata
     * @param {Date} [notificationData.expires_at] - Expiration date
     */
    static async createNotification(notificationData) {
        try {
            const notification = new Notification(notificationData);
            await notification.save();
            
            // Send real-time notification via Socket.IO (with safe import)
            try {
                const { sendNotificationToUser, broadcastNotification } = await import("../socket/socketManager.js");
                if (notificationData.recipient_id !== 'all_users') {
                    sendNotificationToUser(notificationData.recipient_id, notification);
                } else {
                    broadcastNotification(notification);
                }
            } catch (socketError) {
                console.warn('Failed to send real-time notification:', socketError.message);
                // Don't throw error - notification was still saved
            }
            
            return notification;
        } catch (error) {
            console.error('Error creating notification:', error);
            throw error;
        }
    }

    /**
     * Create multiple notifications for different recipients
     * @param {Array} recipients - Array of recipient IDs
     * @param {Object} notificationData - Base notification data
     */
    static async createBulkNotifications(recipients, notificationData) {
        try {
            const notifications = recipients.map(recipientId => ({
                ...notificationData,
                recipient_id: recipientId
            }));

            const createdNotifications = await Notification.insertMany(notifications);
            
            // Send real-time notifications via Socket.IO
            try {
                const { sendNotificationToUsers } = await import("../socket/socketManager.js");
                sendNotificationToUsers(recipients, {
                    ...notificationData,
                    _id: 'bulk_notification'
                });
            } catch (socketError) {
                console.warn('Failed to send bulk real-time notifications:', socketError.message);
            }
            
            return createdNotifications;
        } catch (error) {
            console.error('Error creating bulk notifications:', error);
            throw error;
        }
    }

    // USER MANAGEMENT NOTIFICATIONS

    static async notifyFarmerRegistration(officerId, farmerData) {
        return this.createNotification({
            recipient_id: officerId,
            recipient_type: 'officer',
            title: 'New Farmer Registration',
            message: `A new farmer ${farmerData.name} has registered and is awaiting approval.`,
            notification_type: 'farmer_registration',
            category: 'user_management',
            priority: 'medium',
            metadata: {
                user_id: farmerData._id,
                action_url: `/dashboard/farmers/pending/${farmerData._id}`
            }
        });
    }

    static async notifyAccountApproval(farmerId, farmerName) {
        return this.createNotification({
            recipient_id: farmerId,
            recipient_type: 'farmer',
            title: 'Account Approved! 🎉',
            message: `Congratulations ${farmerName}! Your SmartAgri account has been approved. You can now access all features.`,
            notification_type: 'account_approval',
            category: 'user_management',
            priority: 'high',
            metadata: {
                action_url: '/dashboard'
            }
        });
    }

    static async notifyAccountRejection(farmerId, farmerName, reason) {
        return this.createNotification({
            recipient_id: farmerId,
            recipient_type: 'farmer',
            title: 'Account Application Update',
            message: `Hello ${farmerName}, your account application requires attention. Reason: ${reason}`,
            notification_type: 'account_rejection',
            category: 'user_management',
            priority: 'high',
            metadata: {
                action_url: '/profile/resubmit'
            }
        });
    }

    static async notifyDocumentVerification(userId, userType, documentType) {
        return this.createNotification({
            recipient_id: userId,
            recipient_type: userType,
            title: 'Document Verification Required',
            message: `Please verify your ${documentType} to continue using SmartAgri services.`,
            notification_type: 'document_verification',
            category: 'user_management',
            priority: 'high',
            metadata: {
                action_url: '/profile/documents'
            }
        });
    }

    static async notifyAccountBlocked(userId, userType, reason) {
        return this.createNotification({
            recipient_id: userId,
            recipient_type: userType,
            title: 'Account Temporarily Blocked',
            message: `Your account has been temporarily blocked. Reason: ${reason}. Please contact support.`,
            notification_type: 'account_blocked',
            category: 'user_management',
            priority: 'urgent',
            metadata: {
                action_url: '/support'
            }
        });
    }

    static async notifyAccountUnblocked(userId, userType) {
        return this.createNotification({
            recipient_id: userId,
            recipient_type: userType,
            title: 'Account Reactivated! ✅',
            message: 'Your SmartAgri account has been reactivated. Welcome back!',
            notification_type: 'account_unblocked',
            category: 'user_management',
            priority: 'medium',
            metadata: {
                action_url: '/dashboard'
            }
        });
    }

    // INVENTORY MANAGEMENT NOTIFICATIONS

    static async notifyCropApproved(farmerId, cropName, cropId) {
        return this.createNotification({
            recipient_id: farmerId,
            recipient_type: 'farmer',
            title: 'Crop Listing Approved! ✅',
            message: `Your ${cropName} listing has been approved and is now visible to buyers.`,
            notification_type: 'crop_approved',
            category: 'inventory',
            priority: 'medium',
            metadata: {
                crop_id: cropId,
                action_url: `/crops/${cropId}`
            }
        });
    }

    static async notifyCropRejected(farmerId, cropName, reason) {
        return this.createNotification({
            recipient_id: farmerId,
            recipient_type: 'farmer',
            title: 'Crop Listing Update Required',
            message: `Your ${cropName} listing needs revision. Reason: ${reason}`,
            notification_type: 'crop_rejected',
            category: 'inventory',
            priority: 'medium',
            metadata: {
                action_url: '/crops/pending'
            }
        });
    }

    static async notifyHarvestReminder(farmerId, cropName, harvestDate) {
        return this.createNotification({
            recipient_id: farmerId,
            recipient_type: 'farmer',
            title: `🌾 Harvest Reminder: ${cropName}`,
            message: `Your ${cropName} is approaching harvest date (${harvestDate.toDateString()}). Time to prepare!`,
            notification_type: 'crop_harvest_reminder',
            category: 'inventory',
            priority: 'medium',
            expires_at: harvestDate,
            metadata: {
                action_url: '/crops/my-crops'
            }
        });
    }

    static async notifyLowQuantity(farmerId, cropName, currentQuantity) {
        return this.createNotification({
            recipient_id: farmerId,
            recipient_type: 'farmer',
            title: `⚠️ Low Stock Alert: ${cropName}`,
            message: `Your ${cropName} quantity is running low (${currentQuantity} kg remaining). Consider updating your listing.`,
            notification_type: 'crop_low_quantity',
            category: 'inventory',
            priority: 'medium',
            metadata: {
                action_url: '/crops/my-crops'
            }
        });
    }

    static async notifyFavoriteCropAvailable(buyerId, cropName, farmerId) {
        return this.createNotification({
            recipient_id: buyerId,
            recipient_type: 'buyer',
            title: `🌟 Favorite Crop Available: ${cropName}`,
            message: `Good news! ${cropName} from your favorite farmer is now available.`,
            notification_type: 'favorite_crop_available',
            category: 'inventory',
            priority: 'medium',
            metadata: {
                farmer_id: farmerId,
                action_url: `/crops/farmer/${farmerId}`
            }
        });
    }

    static async notifyControlPriceChange(cropType, newPrice, oldPrice) {
        // Notify all farmers who have this crop type
        return this.createNotification({
            recipient_id: 'all_farmers', // Will be handled differently in bulk creation
            recipient_type: 'farmer',
            title: `💰 Control Price Update: ${cropType}`,
            message: `Control price for ${cropType} has changed from Rs.${oldPrice} to Rs.${newPrice} per kg.`,
            notification_type: 'control_price_changed',
            category: 'inventory',
            priority: 'high',
            metadata: {
                action_url: '/prices/control-prices'
            }
        });
    }

    // ORDER & DELIVERY NOTIFICATIONS

    static async notifyOrderPlaced(farmerId, buyerName, orderId, orderValue) {
        return this.createNotification({
            recipient_id: farmerId,
            recipient_type: 'farmer',
            title: '🛒 New Order Received!',
            message: `${buyerName} has placed an order worth Rs.${orderValue}. Please review and confirm.`,
            notification_type: 'order_placed',
            category: 'orders',
            priority: 'high',
            metadata: {
                order_id: orderId,
                action_url: `/orders/${orderId}`
            }
        });
    }

    static async notifyOrderStatusUpdate(buyerId, orderId, status, farmerName) {
        const statusMessages = {
            'processing': `Your order is being processed by ${farmerName}.`,
            'confirmed': `Great news! ${farmerName} has confirmed your order.`,
            'ready_pickup': `Your order is ready for pickup! ${farmerName} is waiting for the driver.`,
            'in_transit': 'Your order is on the way! The driver has picked it up.',
            'delivered': 'Your order has been delivered successfully! 📦✅'
        };

        return this.createNotification({
            recipient_id: buyerId,
            recipient_type: 'buyer',
            title: `📋 Order Update #${orderId}`,
            message: statusMessages[status] || `Your order status has been updated to ${status}.`,
            notification_type: `order_${status}`,
            category: 'orders',
            priority: status === 'delivered' ? 'high' : 'medium',
            metadata: {
                order_id: orderId,
                action_url: `/orders/${orderId}`
            }
        });
    }

    static async notifyDriverAssignment(driverId, orderId, pickupLocation) {
        return this.createNotification({
            recipient_id: driverId,
            recipient_type: 'driver',
            title: '🚚 New Delivery Assignment',
            message: `You have been assigned to deliver order #${orderId}. Pickup location: ${pickupLocation}`,
            notification_type: 'driver_assigned',
            category: 'orders',
            priority: 'high',
            metadata: {
                order_id: orderId,
                action_url: `/deliveries/${orderId}`
            }
        });
    }

    // EDUCATIONAL CONTENT NOTIFICATIONS

    static async notifyNewArticle(articleTitle, articleId) {
        return this.createNotification({
            recipient_id: 'all_users',
            recipient_type: 'all_users',
            title: '📚 New Article Published',
            message: `Check out our latest article: "${articleTitle}"`,
            notification_type: 'article_published',
            category: 'education',
            priority: 'low',
            metadata: {
                article_id: articleId,
                action_url: `/articles/${articleId}`
            }
        });
    }

    static async notifyNewVideo(videoTitle, videoId) {
        return this.createNotification({
            recipient_id: 'all_users',
            recipient_type: 'all_users',
            title: '🎥 New Video Available',
            message: `Watch our latest video: "${videoTitle}"`,
            notification_type: 'video_uploaded',
            category: 'education',
            priority: 'low',
            metadata: {
                video_id: videoId,
                action_url: `/videos/${videoId}`
            }
        });
    }

    static async notifyFarmingTip(farmerId, tipTitle, tipId) {
        return this.createNotification({
            recipient_id: farmerId,
            recipient_type: 'farmer',
            title: '💡 New Farming Tip',
            message: `Here's a helpful tip for you: "${tipTitle}"`,
            notification_type: 'farming_tip',
            category: 'education',
            priority: 'low',
            metadata: {
                tip_id: tipId,
                action_url: `/tips/${tipId}`
            }
        });
    }

    // COMMUNICATION NOTIFICATIONS

    static async notifyNewTicket(adminId, ticketId, userName) {
        return this.createNotification({
            recipient_id: adminId,
            recipient_type: 'admin',
            title: '🎫 New Support Ticket',
            message: `${userName} has created a new support ticket that needs attention.`,
            notification_type: 'ticket_created',
            category: 'communication',
            priority: 'medium',
            metadata: {
                ticket_id: ticketId,
                action_url: `/admin/tickets/${ticketId}`
            }
        });
    }

    static async notifyTicketUpdate(userId, userType, ticketId, status) {
        return this.createNotification({
            recipient_id: userId,
            recipient_type: userType,
            title: `🎫 Ticket Update #${ticketId}`,
            message: `Your support ticket status has been updated to: ${status}`,
            notification_type: 'ticket_status_changed',
            category: 'communication',
            priority: 'medium',
            metadata: {
                ticket_id: ticketId,
                action_url: `/support/tickets/${ticketId}`
            }
        });
    }

    static async notifyNewReview(recipientId, recipientType, reviewerName, rating) {
        return this.createNotification({
            recipient_id: recipientId,
            recipient_type: recipientType,
            title: '⭐ New Review Received',
            message: `${reviewerName} has left you a ${rating}-star review. Check it out!`,
            notification_type: 'review_received',
            category: 'communication',
            priority: 'low',
            metadata: {
                action_url: '/profile/reviews'
            }
        });
    }

    // SYSTEM-WIDE NOTIFICATIONS

    static async notifyMaintenance(maintenanceDate, duration) {
        return this.createNotification({
            recipient_id: 'all_users',
            recipient_type: 'all_users',
            title: '🔧 Scheduled Maintenance',
            message: `SmartAgri will undergo maintenance on ${maintenanceDate.toDateString()} for approximately ${duration}. We apologize for any inconvenience.`,
            notification_type: 'maintenance_notice',
            category: 'system',
            priority: 'high',
            expires_at: new Date(maintenanceDate.getTime() + (24 * 60 * 60 * 1000)) // Expire 24 hours after maintenance
        });
    }

    static async notifyNewFeature(featureName, description) {
        return this.createNotification({
            recipient_id: 'all_users',
            recipient_type: 'all_users',
            title: '🚀 New Feature Available!',
            message: `Introducing ${featureName}: ${description}`,
            notification_type: 'new_feature',
            category: 'system',
            priority: 'medium',
            metadata: {
                action_url: '/features/new'
            }
        });
    }

    static async notifySecurityUpdate(userId, userType) {
        return this.createNotification({
            recipient_id: userId,
            recipient_type: userType,
            title: '🔒 Security Update Required',
            message: 'Please update your password and review your security settings.',
            notification_type: 'security_update',
            category: 'system',
            priority: 'high',
            metadata: {
                action_url: '/profile/security'
            }
        });
    }

    // UTILITY METHODS

    /**
     * Send notifications to all users of a specific type
     * @param {Array} userIds - Array of user IDs
     * @param {Object} notificationData - Base notification data
     */
    static async sendToAllUsers(userIds, notificationData) {
        try {
            const notifications = userIds.map(userId => ({
                ...notificationData,
                recipient_id: userId
            }));

            return await Notification.insertMany(notifications);
        } catch (error) {
            console.error('Error sending notifications to all users:', error);
            throw error;
        }
    }

    /**
     * Schedule a notification to be sent later
     * @param {Object} notificationData - Notification data
     * @param {Date} sendAt - When to send the notification
     */
    static async scheduleNotification(notificationData, sendAt) {
        // This would require a job queue system like Bull or Agenda
        // For now, we'll just create the notification with a future created_at
        const notification = new Notification({
            ...notificationData,
            created_at: sendAt
        });
        
        await notification.save();
        return notification;
    }

    /**
     * Clean up expired notifications automatically
     * This method is called by the cron job
     */
    static async cleanupExpiredNotifications() {
        try {
            // Delete notifications that have expired
            const expiredResult = await Notification.deleteMany({
                expires_at: { $lt: new Date() }
            });

            // Delete old read notifications (older than 30 days)
            const oldDate = new Date();
            oldDate.setDate(oldDate.getDate() - 30);
            
            const oldResult = await Notification.deleteMany({
                created_at: { $lt: oldDate },
                is_read: true
            });

            console.log(`Cleanup completed: ${expiredResult.deletedCount} expired notifications deleted, ${oldResult.deletedCount} old read notifications deleted`);
            
            return {
                expired_deleted: expiredResult.deletedCount,
                old_deleted: oldResult.deletedCount
            };
        } catch (error) {
            console.error('Error in cleanup expired notifications:', error);
            throw error;
        }
    }
}

export default NotificationService;
import Notification from "../models/notifications.js";
import mongoose from "mongoose";

// Get all notifications for a user
export async function getUserNotifications(req, res) {
    try {
        const { userId } = req.params;
        const { 
            page = 1, 
            limit = 20, 
            category, 
            priority, 
            is_read, 
            notification_type 
        } = req.query;

        // Build filter query
        const filter = { 
            recipient_id: userId,
            $or: [
                { expires_at: null },
                { expires_at: { $gt: new Date() } }
            ]
        };

        if (category) filter.category = category;
        if (priority) filter.priority = priority;
        if (is_read !== undefined) filter.is_read = is_read === 'true';
        if (notification_type) filter.notification_type = notification_type;

        const skip = (page - 1) * limit;

        const notifications = await Notification.find(filter)
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Notification.countDocuments(filter);
        const unreadCount = await Notification.getUnreadCount(userId);

        res.status(200).json({
            success: true,
            data: {
                notifications,
                pagination: {
                    current_page: parseInt(page),
                    total_pages: Math.ceil(total / limit),
                    total_notifications: total,
                    unread_count: unreadCount
                }
            }
        });
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({
            success: false,
            message: "Error fetching notifications",
            error: error.message
        });
    }
}

// Get unread notifications count
export async function getUnreadCount(req, res) {
    try {
        const { userId } = req.params;
        
        const count = await Notification.getUnreadCount(userId);
        
        res.status(200).json({
            success: true,
            data: {
                unread_count: count
            }
        });
    } catch (error) {
        console.error('Error getting unread count:', error);
        res.status(500).json({
            success: false,
            message: "Error getting unread count",
            error: error.message
        });
    }
}

// Mark a specific notification as read
export async function markNotificationAsRead(req, res) {
    try {
        const { notificationId } = req.params;
        
        const notification = await Notification.findById(notificationId);
        
        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }
        
        if (!notification.is_read) {
            await notification.markAsRead();
        }

        res.status(200).json({
            success: true,
            message: "Notification marked as read",
            data: notification
        });
    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({
            success: false,
            message: "Error marking notification as read",
            error: error.message
        });
    }
}

// Mark all notifications as read for a user
export async function markAllAsRead(req, res) {
    try {
        const { userId } = req.params;
        
        const result = await Notification.markAllAsRead(userId);
        
        res.status(200).json({
            success: true,
            message: `${result.modifiedCount} notifications marked as read`,
            data: {
                modified_count: result.modifiedCount
            }
        });
    } catch (error) {
        console.error('Error marking all notifications as read:', error);
        res.status(500).json({
            success: false,
            message: "Error marking all notifications as read",
            error: error.message
        });
    }
}

// Delete a specific notification
export async function deleteNotification(req, res) {
    try {
        const { notificationId } = req.params;
        
        const notification = await Notification.findByIdAndDelete(notificationId);
        
        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }
        
        res.status(200).json({
            success: true,
            message: "Notification deleted successfully"
        });
    } catch (error) {
        console.error('Error deleting notification:', error);
        res.status(500).json({
            success: false,
            message: "Error deleting notification",
            error: error.message
        });
    }
}

// Delete multiple notifications
export async function deleteMultipleNotifications(req, res) {
    try {
        const { notificationIds } = req.body;
        
        if (!Array.isArray(notificationIds) || notificationIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide an array of notification IDs"
            });
        }
        
        const result = await Notification.deleteMany({
            _id: { $in: notificationIds }
        });
        
        res.status(200).json({
            success: true,
            message: `${result.deletedCount} notifications deleted successfully`,
            data: {
                deleted_count: result.deletedCount
            }
        });
    } catch (error) {
        console.error('Error deleting multiple notifications:', error);
        res.status(500).json({
            success: false,
            message: "Error deleting notifications",
            error: error.message
        });
    }
}

// Delete all read notifications for a user
export async function deleteAllReadNotifications(req, res) {
    try {
        const { userId } = req.params;
        
        const result = await Notification.deleteMany({
            recipient_id: userId,
            is_read: true
        });
        
        res.status(200).json({
            success: true,
            message: `${result.deletedCount} read notifications deleted successfully`,
            data: {
                deleted_count: result.deletedCount
            }
        });
    } catch (error) {
        console.error('Error deleting read notifications:', error);
        res.status(500).json({
            success: false,
            message: "Error deleting read notifications",
            error: error.message
        });
    }
}

// Get notification statistics for a user
export async function getNotificationStats(req, res) {
    try {
        const { userId } = req.params;
        
        const stats = await Notification.aggregate([
            {
                $match: { 
                    recipient_id: userId,
                    $or: [
                        { expires_at: null },
                        { expires_at: { $gt: new Date() } }
                    ]
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    unread: { 
                        $sum: { $cond: [{ $eq: ["$is_read", false] }, 1, 0] } 
                    },
                    by_category: {
                        $push: {
                            category: "$category",
                            is_read: "$is_read",
                            priority: "$priority"
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    total: 1,
                    unread: 1,
                    read: { $subtract: ["$total", "$unread"] },
                    by_category: 1
                }
            }
        ]);

        // Process category stats
        const categoryStats = {};
        const priorityStats = { low: 0, medium: 0, high: 0, urgent: 0 };

        if (stats.length > 0 && stats[0].by_category) {
            stats[0].by_category.forEach(item => {
                // Category stats
                if (!categoryStats[item.category]) {
                    categoryStats[item.category] = { total: 0, unread: 0 };
                }
                categoryStats[item.category].total++;
                if (!item.is_read) {
                    categoryStats[item.category].unread++;
                }

                // Priority stats  
                if (!item.is_read) {
                    priorityStats[item.priority]++;
                }
            });
        }

        const result = stats.length > 0 ? {
            total: stats[0].total,
            unread: stats[0].unread,
            read: stats[0].read,
            by_category: categoryStats,
            unread_by_priority: priorityStats
        } : {
            total: 0,
            unread: 0,
            read: 0,
            by_category: {},
            unread_by_priority: { low: 0, medium: 0, high: 0, urgent: 0 }
        };

        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('Error getting notification stats:', error);
        res.status(500).json({
            success: false,
            message: "Error getting notification statistics",
            error: error.message
        });
    }
}

// Get notifications by category
export async function getNotificationsByCategory(req, res) {
    try {
        const { userId, category } = req.params;
        const { page = 1, limit = 20, is_read } = req.query;

        const filter = { 
            recipient_id: userId, 
            category,
            $or: [
                { expires_at: null },
                { expires_at: { $gt: new Date() } }
            ]
        };

        if (is_read !== undefined) filter.is_read = is_read === 'true';

        const skip = (page - 1) * limit;

        const notifications = await Notification.find(filter)
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Notification.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: {
                notifications,
                pagination: {
                    current_page: parseInt(page),
                    total_pages: Math.ceil(total / limit),
                    total_notifications: total
                }
            }
        });
    } catch (error) {
        console.error('Error fetching notifications by category:', error);
        res.status(500).json({
            success: false,
            message: "Error fetching notifications by category",
            error: error.message
        });
    }
}

// Clean up old notifications (utility function for admin)
export async function cleanupOldNotifications(req, res) {
    try {
        const { daysOld = 30 } = req.query;
        
        const result = await Notification.deleteOldNotifications(parseInt(daysOld));
        
        res.status(200).json({
            success: true,
            message: `${result.deletedCount} old notifications cleaned up`,
            data: {
                deleted_count: result.deletedCount
            }
        });
    } catch (error) {
        console.error('Error cleaning up old notifications:', error);
        res.status(500).json({
            success: false,
            message: "Error cleaning up old notifications",
            error: error.message
        });
    }
}
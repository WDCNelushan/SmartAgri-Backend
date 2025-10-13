import express from "express";
import Notification from "../models/notifications.js";
import {
    getUserNotifications,
    getUnreadCount,
    markNotificationAsRead,
    markAllAsRead,
    deleteNotification,
    deleteMultipleNotifications,
    deleteAllReadNotifications,
    getNotificationStats,
    getNotificationsByCategory,
    cleanupOldNotifications
} from '../controllers/notificationController.js';
import { authenticateUser, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// Get all notifications for a user (with pagination and filtering)
// GET /api/notifications/user/:userId?page=1&limit=20&category=orders&priority=high&is_read=false&notification_type=order_placed
router.get('/user/:userId', authenticateUser, getUserNotifications);

// Get unread notifications count for a user
// GET /api/notifications/user/:userId/unread-count
router.get('/user/:userId/unread-count', authenticateUser, getUnreadCount);

// Get notification statistics for a user
// GET /api/notifications/user/:userId/stats
router.get('/user/:userId/stats', authenticateUser, getNotificationStats);

// Get notifications by category for a user
// GET /api/notifications/user/:userId/category/:category?page=1&limit=20&is_read=false
router.get('/user/:userId/category/:category', authenticateUser, getNotificationsByCategory);

// Mark a specific notification as read
// PUT /api/notifications/:notificationId/read
router.put('/:notificationId/read', authenticateUser, markNotificationAsRead);

// Mark all notifications as read for a user
// PUT /api/notifications/user/:userId/mark-all-read
router.put('/user/:userId/mark-all-read', authenticateUser, markAllAsRead);

// Delete a specific notification
// DELETE /api/notifications/:notificationId
router.delete('/:notificationId', authenticateUser, deleteNotification);

// Delete multiple notifications
// DELETE /api/notifications/bulk-delete
// Body: { "notificationIds": ["id1", "id2", "id3"] }
router.delete('/bulk-delete', authenticateUser, deleteMultipleNotifications);

// Delete all read notifications for a user
// DELETE /api/notifications/user/:userId/read-notifications
router.delete('/user/:userId/read-notifications', authenticateUser, deleteAllReadNotifications);

// Admin only: Clean up old notifications
// DELETE /api/notifications/cleanup?daysOld=30
router.delete('/cleanup', adminOnly, cleanupOldNotifications);

// Test notification creation (for debugging)
// POST /api/notifications/test
router.post('/test', authenticateUser, async (req, res) => {
    try {
        const { title, message, notification_type = 'test', category = 'system', priority = 'low' } = req.body;
        
        if (!title || !message) {
            return res.status(400).json({
                success: false,
                message: 'Title and message are required'
            });
        }

        const notificationData = {
            recipient_id: req.user._id,
            recipient_type: req.user.role,
            title,
            message,
            notification_type,
            category,
            priority
        };

        const notification = await Notification.create(notificationData);
        
        res.status(201).json({
            success: true,
            message: 'Test notification created successfully',
            data: notification
        });
    } catch (error) {
        console.error('Error creating test notification:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating test notification',
            error: error.message
        });
    }
});

export default router;
import FarmerNotification from "../models/farmerNotifications.js";

// Create a new notification
export async function createNotification(req, res) {
    try {
        const { farmer_id, message, notification_type } = req.body;

        // Validation
        if (!farmer_id || !message || !notification_type) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields: farmer_id, message, and notification_type are required"
            });
        }

        // Validate notification_type
        if (!['order_placed', 'order_cancelled'].includes(notification_type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification_type. Must be either 'order_placed' or 'order_cancelled'"
            });
        }

        // Create new notification
        const notification = new FarmerNotification({
            farmer_id,
            message,
            notification_type
        });

        // Save notification
        await notification.save();

        res.status(201).json({
            success: true,
            message: "Notification created successfully",
            notification: notification
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error creating notification",
            error: error.message
        });
    }
}

// Get all notifications for a specific farmer
export async function getFarmerNotifications(req, res) {
    try {
        const { farmerId } = req.params;

        const notifications = await FarmerNotification.find({ 
            farmer_id: farmerId 
        }).sort({ created_at: -1 }); // Sort by newest first

        res.status(200).json({
            success: true,
            notifications: notifications
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error fetching notifications",
            error: error.message
        });
    }
}

// Mark notification as read
export async function markNotificationAsRead(req, res) {
    try {
        const { id } = req.params;

        const notification = await FarmerNotification.findOneAndUpdate(
            { notification_id: id },
            { is_read: true },
            { new: true } // Return the updated document
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Notification marked as read",
            notification: notification
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error updating notification",
            error: error.message
        });
    }
}
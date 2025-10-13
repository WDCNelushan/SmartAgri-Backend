import express from "express";
import NotificationService from "../services/notificationService.js";
import { authenticateUser } from "../middleware/auth.js";

const router = express.Router();

// Test notification creation
router.post('/create-test', authenticateUser, async (req, res) => {
    try {
        console.log('Creating test notification for user:', req.user._id);
        
        const notification = await NotificationService.createNotification({
            recipient_id: req.user._id,
            recipient_type: req.user.role,
            title: 'Test Notification',
            message: 'This is a test notification to verify the system is working.',
            notification_type: 'test',
            category: 'system',
            priority: 'medium'
        });

        console.log('Test notification created successfully:', notification.notification_id);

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

// Test order notification
router.post('/test-order', authenticateUser, async (req, res) => {
    try {
        const { farmerId, orderValue = '100.00' } = req.body;
        
        if (!farmerId) {
            return res.status(400).json({
                success: false,
                message: 'farmerId is required'
            });
        }

        console.log('Creating test order notification for farmer:', farmerId);
        
        const notification = await NotificationService.notifyOrderPlaced(
            farmerId,
            req.user.name || 'Test Buyer',
            'TEST-ORDER-001',
            orderValue
        );

        console.log('Test order notification created successfully');

        res.status(201).json({
            success: true,
            message: 'Test order notification created successfully',
            data: notification
        });
    } catch (error) {
        console.error('Error creating test order notification:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating test order notification',
            error: error.message
        });
    }
});

export default router;
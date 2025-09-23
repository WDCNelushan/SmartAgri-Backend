import express from 'express';
import { getAvailableDrivers } from '../controllers/driverController.js';
import { authenticateUser } from '../middleware/auth.js';

const router = express.Router();

// Middleware to check if user is a buyer
const isBuyer = (req, res, next) => {
    if (req.user.role !== 'buyer') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Only buyers can view driver information.'
        });
    }
    next();
};

// Get available drivers - requires buyer authentication
router.get('/available', authenticateUser, isBuyer, getAvailableDrivers);

export default router;
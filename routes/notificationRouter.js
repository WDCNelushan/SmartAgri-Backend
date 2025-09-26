import express from "express";
import { getFarmerNotifications, markNotificationAsRead, createNotification } from "../controllers/notificationController.js";
import { authenticateUser } from "../middleware/auth.js";

const router = express.Router();

// Create a new notification
router.post("/", authenticateUser, createNotification);

// Get all notifications for a farmer
router.get("/farmer/:farmerId", authenticateUser, getFarmerNotifications);

// Mark notification as read
router.put("/:id", authenticateUser, markNotificationAsRead);

export default router;
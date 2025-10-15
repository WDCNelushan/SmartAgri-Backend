import express from 'express';
import { 
  CreateOfficer, 
  getInactiveUsers, 
  updateOfficerProfile, 
  uploadOfficerProfilePicture, 
  verifyEmail,
  getOfficerNotifications,
  markNotificationAsRead,
  getNotificationStats,
  triggerSystemChecks
} from '../controllers/officerController.js'
import { adminOnly, authenticateUser } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const OfficerRouter = express.Router();

// Configure multer for officer profile picture uploads
const officerImageUpload = upload.fields([
    { name: 'profilePicture', maxCount: 1 }
]);

OfficerRouter.post("/", authenticateUser, adminOnly, officerImageUpload, CreateOfficer);
OfficerRouter.put("/profile", authenticateUser, officerImageUpload, updateOfficerProfile);
OfficerRouter.post("/profile-picture", authenticateUser, officerImageUpload, uploadOfficerProfilePicture);
OfficerRouter.get('/inactive-users', authenticateUser, adminOnly, getInactiveUsers);
OfficerRouter.get("/verify-email", verifyEmail);

// Notification management routes
OfficerRouter.get("/notifications", authenticateUser, getOfficerNotifications);
OfficerRouter.get("/notifications/stats", authenticateUser, getNotificationStats);
OfficerRouter.patch("/notifications/:notificationId/read", authenticateUser, markNotificationAsRead);
OfficerRouter.post("/system-checks", authenticateUser, adminOnly, triggerSystemChecks);

export default OfficerRouter;

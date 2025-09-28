import express from 'express';
import { CreateOfficer, getInactiveUsers, updateOfficerProfile, uploadOfficerProfilePicture, verifyEmail} from '../controllers/officerController.js'
import { adminOnly, authenticateUser } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const OfficerRouter = express.Router();

const userImageUpload = upload.fields([
    { name: 'profilePicture', maxCount: 1 }
]);

OfficerRouter.post("/",authenticateUser,adminOnly ,userImageUpload, CreateOfficer);
OfficerRouter.patch("/profile", authenticateUser, updateOfficerProfile);
// Configure multer for officer profile picture uploads
const officerImageUpload = upload.fields([
    { name: 'profilePicture', maxCount: 1 }
]);

OfficerRouter.post("/", authenticateUser, adminOnly, officerImageUpload, CreateOfficer);
OfficerRouter.put("/profile", authenticateUser, officerImageUpload, updateOfficerProfile);
OfficerRouter.post("/profile-picture", authenticateUser, officerImageUpload, uploadOfficerProfilePicture);
OfficerRouter.get('/inactive-users', authenticateUser, adminOnly, getInactiveUsers);
OfficerRouter.get("/verify-email", verifyEmail);

export default OfficerRouter;

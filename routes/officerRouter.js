import express from 'express';
import { CreateOfficer, getFullUserReport, getInactiveUsers, getOfficers, getUserStats, updateOfficerProfile} from '../controllers/officerController.js'
import { adminOnly, authenticateUser } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const OfficerRouter = express.Router();

const userImageUpload = upload.fields([
    { name: 'profilePicture', maxCount: 1 }
]);

OfficerRouter.post("/",authenticateUser,adminOnly ,userImageUpload, CreateOfficer);
OfficerRouter.patch("/profile", authenticateUser,userImageUpload, updateOfficerProfile);
OfficerRouter.get('/inactive-users', authenticateUser, adminOnly, getInactiveUsers);
OfficerRouter.get('/user-stats', authenticateUser, adminOnly, getUserStats);
OfficerRouter.get('/full-user-report', authenticateUser, adminOnly, getFullUserReport);
OfficerRouter.get('/:id', authenticateUser, getOfficers);

export default OfficerRouter;

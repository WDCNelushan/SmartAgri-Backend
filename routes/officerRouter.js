import express from 'express';
import { agriOfficerOverview, CreateOfficer, getActiveUsers, getDashboardStats, getFullUserReport, getInactiveUsers, getOfficers, updateOfficerProfile} from '../controllers/officerController.js'
import { adminOnly, agriOfficerOnly, authenticateUser } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const OfficerRouter = express.Router();

const userImageUpload = upload.fields([
    { name: 'profilePicture', maxCount: 1 }
]);

OfficerRouter.post("/",authenticateUser,adminOnly ,userImageUpload, CreateOfficer);
OfficerRouter.patch("/profile", authenticateUser,userImageUpload, updateOfficerProfile);
OfficerRouter.get('/active-users', authenticateUser, adminOnly, getActiveUsers);
OfficerRouter.get('/inactive-users', authenticateUser, adminOnly, getInactiveUsers);
OfficerRouter.get('/dashboard-stats', authenticateUser, adminOnly, getDashboardStats);
OfficerRouter.get('/agriofficerdashboard-stats', authenticateUser, agriOfficerOnly, agriOfficerOverview);
OfficerRouter.get('/full-user-report', authenticateUser, adminOnly, getFullUserReport);
OfficerRouter.get('/:id', authenticateUser, getOfficers);

export default OfficerRouter;

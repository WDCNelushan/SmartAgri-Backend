import express from 'express';
import { CreateOfficer, getInactiveUsers, getOfficers, updateOfficerProfile} from '../controllers/officerController.js'
import { changePassword } from '../controllers/userController.js';
import { adminOnly, authenticateUser } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const OfficerRouter = express.Router();

const userImageUpload = upload.fields([
    { name: 'profilePicture', maxCount: 1 }
]);

OfficerRouter.post("/",authenticateUser,adminOnly ,userImageUpload, CreateOfficer);
OfficerRouter.patch("/profile", authenticateUser, updateOfficerProfile);
OfficerRouter.patch('/change-password', authenticateUser, changePassword);
OfficerRouter.get('/inactive-users', authenticateUser, adminOnly, getInactiveUsers);
OfficerRouter.get('/:id', authenticateUser, getOfficers);

export default OfficerRouter;

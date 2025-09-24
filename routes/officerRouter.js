import express from 'express';
import { CreateOfficer, getInactiveUsers, updateOfficerProfile, verifyEmail} from '../controllers/officerController.js'
import { adminOnly, authenticateUser } from '../middleware/auth.js';

const OfficerRouter = express.Router();

OfficerRouter.post("/",authenticateUser,adminOnly ,CreateOfficer);
OfficerRouter.patch("/profile", authenticateUser, updateOfficerProfile);
OfficerRouter.get('/inactive-users', authenticateUser, adminOnly, getInactiveUsers);
OfficerRouter.get("/verify-email", verifyEmail);

export default OfficerRouter;

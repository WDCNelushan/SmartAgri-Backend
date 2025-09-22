import express from 'express';
import { CreateOfficer, updateOfficerProfile, verifyEmail} from '../controllers/officerController.js'
import { adminOnly, authenticateUser } from '../middleware/auth.js';

const OfficerRouter = express.Router();

OfficerRouter.post("/",authenticateUser,adminOnly ,CreateOfficer);
OfficerRouter.patch("/profile", authenticateUser, updateOfficerProfile);
OfficerRouter.get("/verify-email", verifyEmail);

export default OfficerRouter;

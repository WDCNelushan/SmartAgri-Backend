import express from 'express';
import { CreateOfficer} from '../controllers/officerController.js'
import { adminOnly, authenticateUser } from '../middleware/auth.js';

const OfficerRouter = express.Router();

OfficerRouter.post("/",authenticateUser,adminOnly ,CreateOfficer);

export default OfficerRouter;

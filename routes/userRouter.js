import express from 'express'
import { CreateUser, LoginUser, getUser, getFarmers,  getDrivers} from '../controllers/userController.js'
import { authenticateUser, adminOnly } from '../middleware/auth.js';

const UserRouter = express.Router();

UserRouter.post("/",CreateUser);
UserRouter.post("/login",LoginUser);

//I added these two functions for complete my review management. If there are any conflicts, sry......
UserRouter.get("/farmers", authenticateUser, getFarmers); // Get all farmers
UserRouter.get("/drivers", authenticateUser, getDrivers); // Get all drivers

UserRouter.get("/:id", authenticateUser, getUser); //get user by id
UserRouter.get("/", authenticateUser, adminOnly, getUser); //get all users (admin only)



export default UserRouter;
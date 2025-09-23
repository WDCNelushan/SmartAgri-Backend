import express from 'express'
import { CreateUser, LoginUser, blockUser, deleteUser, forgotPassword, getAvailableDrivers, getPendingFarmers, getUser, getFarmers,  getDrivers, resetPassword, unblockUser, updateFarmerStatus, updateUserProfile, verifyEmail } from '../controllers/userController.js'
import { authenticateUser, adminOnly, agriOfficerOnly, buyerOnly } from '../middleware/auth.js';



const UserRouter = express.Router();

UserRouter.post("/",CreateUser);
UserRouter.post("/login",LoginUser);
UserRouter.get("/farmers", authenticateUser, getFarmers); // Get all farmers
UserRouter.get("/drivers", authenticateUser, getDrivers); // Get all drivers
UserRouter.post("/forgot-password", forgotPassword);
UserRouter.post("/reset-password", resetPassword); 
UserRouter.get("/pending-farmers", authenticateUser, agriOfficerOnly, getPendingFarmers);
UserRouter.get("/:id", authenticateUser, getUser); //get user by id
UserRouter.get("/", authenticateUser, adminOnly, getUser); //get all users (admin only)
UserRouter.patch("/profile", authenticateUser, updateUserProfile);
UserRouter.patch("/verify-email", verifyEmail); 
UserRouter.patch("/:id/status", authenticateUser, agriOfficerOnly, updateFarmerStatus); 
UserRouter.get("/pending-farmers", authenticateUser, agriOfficerOnly, getPendingFarmers);
UserRouter.patch("/:id/block", authenticateUser, adminOnly, blockUser);
UserRouter.patch("/:id/unblock", authenticateUser, adminOnly, unblockUser);
UserRouter.get("/drivers-available", authenticateUser, buyerOnly, getAvailableDrivers);
UserRouter.delete("/:id", authenticateUser, deleteUser);



export default UserRouter;
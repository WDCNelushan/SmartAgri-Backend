import express from 'express'
import { CreateUser, LoginUser, blockUser, forgotPassword, getAvailableDrivers, getPendingFarmers, getUser, getFarmers,  getDrivers, resetPassword, unblockUser, updateFarmerStatus, updateUserProfile, getBlockedUsers, getApprovedFarmersForBuyers, getAvailableDriversForBuyers, changePassword, hasNonDeliveredOrders, deactivateAccount, /*verifyEmail*/ } from '../controllers/userController.js'
import { authenticateUser, adminOnly, agriOfficerOnly, buyerOnly } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const UserRouter = express.Router();


// Configure multer for user registration and profile updates
const userImageUpload = upload.fields([
    { name: 'profilePicture', maxCount: 1 },
    { name: 'farmPictures', maxCount: 10 },
    { name: 'shopPictures', maxCount: 10 },
    { name: 'vehiclePictures', maxCount: 10 }
]);

UserRouter.post("/", userImageUpload, CreateUser);
UserRouter.post("/login",LoginUser);
UserRouter.post('/deactivate-account', authenticateUser, deactivateAccount);
UserRouter.get("/farmers", authenticateUser, getFarmers); // Get all farmers
UserRouter.get("/drivers", authenticateUser, getDrivers); // Get all drivers
UserRouter.post('/forgot-password', forgotPassword);
UserRouter.patch('/reset-password/:token', resetPassword);
UserRouter.get("/pending-farmers", authenticateUser, agriOfficerOnly, getPendingFarmers);
UserRouter.get('/blocked', authenticateUser, adminOnly, getBlockedUsers);
UserRouter.get("/farmers-approved",authenticateUser,buyerOnly,getApprovedFarmersForBuyers);
UserRouter.get("/drivers-available", authenticateUser, buyerOnly, getAvailableDriversForBuyers);
UserRouter.get('/check-deactivation-eligibility', authenticateUser, hasNonDeliveredOrders);
//UserRouter.get("/verify-email", verifyEmail);
UserRouter.get("/:id", authenticateUser, getUser); //get user by id
UserRouter.get("/", authenticateUser, adminOnly, getUser); //get all users (admin only)
UserRouter.patch("/profile", authenticateUser, userImageUpload, updateUserProfile);
UserRouter.patch('/change-password', authenticateUser, changePassword);
UserRouter.patch("/:id/status", authenticateUser, agriOfficerOnly, updateFarmerStatus); 
UserRouter.get("/pending-farmers", authenticateUser, agriOfficerOnly, getPendingFarmers);
UserRouter.patch("/:id/block", authenticateUser, adminOnly, blockUser);
UserRouter.patch("/:id/unblock", authenticateUser, adminOnly, unblockUser);
UserRouter.get("/drivers-available", authenticateUser, buyerOnly, getAvailableDrivers);



export default UserRouter;
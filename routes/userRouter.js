import express from 'express'
import { CreateUser, LoginUser, blockUser, deleteUser, forgotPassword, getAvailableDrivers, getPendingFarmers, getUser, resetPassword, unblockUser, updateFarmerStatus, updateUserProfile, verifyEmail, uploadUserProfilePicture, uploadShopPictures, uploadFarmPictures, uploadVehiclePictures, uploadUserDocuments, deleteUserFiles } from '../controllers/userController.js'
import { authenticateUser, adminOnly, agriOfficerOnly, buyerOnly } from '../middleware/auth.js';
import upload from '../middleware/upload.js';


const UserRouter = express.Router();

UserRouter.post("/",CreateUser);
UserRouter.post("/login",LoginUser);
UserRouter.post("/forgot-password", forgotPassword);
UserRouter.post("/reset-password", resetPassword); 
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

// File upload routes
UserRouter.post("/:userId/upload/profile-picture", authenticateUser, upload.single('profilePicture'), uploadUserProfilePicture);
UserRouter.post("/:userId/upload/shop-pictures", authenticateUser, upload.single('shopPictures'), uploadShopPictures);
UserRouter.post("/:userId/upload/farm-pictures", authenticateUser, upload.single('farmPictures'), uploadFarmPictures);
UserRouter.post("/:userId/upload/vehicle-pictures", authenticateUser, upload.single('vehiclePictures'), uploadVehiclePictures);
UserRouter.post("/:userId/upload/documents", authenticateUser, upload.array('documents', 10), uploadUserDocuments);
UserRouter.delete("/:userId/files", authenticateUser, deleteUserFiles);

export default UserRouter;
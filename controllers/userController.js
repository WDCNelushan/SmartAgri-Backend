import User from "../models/users.js";
import Officer from "../models/officers.js";
import  Order from '../models/order.js';
import  Crop  from '../models/crops.js';
import bcrypt from 'bcrypt';
import crypto from 'crypto'; 
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import mongoose from "mongoose";
import azureUserBlobService from "../services/azureUserBlobService.js";
import { sendApprovalEmail,sendVerificationEmail, sendPasswordResetEmail, sendAccountStatusEmail ,sendDeactivationEmail} from "../services/emailServices.js";
dotenv.config();

//Create user (farmer,buyer,driver)
export async function CreateUser(req, res) {
  try {
    const {
      email,
      name,
      nic,
      phone,
      address,
      district,
      password,
      role,
      shopName,
      licenseNumber,
      vehicleType,
      numberPlate
    } = req.body;

    // Image URLs
    let profilePicUrl = null;
    let farmPicturesUrls = [];
    let shopPicturesUrls = [];
    let vehiclePicturesUrls = [];

    // Upload profile picture if provided
    if (req.files && req.files.profilePicture && req.files.profilePicture[0]) {
      const result = await azureUserBlobService.uploadProfilePicture(req.files.profilePicture[0], 'temp-user');
      profilePicUrl = result.url;
    }

    // Additional file uploads for role-specific requirements

    // Handle image uploads if files are provided
    // Use req.body values as fallback if available
    if (req.body.profilePic) profilePicUrl = req.body.profilePic;
    farmPicturesUrls = req.body.farmPictures || [];
    shopPicturesUrls = req.body.shopPictures || [];
    vehiclePicturesUrls = req.body.vehiclePictures || [];

    // Upload profile picture if file is provided
    if (req.files && req.files.profilePicture && req.files.profilePicture[0]) {
        const uploadResult = await azureUserBlobService.uploadProfilePicture(req.files.profilePicture[0], 'temp-user');
        profilePicUrl = uploadResult.url;
    }

        // Upload role-specific images if files are provided
        if (role === 'farmer' && req.files && req.files.farmPictures) {
            const uploadResults = await azureUserBlobService.uploadFarmPictures(req.files.farmPictures, 'temp-farmer');
            farmPicturesUrls = uploadResults.map(result => result.url);
        }

        if (role === 'buyer' && req.files && req.files.shopPictures) {
            const uploadResults = await azureUserBlobService.uploadShopPictures(req.files.shopPictures, 'temp-buyer');
            shopPicturesUrls = uploadResults.map(result => result.url);
        }

        if (role === 'driver' && req.files && req.files.vehiclePictures) {
            const uploadResults = await azureUserBlobService.uploadVehiclePictures(req.files.vehiclePictures, 'temp-driver');
            vehiclePicturesUrls = uploadResults.map(result => result.url);
        }
    
        // Validate common fields
        if(!email || !name || !nic || !phone || !address || !district || !password || !role){
            return res.status(400).json({
                success: false,
                message: "All common fields are required"
            });
        }
    // Upload farm pictures
    if (role === 'farmer' && req.files && req.files.farmPictures) {
      const results = await azureUserBlobService.uploadFarmPictures(req.files.farmPictures, 'temp-farmer');
      farmPicturesUrls = results.map(r => r.url);
    }

    // Upload shop pictures
    if (role === 'buyer' && req.files && req.files.shopPictures) {
      const results = await azureUserBlobService.uploadShopPictures(req.files.shopPictures, 'temp-buyer');
      shopPicturesUrls = results.map(r => r.url);
    }

    // Handle vehicle pictures for driver
    if (role === 'driver' && req.files && req.files.vehiclePictures) {
      const uploadResults = await azureUserBlobService.uploadVehiclePictures(
        req.files.vehiclePictures,
        'temp-driver'
      );
      vehiclePicturesUrls = uploadResults.map(r => r.url);
    }

    // === Validation Section ===

    // Common field validation
    if (!email || !name || !nic || !phone || !address || !district || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "All common fields are required"
      });
    }

    // Email validation
    const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailFormat.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address"
      });
    }

    // Name validation
    const nameFormat = /^[a-zA-Z\s]+$/;
    if (!nameFormat.test(name)) {
      return res.status(400).json({
        success: false,
        message: "Name can only contain letters and spaces"
      });
    }

    // NIC validation
    const nicFormat = /^[0-9]{9}[vV]$|^[0-9]{12}$/;
    if (!nicFormat.test(nic)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid NIC number"
      });
    }

    // Phone validation
    const phoneFormat = /^07[01245678][0-9]{7}$/;
    if (!phoneFormat.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid phone number"
      });
    }

    // District validation
    const validDistricts = [
      "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
      "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
      "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
      "Badulla", "Monaragala", "Ratnapura", "Kegalle"
    ];
    if (!validDistricts.includes(district)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid district"
      });
    }

    // Role validation
    const validRoles = ['farmer', 'buyer', 'driver'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be farmer, buyer, or driver.'
      });
    }

    // Duplicate check
    const existingUser = await User.findOne({
      $or: [{ email }, { nic }, { phone }]
    });

    if (existingUser) {
      if (existingUser.email === email) {
        return res.status(400).json({ success: false, message: "Email already in use" });
      }
      if (existingUser.nic === nic) {
        return res.status(400).json({ success: false, message: "NIC already registered" });
      }
      if (existingUser.phone === phone) {
        return res.status(400).json({ success: false, message: "Phone number already in use" });
      }
    }

    // Role-specific validations
    if (role === 'buyer') {
      if (!shopName) {
        return res.status(400).json({
          success: false,
          message: "Shop name is required"
        });
      }
      if (!/^[A-Za-z\s]+$/.test(shopName)) {
        return res.status(400).json({
          success: false,
          message: "Shop name can only contain letters and spaces"
        });
      }
    }

    if (role === 'driver') {
      if (!licenseNumber || !/^B\d{7}$/i.test(licenseNumber)) {
        return res.status(400).json({
          success: false,
          message: "License number must be B followed by 7 digits (e.g., B1234567)"
        });
      }

      const existingDriver = await User.findOne({
        'driverDetails.licenseNumber': licenseNumber.toUpperCase()
      });

      if (existingDriver) {
        return res.status(400).json({
          success: false,
          message: "License number already registered"
        });
      }

      // Validate Vehicle Type
      const validVehicleTypes = ['Tuk-Tuk', 'Small Truck', 'Pickup Van', 'Lorry/Truck'];
      if (!validVehicleTypes.includes(vehicleType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid vehicle type. Choose from: Tuk-Tuk, Small Truck, Pickup Van, Lorry/Truck"
        });
      }

      // Validate Number Plate
      const numberPlateFormat = /^[A-Z]{2,3}-\d{4}$/;
      if (!numberPlateFormat.test(numberPlate)) {
        return res.status(400).json({
          success: false,
          message: "Number plate must be in format XX-1234 or XXX-1234 (e.g., AB-1234)"
        });
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ Generate verification token BEFORE saving
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpiry = Date.now() + 86400000; // 24 hours

    // Build user object
    const newUser = new User({
      email,
      name,
      nic,
      phone,
      address,
      district,
      password: hashedPassword,
      profilePic: profilePicUrl,
      role,
      emailVerified: false, // ← Not verified yet
      verificationToken,
      verificationTokenExpiry
    });

    // Add role-specific details
    if (role === 'farmer') {
      newUser.farmerDetails = {
        farmPictures: farmPicturesUrls,
        status: 'pending'
      };
    }

    if (role === 'buyer') {
      newUser.buyerDetails = {
        shopName,
        shopPictures: shopPicturesUrls
      };
    }

    if (role === 'driver') {
      newUser.driverDetails = {
        licenseNumber: licenseNumber.toUpperCase(),
        isAvailable: true,
        vehicleType,
        numberPlate: numberPlate.toUpperCase(),
        vehiclePictures: vehiclePicturesUrls
      };
    }

    // Save user to DB
    await newUser.save();

    // // ✅ Send verification email
    // try {
    //   await sendVerificationEmail(newUser.email, verificationToken, 'user'); // userType = 'user'
    // } catch (emailError) {
    //   //console.error("Failed to send verification email:", emailError.message);
    //   // Don't fail registration — just log warning
    //   // User can resend verification later
    // }

    // Re-upload files with actual user ID (organized storage)
    if (req.files) {
      try {
        const updates = {};

        if (req.files.profilePicture && req.files.profilePicture[0]) {
          const result = await azureUserBlobService.uploadProfilePicture(req.files.profilePicture[0], newUser._id);
          updates.profilePic = result.url;
        }

        if (role === 'farmer' && req.files.farmPictures) {
          const results = await azureUserBlobService.uploadFarmPictures(req.files.farmPictures, newUser._id);
          updates['farmerDetails.farmPictures'] = results.map(r => r.url);
        }

        if (role === 'buyer' && req.files.shopPictures) {
          const results = await azureUserBlobService.uploadShopPictures(req.files.shopPictures, newUser._id);
          updates['buyerDetails.shopPictures'] = results.map(r => r.url);
        }

        if (role === 'driver' && req.files.vehiclePictures) {
          const results = await azureUserBlobService.uploadVehiclePictures(req.files.vehiclePictures, newUser._id);
          updates['driverDetails.vehiclePictures'] = results.map(r => r.url);
        }

        if (Object.keys(updates).length > 0) {
          await User.findByIdAndUpdate(newUser._id, updates);
        }

        // Cleanup temporary uploads
        await cleanupTempFiles(
          profilePicUrl,
          farmPicturesUrls,
          shopPicturesUrls,
          vehiclePicturesUrls,
          updates
        );
      } catch (fileUploadError) {
        console.warn("Error during file re-upload:", fileUploadError.message);
      }
    }

    // After successful user creation, re-upload images with actual user ID for better organization
        if (req.files) {
            try {
                let updatedProfilePic = newUser.profilePic;
                let updatedFarmPictures = newUser.farmerDetails?.farmPictures || [];
                let updatedShopPictures = newUser.buyerDetails?.shopPictures || [];
                let updatedVehiclePictures = newUser.driverDetails?.vehicles[0]?.vehiclePictures || [];

                // Re-upload profile picture with actual user ID
                if (req.files.profilePicture && req.files.profilePicture[0]) {
                    const uploadResult = await azureUserBlobService.uploadProfilePicture(req.files.profilePicture[0], newUser._id);
                    updatedProfilePic = uploadResult.url;
                }

                // Re-upload role-specific images with actual user ID
                if (role === 'farmer' && req.files.farmPictures) {
                    const uploadResults = await azureUserBlobService.uploadFarmPictures(req.files.farmPictures, newUser._id);
                    updatedFarmPictures = uploadResults.map(result => result.url);
                }

                if (role === 'buyer' && req.files.shopPictures) {
                    const uploadResults = await azureUserBlobService.uploadShopPictures(req.files.shopPictures, newUser._id);
                    updatedShopPictures = uploadResults.map(result => result.url);
                }

                if (role === 'driver' && req.files.vehiclePictures) {
                    const uploadResults = await azureUserBlobService.uploadVehiclePictures(req.files.vehiclePictures, newUser._id);
                    updatedVehiclePictures = uploadResults.map(result => result.url);
                }

                // Update user with new URLs (with proper user ID in path)
                const updateData = { profilePic: updatedProfilePic };
                if (role === 'farmer') {
                    updateData['farmerDetails.farmPictures'] = updatedFarmPictures;
                }
                if (role === 'buyer') {
                    updateData['buyerDetails.shopPictures'] = updatedShopPictures;
                }
                if (role === 'driver') {
                    updateData['driverDetails.vehicles.0.vehiclePictures'] = updatedVehiclePictures;
                }

                await User.findByIdAndUpdate(newUser._id, updateData);

                // Clean up temporary uploaded files
                try {
                    if (profilePicUrl && profilePicUrl !== updatedProfilePic) {
                        const tempBlobName = azureUserBlobService.extractBlobNameFromUrl(profilePicUrl);
                        await azureUserBlobService.deleteFile(tempBlobName);
                    }
                    
                    if (role === 'farmer' && farmPicturesUrls.length > 0) {
                        const tempBlobNames = farmPicturesUrls.filter(url => !updatedFarmPictures.includes(url))
                            .map(url => azureUserBlobService.extractBlobNameFromUrl(url));
                        if (tempBlobNames.length > 0) {
                            await azureUserBlobService.deleteMultipleFiles(tempBlobNames);
                        }
                    }

                    if (role === 'buyer' && shopPicturesUrls.length > 0) {
                        const tempBlobNames = shopPicturesUrls.filter(url => !updatedShopPictures.includes(url))
                            .map(url => azureUserBlobService.extractBlobNameFromUrl(url));
                        if (tempBlobNames.length > 0) {
                            await azureUserBlobService.deleteMultipleFiles(tempBlobNames);
                        }
                    }

                    if (role === 'driver' && vehiclePicturesUrls.length > 0) {
                        const tempBlobNames = vehiclePicturesUrls.filter(url => !updatedVehiclePictures.includes(url))
                            .map(url => azureUserBlobService.extractBlobNameFromUrl(url));
                        if (tempBlobNames.length > 0) {
                            await azureUserBlobService.deleteMultipleFiles(tempBlobNames);
                        }
                    }
                } catch (cleanupError) {
                    console.warn("Failed to clean up temporary files:", cleanupError.message);
                }

            } catch (reuploadError) {
                console.warn("Failed to re-upload images with user ID:", reuploadError.message);
            }
        }

    // Final response
    res.status(201).json({
      success: true,
      message: "User created successfully. Please check your email to verify your account.",
      user: {
        id: newUser._id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
        district: newUser.district,
        emailVerified: newUser.emailVerified
      }
    });

  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({
      success: false,
      message: "User registration failed",
      error: error.message
    });
  }
}

// Helper: Clean up temp uploaded files
async function cleanupTempFiles(profileUrl, farmUrls, shopUrls, vehicleUrls, updatedData) {
  try {
    // Use already imported azureUserBlobService
    const deleteFileIfExists = async (url, updatedUrls) => {
      if (url && (!updatedUrls || !updatedUrls.includes(url))) {
        const blobName = azureUserBlobService.extractBlobNameFromUrl(url);
        await azureUserBlobService.deleteFile(blobName);
      }
    };

    await deleteFileIfExists(profileUrl, updatedData?.profilePic ? [updatedData.profilePic] : null);
    for (const url of farmUrls) {
      await deleteFileIfExists(url, updatedData?.['farmerDetails.farmPictures']);
    }
    for (const url of shopUrls) {
      await deleteFileIfExists(url, updatedData?.['buyerDetails.shopPictures']);
    }
    for (const url of vehicleUrls) {
      await deleteFileIfExists(url, updatedData?.['driverDetails.vehiclePictures']);
    }
  } catch (err) {
    console.warn("Cleanup failed:", err.message);
  }
}

// Login User
export async function LoginUser(req, res) {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required"
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: "Password is required"
      });
    }

    // Validate email format
    const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailFormat.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address"
      });
    }

    let loginUser = null;
    let role = '';

    // Try finding user in User collection (farmer, buyer, driver)
    loginUser = await User.findOne({ email }).select("+password");
    if (loginUser) {
      role = loginUser.role;
    }

    // If not found, try Officer collection (agriOfficer, admin)
    if (!loginUser) {
      loginUser = await Officer.findOne({ email }).select("+password");
      if (loginUser) {
        role = loginUser.role;
      }
    }

    // Check if user exists
    if (!loginUser) {
      return res.status(400).json({
        success: false,
        message: "User not found"
      });
    }

    // // Check if email is verified
    // if (!loginUser.emailVerified) {
    //   return res.status(403).json({
    //     success: false,
    //     message: "Please verify your email before logging in."
    //   });
    // }

    // Verify password
    const isPasswordCorrect = await bcrypt.compare(password, loginUser.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({
        success: false,
        message: "Invalid Password"
      });
    }

    // Block if account is deactivated
    if (loginUser.isDeactivated) {
      return res.status(403).json({
        success: false,
        message: "This account has been deactivated"
      });
    }

    // Check if account is blocked
    if (loginUser.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Account is blocked. Please contact the administrator."
      });
    }

    // Prevent farmers with 'pending' status from logging in
    if (loginUser.role === "farmer" && loginUser.farmerDetails?.status === "pending") {
      return res.status(403).json({
        success: false,
        message: "Your account is pending approval. Please wait for Agri Officer's verification."
      });
    }

    //  Update last login timestamp
    loginUser.lastLogin = new Date();
    await loginUser.save(); // Save updated login time

    // Generate JWT Token
    const token = jwt.sign(
      {
        id: loginUser._id,
        email: loginUser.email,
        role
      },
      process.env.SECRET,
      { expiresIn: '1d' }
    );

    // Send success response
    res.status(200).json({
      success: true,
      message: "User logged in successfully",
      token,
      user: {
        id: loginUser._id,
        email: loginUser.email,
        name: loginUser.name,
        role,
        district: loginUser.district,
        lastLogin: loginUser.lastLogin
      }
    });

  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({
      success: false,
      message: "Login failed due to server error",
      error: error.message
    });
  }
}

//Forgot Password
// Generate random token
const generateToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// POST /api/auth/forgot-password
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate input
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required"
      });
    }

    // Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // Find user in both collections
    let user = await User.findOne({ email: normalizedEmail });
    let isOfficer = false;

    if (!user) {
      user = await Officer.findOne({ email: normalizedEmail });
      isOfficer = true;
    }

    if (!user) {
      // Return generic message to prevent email enumeration (security best practice)
      return res.status(200).json({
        success: true,
        message: "If your email is registered, you will receive a reset link."
      });
    }

    // Generate reset token
    const resetToken = generateToken();
    const resetTokenExpiry = Date.now() + 3600000; // 1 hour

    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = resetTokenExpiry;
    await user.save();

    // Send branded password reset email using emailService
  // await sendPasswordResetEmail(normalizedEmail, resetToken);

    return res.status(200).json({
      success: true,
      message: "If your email is registered, you will receive a reset link."
    });

  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not process request"
    });
  }
};

//Reset Password
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    // Validate input
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long"
      });
    }

    // Find user by token
    let user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    let isOfficer = false;

    if (!user) {
      user = await Officer.findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: Date.now() }
      });
      isOfficer = true;
    }

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset link"
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password and clear token
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully!"
    });

  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reset password"
    });
  }
};

//get user 
export async function getUser(req, res) {
    try {
        const {id} = req.params;
        const requestUser = req.user; //from authenticate middleware

    //get a specific user by Id
    if(id){
      //validate objectId
      if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(400).json({
          success: false,
          message: "Invalid user Id"
        });
      }

      //Try to find farmer, buyer or driver
      let user = await User.findById(id).select("-password");
      if(user){
        //User can view their own profile
        if(user._id.toString() === requestUser.id){
          return res.status(200).json({
            success: true,
            user
          });
        }

        //Admin can view any profile
        if(requestUser.role === "admin"){
          return res.status(200).json({
            success: true,
            user
          });
        }

        //Agri Officer can view only pending farmers in their district.
        if(requestUser.role === "agriOfficer"){
          if(user.role === "farmer" && user.farmerDetails.status === "pending" && user.district === requestUser.district){
            return res.status(200).json({
              success: true,
              user
            });
          }else{
            return res.status(403).json({
              success: false,
              message: "You can only view pending farmers in your district"
            });
          }
        }

        //Buyer can view farmer and driver profiles
        if(requestUser.role === "buyer"){
          if(user.role === "farmer" || user.role === "driver"){
            return res.status(200).json({
              success: true,
              user
            });
          }else{
            return res.status(403).json({
              success: false,
              message: "You can only view farmer and driver profiles"
            });
          }
        }

        //Driver or farmer can only view their own profile
        if(requestUser.role === "driver" || requestUser.role === "farmer"){
          if(user._id.toString() === requestUser.id){
            return res.status(200).json({    //Allow to view their one profile 
              success: true,
              user
            });
          }else{  //Dent to view someone else profile
            return res.status(403).json({
              success: false,
              message: "You can only view your own profile"
            });
          }
        }

        return res.status(403).json({
          success: false,
          message: "Access denied"
        });
      }

      //Try to find agri officer or admin
      const officer = await Officer.findById(id).select("-password");
      if(officer){
        //Admin can view any agri officer or admin profile
        if(requestUser.role === "admin"){
          return res.status(200).json({
            success: true,
            user: officer
          });
        }

        //Agri officer can view their own profile
        if(requestUser.role === "agriOfficer"){
          if(officer._id.toString() === requestUser.id){
            return res.status(200).json({
              success: true,
              user: officer
            });
          }
        }

        //Deny all other access to officer profiles
        return res.status(403).json({
          success: false,
          message: "You do not have permission to view this profile"
        });
      }

      //If user is not found
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    //If ID is not provided, return based on role
    //only Admin can get all users (including agri officers and admins)
    if(requestUser.role !== 'admin'){
      return res.status(403).json({
        success: false,
        message: "Only admin can view all users"
      });
    }

    const users = await User.find().select("-password");
    const officers = await Officer.find().select("-password");

    return res.status(200).json({
      success: true,
      count: users.length + officers.length,
      users,
      officers
    });

    }catch (error){
        console.log("Error in GetUser:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get user",
            error: error.message
        });
    }
}

//Display pending farmers
export async function getPendingFarmers (req, res) {
    try {
        const agriOfficer = await Officer.findById(req.user.id);
        if (!agriOfficer || agriOfficer.role !== "agriOfficer") {
            return res.status(404).json({
                success: false,
                message: "Agri officer not found"
            });
        }

        const pendingFarmers = await User.find({
            role: 'farmer',
            'farmerDetails.status': 'pending',
            district: agriOfficer.district
        }).select("-password");

        return res.status(200).json({
            success: true,
            count: pendingFarmers.length,
            farmers: pendingFarmers
        });
    } catch (error) {
        console.log("Error in GetPendingFarmers:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get pending farmers",
            error: error.message
        });
    }
}

// Update User profile
export async function updateUserProfile(req, res) {
    try {
        const user = await User.findById(req.user.id).select("+password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const {
            name,
            nic,
            phone,
            address,
            district,
            shopName,
            licenseNumber,
            vehicleType,
            numberPlate
        } = req.body;

        // === IMAGE UPLOADS (using azureUserBlobService, similar to CreateUser) ===
        let profilePicUrl = user.profilePic;
        let farmPicturesUrls = user.farmerDetails?.farmPictures || [];
        let shopPicturesUrls = user.buyerDetails?.shopPictures || [];
        let vehiclePicturesUrls = user.driverDetails?.vehiclePictures || [];

        // Profile picture
        if (req.files && req.files.profilePicture && req.files.profilePicture[0]) {
            const result = await azureUserBlobService.uploadProfilePicture(req.files.profilePicture[0], user._id);
            profilePicUrl = result.url;
        }

        // Farm pictures
        if (user.role === 'farmer' && req.files && req.files.farmPictures) {
            const results = await azureUserBlobService.uploadFarmPictures(req.files.farmPictures, user._id);
            farmPicturesUrls = results.map(r => r.url);
        }

        // Shop pictures
        if (user.role === 'buyer' && req.files && req.files.shopPictures) {
            const results = await azureUserBlobService.uploadShopPictures(req.files.shopPictures, user._id);
            shopPicturesUrls = results.map(r => r.url);
        }

        // Vehicle pictures
        if (user.role === 'driver' && req.files && req.files.vehiclePictures) {
            const results = await azureUserBlobService.uploadVehiclePictures(req.files.vehiclePictures, user._id);
            vehiclePicturesUrls = results.map(r => r.url);
        }

        // === BLOCK DISALLOWED UPDATES ===
        if (req.body.email || req.body.role) {
            return res.status(400).json({
                success: false,
                message: "Email and Role cannot be updated"
            });
        }

        // === ALLOW ADDRESS/DISTRICT UPDATE ONLY FOR NON-FARMERS ===
        if (user.role !== 'farmer') {
            if (address) user.address = address;
            if (district) {
                const validDistricts = [
                    "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
                    "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
                    "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
                    "Badulla", "Monaragala", "Ratnapura", "Kegalle"
                ];
                if (!validDistricts.includes(district)) {
                    return res.status(400).json({
                        success: false,
                        message: "Please provide a valid district"
                    });
                }
                user.district = district;
            }
        } else {
            if (address !== undefined || district !== undefined) {
                return res.status(403).json({
                    success: false,
                    message: "Farmers are not allowed to update address or district"
                });
            }
        }

        // Name
        if (name) {
            const nameFormat = /^[a-zA-Z\s]+$/;
            if (!nameFormat.test(name)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid name"
                });
            }
            user.name = name;
        }

        // NIC
        if (nic) {
            const nicFormat = /^[0-9]{9}[vV]$|^[0-9]{12}$/;
            if (!nicFormat.test(nic)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid NIC number"
                });
            }
            const existingUser = await User.findOne({ nic, _id: { $ne: user._id } });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "NIC is already in use by another user"
                });
            }
            user.nic = nic;
        }

        // Phone
        if (phone) {
            const phoneFormat = /^07[01245678][0-9]{7}$/;
            if (!phoneFormat.test(phone)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid phone number"
                });
            }
            const existingUser = await User.findOne({ phone, _id: { $ne: user._id } });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "Phone number is already in use by another user"
                });
            }
            user.phone = phone;
        }

        // Profile picture
        if (profilePicUrl) user.profilePic = profilePicUrl;

        // === FARMER: Update Farm Pictures ===
        if (user.role === "farmer" && farmPicturesUrls) {
            user.farmerDetails.farmPictures = farmPicturesUrls;
        }

        // === BUYER: Update Shop Details ===
        if (user.role === "buyer") {
            if (shopName) {
                const shopNameFormat = /^[A-Za-z\s]+$/;
                if (!shopNameFormat.test(shopName)) {
                    return res.status(400).json({
                        success: false,
                        message: "Shop name can only contain letters and spaces"
                    });
                }
                user.buyerDetails.shopName = shopName;
            }
            if (shopPicturesUrls) {
                user.buyerDetails.shopPictures = shopPicturesUrls;
            }
        }

    // === DRIVER: Update Driver Details (single vehicle + availability) ===
    if (user.role === "driver") {
      if (licenseNumber) {
        const licenseFormat = /^B\d{7}$/i;
        if (!licenseFormat.test(licenseNumber)) {
          return res.status(400).json({
            success: false,
            message: "License number must be B followed by 7 digits (e.g., B1234567)"
          });
        }
        const existingUser = await User.findOne({
          'driverDetails.licenseNumber': licenseNumber.toUpperCase(),
          _id: { $ne: user._id }
        });
        if (existingUser) {
          return res.status(400).json({
            success: false,
            message: "License number is already registered"
          });
        }
        user.driverDetails.licenseNumber = licenseNumber.toUpperCase();
      }
      if (vehicleType) {
        const validVehicleTypes = ['Tuk-Tuk', 'Small Truck', 'Pickup Van', 'Lorry/Truck'];
        if (!validVehicleTypes.includes(vehicleType)) {
          return res.status(400).json({
            success: false,
            message: "Invalid vehicle type. Choose from: Tuk-Tuk, Small Truck, Pickup Van, Lorry/Truck"
          });
        }
        user.driverDetails.vehicleType = vehicleType;
      }
      if (numberPlate) {
        const numberPlateFormat = /^[A-Z]{2,3}-\d{4}$/;
        if (!numberPlateFormat.test(numberPlate)) {
          return res.status(400).json({
            success: false,
            message: "Number plate must be in format XX-1234 or XXX-1234 (e.g., AB-1234)"
          });
        }
        user.driverDetails.numberPlate = numberPlate.toUpperCase();
      }
      if (vehiclePicturesUrls) {
        user.driverDetails.vehiclePictures = vehiclePicturesUrls;
      }

      if (req.body.isAvailable !== undefined) {
        if (req.body.isAvailable === 'true' || req.body.isAvailable === 'false') {
          user.driverDetails.isAvailable = req.body.isAvailable === 'true';
        } else {
          return res.status(400).json({
            success: false,
            message: "isAvailable must be 'true' or 'false'"
          });
        }
      }
    }

        // === SAVE UPDATED USER ===
        const updatedUser = await user.save();

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: {
                id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
                role: updatedUser.role,
                nic: updatedUser.nic,
                phone: updatedUser.phone,
                address: updatedUser.address,
                district: updatedUser.district,
                profilePic: updatedUser.profilePic,
                buyerDetails: updatedUser.buyerDetails,
                driverDetails: updatedUser.driverDetails,
                farmerDetails: updatedUser.farmerDetails
            }
        });

    } catch (error) {
        console.error("Error in UpdateUserProfile:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update profile",
            error: error.message
        });
    }
}

// //verify email
// export  async function verifyEmail(req, res) {
//   try {
//     const { token } = req.query;

//     if (!token) {
//       return res.status(400).json({
//         success: false,
//         message: "Verification token is required"
//       });
//     }

//     // Find user by token
//     let user = await User.findOne({
//       verificationToken: token,
//       verificationTokenExpiry: { $gt: Date.now() }
//     });

//     let isOfficer = false;

//     if (!user) {
//       user = await Officer.findOne({
//         verificationToken: token,
//         verificationTokenExpiry: { $gt: Date.now() }
//       });
//       isOfficer = true;
//     }

//     if (!user) {
//       return res.status(400).json({
//         success: false,
//         //message: "Invalid or expired verification link"
//       });
//     }

//     // Mark as verified
//     user.emailVerified = true;
//     user.verificationToken = undefined;
//     user.verificationTokenExpiry = undefined;
//     await user.save();

//     return res.status(200).json({
//       success: true,
//       message: "Email verified successfully! You can now log in."
//     });

//   } catch (error) {
//     console.error("Email verification error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Could not verify email"
//     });
//   }
// };

//Update farmer status
export async function updateFarmerStatus(req, res) {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const agriOfficer = await Officer.findById(req.user.id);

        //Check if requester is an agri officer
        if (!agriOfficer || agriOfficer.role !== "agriOfficer") {
            return res.status(404).json({
                success: false,
                message: "Only agri officer can verify farmers"
            });
        }

        //Validate status
        const validStatuses = ['approved', 'rejected'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be 'approved' or 'rejected'"
            });
        }

        //Find farmer
        const farmer = await User.findById(id);
        if (!farmer) {
            return res.status(404).json({
                success: false,
                message: "Farmer not found"
            });
        }

        //Check if farmer is still pending
        if(farmer.farmerDetails.status !== 'pending'){
            return res.status(400).json({
                success: false,
                message: `Farmer is already ${farmer.farmerDetails.status}`
            });
        }

        //Check if farmer is in same district
        if (farmer.district !== agriOfficer.district) {
            return res.status(403).json({
                success: false,
                message: `You can only verify farmers in your district (${agriOfficer.district})`
            });
        }

        //Update status
        farmer.farmerDetails.status = status;
        await farmer.save();

        // Send approval email if approved
        // if (status === 'approved') {
        //     await sendApprovalEmail(farmer.email, farmer.name);
        // }

        res.status(200).json({
            success: true,
            message: "Farmer status updated successfully"
        });

    } catch (error) {
        console.log("Error in updateFarmerStatus:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update farmer status",
            error: error.message
        });
    }
}

// Block users by admin
export async function blockUser(req, res) {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    let user = null;
    let isOfficerCollection = false;

    // Try User collection first
    user = await User.findById(id);
    if (!user) {
      // If not found, try Officer collection
      user = await Officer.findById(id);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found"
        });
      }
      isOfficerCollection = true;
    }

    // Prevent self-block
    if (user._id.equals(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot block your own account"
      });
    }

    // Prevent blocking another admin
    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: "Admin cannot block another admin"
      });
    }

    // Apply blocking
    user.isBlocked = true;
    await user.save();

    // Send email notification
    // try {
    //   await sendAccountStatusEmail(user.email, 'blocked', user.role);
    // } catch (emailError) {
    //   console.warn(`Failed to send block email to ${user.email}:`, emailError.message);
    //   // Continue execution — don't fail API just because of email
    // }

    res.status(200).json({
      success: true,
      message: `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} blocked successfully`
    });

  } catch (error) {
    console.error("Error in blockUser:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to block user",
      error: error.message
    });
  }
}

//Unblock user by admin
export async function unblockUser(req, res) {
  try {
    const { id } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    // Get requester (could be User or Officer)
    let requester = await User.findById(req.user.id);
    let isRequesterOfficer = false;

    if (!requester) {
      requester = await Officer.findById(req.user.id);
      isRequesterOfficer = true;
    }

    if (!requester) {
      return res.status(404).json({
        success: false,
        message: "Requester not found"
      });
    }

    // Ensure requester is admin
    if (requester.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin can unblock users"
      });
    }

    // Try to find target user in both collections
    let targetUser = await User.findById(id);
    let isTargetOfficer = false;

    if (!targetUser) {
      targetUser = await Officer.findById(id);
      isTargetOfficer = true;
    }

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Unblock user
    targetUser.isBlocked = false;
    await targetUser.save();

    //  // Send email notification
    // try {
    //   await sendAccountStatusEmail(targetUser.email, 'unblocked', targetUser.role);
    // } catch (emailError) {
    //   console.warn(`Failed to send unblock email to ${targetUser.email}:`, emailError.message);
    // }

    return res.status(200).json({
      success: true,
      message: "User unblocked successfully"
    });

  } catch (error) {
    console.error("Error in unblockUser:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to unblock user",
      error: error.message
    });
  }
}
//I added these two functions for complete my review management. If there are any conflicts, sry......
//Do not dare to delete.... -_-

// Get all farmers
export async function getFarmers(req, res) {
    try {
        // const requestUser = req.user; // from authenticate middleware
        
        // Check if user has permission to view farmers
        // if (requestUser.role !== "admin" && requestUser.role !== "buyer" && requestUser.role !== "agriOfficer") {
        //     return res.status(403).json({
        //         success: false,
        //         message: "You do not have permission to view farmers"
        //     });
        // }

        // Find all farmers
        let farmers = await User.find({ role: "farmer" }).select("-password");
        
        // If user is an agri officer, only show pending farmers in their district
        // if (requestUser.role === "agriOfficer") {
        //     farmers = farmers.filter(farmer => 
        //         farmer.farmerDetails?.status === "pending" && 
        //         farmer.district === requestUser.district
        //     );
        // }

        return res.status(200).json({
            success: true,
            count: farmers.length,
            farmers: farmers
        });

    } catch (error) {
        console.log("Error in getFarmers:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get farmers",
        });
    }
}

//Get available drivers
export async function getAvailableDrivers(req, res) {
    try {
        //Only buyers can access this
        if (req.user.role !== "buyer") {
            return res.status(403).json({
                success: false,
                message: "Only buyers"
            });
        }

        const drivers = await User.find({ role: 'driver', 'driverDetails.isAvailable': true , isDeactivated: { $ne: true }}).select('-password');
        res.status(200).json({
            success: true,
            count: drivers.length,
            drivers
        });
    } catch (error) {
        console.log("Error in getAvailableDrivers:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get available drivers",

            error: error.message
        });
    }
}


// Get all drivers
export async function getDrivers(req, res) {
    try {
        // const requestUser = req.user; // from authenticate middleware
        
        // Check if user has permission to view drivers
        // if (requestUser.role !== "admin" && requestUser.role !== "buyer") {
        //     return res.status(403).json({
        //         success: false,
        //         message: "You do not have permission to view drivers"
        //     });
        // }

        // Find all drivers
        const drivers = await User.find({ role: "driver" }).select("-password");

        return res.status(200).json({
            success: true,
            count: drivers.length,
            drivers: drivers
        });

    } catch (error) {
        console.log("Error in getDrivers:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get drivers",
            error: error.message
        });
    }
}

// Check if farmer has non-delivered orders
export async function hasNonDeliveredOrders(req, res) {
  try {
    const userId = req.user.id;

    // Try to find user in User collection first
    let user = await User.findById(userId);
    let isOfficer = false;

    if (!user) {
      // If not found, check Officer collection
      user = await Officer.findById(userId);
      isOfficer = true;
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Only farmers need order checks
    if (user.role !== 'farmer') {
      return res.json({ 
        success: true, 
        canDeactivate: true 
      });
    }

    // Find all crops by this farmer
    const crops = await Crop.find({ farmerId: userId }).select('cropID').lean();
    const cropIds = crops.map(c => c.cropID);

    if (cropIds.length === 0) {
      return res.json({ 
        success: true, 
        canDeactivate: true 
      });
    }

    // Check for any order with these crop IDs that is NOT delivered
    const nonDeliveredOrder = await Order.findOne({
      'orderedItems.cropId': { $in: cropIds },
      deliveryStatus: { $ne: 'delivered' }
    });

    const hasPending = !!nonDeliveredOrder;

    return res.json({
      success: true,
      canDeactivate: !hasPending,
      message: hasPending 
        ? "Cannot deactivate: You have undelivered orders." 
        : "You can safely deactivate your account."
    });
  } catch (error) {
    console.error("Error checking non-delivered orders:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify order status"
    });
  }
}

// Deactivate own account
export async function deactivateAccount(req, res) {
  try {
    const userId = req.user.id;

    // Try to find user in both collections
    let user = await User.findById(userId);
    let isOfficer = false;
    let UserModel = User;

    if (!user) {
      user = await Officer.findById(userId);
      isOfficer = true;
      UserModel = Officer;
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Block admin from self-deactivation
    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: "Admin cannot deactivate their account"
      });
    }

    // For farmers: check if ALL orders are delivered
    if (user.role === 'farmer') {
      // Get all crop IDs associated with this farmer
      const crops = await Crop.find({ farmerId: userId }).select('cropID').lean();
      const cropIds = crops.map(c => c.cropID);

      if (cropIds.length > 0) {
        const nonDeliveredOrder = await Order.findOne({
          'orderedItems.cropId': { $in: cropIds },
          deliveryStatus: { $ne: 'delivered' }
        });

        if (nonDeliveredOrder) {
          return res.status(400).json({
            success: false,
            message: `Cannot deactivate: One or more orders are still being delivered.`
          });
        }
      }
    }

    // Mark as deactivated
    user.isDeactivated = true;
    user.deactivatedAt = new Date();
    await user.save();

    // Send Deactivation Confirmation Email using centralized service
    try {
      await sendDeactivationEmail(user.email, user.name, user.role);
    } catch (emailError) {
      console.warn("Failed to send deactivation email:", emailError.message);
      // Don't fail the request if email fails
    }

    return res.json({
      success: true,
      message: "Your account has been deactivated successfully."
    });
  } catch (error) {
    console.error("Deactivation error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to deactivate account"
    });
  }
}
export async function getBlockedUsers(req, res) {
  try {
    const users = await User.find({ isBlocked: true, isDeactivated: { $ne: true } }).select('-password');
    const officers = await Officer.find({ isBlocked: true, isDeactivated: { $ne: true } }).select('-password');

    res.json({ success: true, users, officers });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
}


// Get all approved farmers for buyers
export async function getApprovedFarmersForBuyers(req, res) {
    try {
        // Only buyers can access this endpoint
        if (req.user.role !== "buyer") {
            return res.status(403).json({
                success: false,
                message: "Only buyers can view approved farmers"
            });
        }

        // Find all farmers with status 'approved'
        const farmers = await User.find({
            role: "farmer",
            "farmerDetails.status": "approved",
             isDeactivated: { $ne: true },
             isBlocked: { $ne: true }
        }).select("-password");

        return res.status(200).json({
            success: true,
            count: farmers.length,
            farmers
        });
    } catch (error) {
        console.error("Error in getApprovedFarmersForBuyers:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get approved farmers",
            error: error.message
        });
    }
}

// Get all available drivers for buyers
export async function getAvailableDriversForBuyers(req, res) {
    try {
        // Only buyers can access this endpoint
        if (req.user.role !== "buyer") {
            return res.status(403).json({
                success: false,
                message: "Only buyers can view available drivers"
            });
        }

        // Find all drivers with isAvailable true
        const drivers = await User.find({
            role: "driver",
            "driverDetails.isAvailable": true,
            isDeactivated: { $ne: true },
            isBlocked: { $ne: true }
        }).select("-password");

        return res.status(200).json({
            success: true,
            count: drivers.length,
            drivers
        });
    } catch (error) {
        console.error("Error in getAvailableDriversForBuyers:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get available drivers",
            error: error.message
        });
    }
}

//Change Password 
export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
    const role = req.user.role;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current and new passwords are required"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long"
      });
    }

    let user;
    let isOfficer = false;

    // Fetch user based on role
    if (['farmer', 'buyer', 'driver'].includes(role)) {
      user = await User.findById(userId).select('+password');
    } else if (['agriOfficer', 'admin'].includes(role)) {
      user = await Officer.findById(userId).select('+password');
      isOfficer = true;
    } else {
      return res.status(403).json({
        success: false,
        message: "Invalid role"
      });
    }

    // User not found
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Ensure password exists
    if (!user.password || user.password === '') {
      console.error(`Password missing for user ID: ${userId}`);
      return res.status(500).json({
        success: false,
        message: "Account error: Password not set. Contact admin."
      });
    }

    
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    user.password = hashedPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully"
    });

  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to change password",
      error: error.message
    });
  }
}
//Approve farmer account deletion

//Deactivate inactive user accounts by admin (last 2 years )


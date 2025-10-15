import User from "../models/users.js";
import Officer from "../models/officers.js";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import mongoose from "mongoose";
import azureUserBlobService from "../services/azureUserBlobService.js";
import NotificationService from "../services/notificationService.js";
dotenv.config();

//Register a new user(Farmer,Buyer,Driver)
export async function CreateUser(req,res){

    try{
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
            shopPictures,
            farmPictures,
            licenseNumber,
            vehicleType,
            numberPlate,
            vehiclePictures
        } = req.body;

        // Handle image uploads if files are provided
        let profilePicUrl = req.body.profilePic;
        let farmPicturesUrls = farmPictures || [];
        let shopPicturesUrls = shopPictures || [];
        let vehiclePicturesUrls = vehiclePictures || [];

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

        //Email validation
        const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if(!emailFormat.test(email)){
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address"
            });
        }

        //name validation
        const nameFormat = /^[a-zA-Z\s]+$/;
        if(!nameFormat.test(name)){
            return res.status(400).json({
                success: false,
                message: "Name can only contain letters and spaces"
            });
        }

        //NIC validation
        const nicFormat = /^[0-9]{9}[vV]$|^[0-9]{12}$/;
        if(!nicFormat.test(nic)){
            return res.status(400).json({
                success: false,
                message: "Please provide a valid NIC number"
            });
        }

        //Phone validation
        const phoneFormat = /^07[01245678][0-9]{7}$/;
        if(!phoneFormat.test(phone)){
            return res.status(400).json({
                success: false,
                message: "Please provide a valid phone number"
            });
        }

        //District validation
        const validDistricts = ["Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
        "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
        "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
        "Badulla", "Monaragala", "Ratnapura", "Kegalle"];

        if(!validDistricts.includes(district)){
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid district"
                });
        }

        // Validate role
        const validRoles = ['farmer','buyer','driver'];
        if(!validRoles.includes(role)){
            return res.status(400).json({
                success: false,
                message: 'Invalid role. Role must be "farmer", "buyer", or "driver".'
            });
        }

        // Check for duplicates
        const existingUser = await User.findOne({
            $or: [
                {email : email},
                {nic : nic},
                {phone : phone}]
        });

        if(existingUser){
            if(existingUser.email === email){
                return res.status(400).json({
                    success: false,
                    message: "Email already in use"
                });
            }

            if(existingUser.nic === nic){
                return res.status(400).json({
                    message: "NIC already registered"
                });
            }

            if(existingUser.phone === phone){
                return res.status(400).json({
                    message: "Phone number already in use"
                });
            }
        }

        //Prepare role-specific data
        let roleDetails = {};

        if(role === 'farmer'){
            roleDetails.farmerDetails = {
                farmPictures : farmPicturesUrls,
                status : 'pending'
            };
        }

        if(role === 'buyer'){
            if(!shopName){
                return res.status(400).json({
                    success: false,
                    message: "Shop name is required"
                });
            }

            const shopNameFormat = /^[A-Za-z\s]+$/;
            if(!shopNameFormat.test(shopName)){
                return res.status(400).json({
                    success: false,
                    message: "Shop name can only contain letters and spaces"
                });
            }

            roleDetails.buyerDetails = {
                shopName,
                shopPictures: shopPicturesUrls
            };
        }

        if (role === 'driver') {
            if (!licenseNumber || !vehicleType || !numberPlate) {
                    return res.status(400).json({
                        success: false,
                        message: "Driver must provide license number, vehicle type, and number plate"
                });
            }

            // Validate License Number: B + 7 digits (e.g., B1234567)
            const licenseFormat = /^B\d{7}$/i;
            if (!licenseFormat.test(licenseNumber)) {
                return res.status(400).json({
                    success: false,
                    message: "License number must be in format B followed by 7 digits"
                });
            }

            // Check for duplicate license number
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

            // Validate Number Plate: XX-0000 or XXX-0000 (e.g., AB-1234)
            const numberPlateFormat = /^[A-Z]{2,3}-\d{4}$/;
            if (!numberPlateFormat.test(numberPlate)) {
                return res.status(400).json({
                    success: false,
                    message: "Number plate must be in format XX-0000 or XXX-0000 (e.g., AB-1234)"
                });
            }

            // Assign driver details 
            roleDetails.driverDetails = {
                licenseNumber: licenseNumber.toUpperCase(), 
                isAvailable: true,
                vehicles: [{
                vehicleType,
                numberPlate: numberPlate.toUpperCase(),
                vehiclePictures: vehiclePicturesUrls
                }]
            };
        }

        const hashedPassword = await bcrypt.hash(password,10);

        const newUser = new User ({
            email,
            name,
            nic,
            phone,
            address,
            district,
            password: hashedPassword,
            profilePic: profilePicUrl,
            role,
            ...roleDetails
        });

        await newUser.save();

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

        // Send notification to agri officers for new farmer registration
        try {
            if (role === 'farmer') {
                await NotificationService.notifyFarmerRegistration(newUser);
            }
        } catch (notificationError) {
            console.error('Error sending farmer registration notification:', notificationError);
            // Don't fail the registration if notification fails
        }

        res.status(201).json({
            success: true,
            message: "User created successfully",
            user: {
                id: newUser._id,
                email: newUser.email,
                name: newUser.name,
                role: newUser.role,
                district: newUser.district
            }
        });

    }catch(error) {
        console.error("Error during user registration:", error);
        res.status(500).json({
            success: false,
            message: "User registration failed",
            error: error.message
        });
    }
}

//Login User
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

    // Verify password
    const isPasswordCorrect = await bcrypt.compare(password, loginUser.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({
        success: false,
        message: "Invalid Password"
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

    // ✅ Check for suspicious login activity
    const currentTime = new Date();
    const lastLoginTime = loginUser.lastLogin;
    let isSuspiciousLogin = false;

    // Check if login after long inactivity (more than 30 days)
    if (lastLoginTime) {
      const daysSinceLastLogin = (currentTime - lastLoginTime) / (1000 * 60 * 60 * 24);
      if (daysSinceLastLogin > 30) {
        isSuspiciousLogin = true;
      }
    }

    // ✅ Update last login timestamp
    loginUser.lastLogin = currentTime;
    await loginUser.save(); // Save updated login time

    // ✅ Send suspicious login notification if detected
    if (isSuspiciousLogin) {
      try {
        await NotificationService.notifySuspiciousActivity(
          {
            _id: loginUser._id,
            name: loginUser.name,
            email: loginUser.email,
            role: role
          },
          `Login after ${Math.ceil((currentTime - lastLoginTime) / (1000 * 60 * 60 * 24))} days of inactivity`
        );
      } catch (notificationError) {
        console.warn("Failed to send suspicious login notification:", notificationError.message);
      }
    }

    // Generate JWT Token
    const token = jwt.sign(
      {
        id: loginUser._id,
        email: loginUser.email,
        role
      },
      process.env.SECRET,
      { expiresIn: '1d' } // Optional: set expiration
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
        lastLogin: loginUser.lastLogin // Include in response (optional)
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
export async function forgotPassword(req, res) {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }

        //Validate email format
        const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if(!emailFormat.test(email)){
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address"
            });
        }

        let user = null;
        let isOfficer = false;

        //Try to find in User collection
        user = await User.findOne({email: email});

        if(!user){
            //Try to find in Officer collection
            user = await Officer.findOne({email: email});

            if(!user){
                return res.status(200).json({
                    success: true,
                    message: 'If your email is registered, you will receive a password reset link.'
                });
            }

            isOfficer = true;
        }

        //Generate reset token
        const resetToken = jwt.sign({
            id: user._id,
            email: user.email, 
            isOfficer },process.env.SECRET,
            { expiresIn: '1h' } // expires in 1 hour
        );

         // Hash and store token in DB
        const hashedToken = await bcrypt.hash(resetToken, 10);
        const expiresAt = Date.now() + 3600000; // 1 hour

        if (isOfficer) {
            user.resetPasswordToken = hashedToken;
            user.resetPasswordExpires = expiresAt;
            await user.save();
        } else {
            user.resetPasswordToken = hashedToken;
            user.resetPasswordExpires = expiresAt;
            await user.save();
        }

        const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
        console.log('Password Reset Link (for testing):');
        console.log(resetUrl);

        // Simulate email sent
        res.status(200).json({
        success: true,
        message: 'If your email is registered, you will receive a password reset link.',
        token: resetToken
        });

    } catch (error) {
        console.log("Forgot Password Error:", error);
        res.status(500).json({
            success: false,
            message: "Something went wrong",
            error: error.message
        });
    }
}

//Reset Password
export async function resetPassword(req, res) {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Token and new password are required'
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 6 characters long'
            });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.SECRET);
        } catch (err) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired token'
            });
        }

        const { id, email, isOfficer } = decoded;

        let user;
        if (isOfficer) {
            user = await Officer.findById(id);
        } else {
            user = await User.findById(id);
        }

        if (!user || user.email !== email) {
            return res.status(400).json({
                success: false,
                message: 'Invalid token'
            });
        }

         // Ensure token hasn't been used or expired
        if (!user.resetPasswordToken) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or already used token'
            });
        }

        if (Date.now() > user.resetPasswordExpires) {
            return res.status(400).json({
                success: false,
                message: 'Token has expired'
            });
        }

        // Compare provided token with stored hash
        const isValid = await bcrypt.compare(token, user.resetPasswordToken);
            if (!isValid) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid or expired token'
                });
            }

        // Hash new password
        user.password = await bcrypt.hash(newPassword, 10);

        // Clear reset token
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password has been reset successfully'
        });

    } catch (error) {
        console.error('Error in resetPassword:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reset password'
        });
    }

}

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
                //Allow Admin to view any profile(agri officer or admin)
                if(requestUser.role === "admin"){
                    return res.status(200).json({
                        success: true,
                        user: officer
                    });
                }

                //Allow agri officer to view their own profile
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
        //only Admin can get all users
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
            profilePic,
            shopName,
            shopPictures,
            farmPictures,
            licenseNumber,
            vehicles // Now supports multiple vehicles
        } = req.body;

        // Handle image uploads if files are provided
        let profilePicUrl = profilePic;
        let farmPicturesUrls = farmPictures;
        let shopPicturesUrls = shopPictures;
        let vehiclePicturesUrls = [];

        // Upload profile picture if file is provided
        if (req.files && req.files.profilePicture && req.files.profilePicture[0]) {
            // Delete old profile picture if it exists and is not the default
            const defaultProfilePic = "https://uxwing.com/wp-content/themes/uxwing/download/peoples-avatars/user-profile-icon.png";
            if (user.profilePic && user.profilePic !== defaultProfilePic) {
                try {
                    const oldImageBlobName = azureUserBlobService.extractBlobNameFromUrl(user.profilePic);
                    await azureUserBlobService.deleteProfilePicture(oldImageBlobName);
                } catch (deleteError) {
                    console.warn("Failed to delete old profile picture:", deleteError.message);
                }
            }

            const uploadResult = await azureUserBlobService.uploadProfilePicture(req.files.profilePicture[0], user._id);
            profilePicUrl = uploadResult.url;
        }

        // Upload role-specific images if files are provided
        if (user.role === 'farmer' && req.files && req.files.farmPictures) {
            // Delete old farm pictures if they exist
            if (user.farmerDetails.farmPictures && user.farmerDetails.farmPictures.length > 0) {
                try {
                    const oldImageBlobNames = user.farmerDetails.farmPictures.map(url => 
                        azureUserBlobService.extractBlobNameFromUrl(url)
                    );
                    await azureUserBlobService.deleteFarmPictures(oldImageBlobNames);
                } catch (deleteError) {
                    console.warn("Failed to delete old farm pictures:", deleteError.message);
                }
            }

            const uploadResults = await azureUserBlobService.uploadFarmPictures(req.files.farmPictures, user._id);
            farmPicturesUrls = uploadResults.map(result => result.url);
        }

        if (user.role === 'buyer' && req.files && req.files.shopPictures) {
            // Delete old shop pictures if they exist
            if (user.buyerDetails.shopPictures && user.buyerDetails.shopPictures.length > 0) {
                try {
                    const oldImageBlobNames = user.buyerDetails.shopPictures.map(url => 
                        azureUserBlobService.extractBlobNameFromUrl(url)
                    );
                    await azureUserBlobService.deleteShopPictures(oldImageBlobNames);
                } catch (deleteError) {
                    console.warn("Failed to delete old shop pictures:", deleteError.message);
                }
            }

            const uploadResults = await azureUserBlobService.uploadShopPictures(req.files.shopPictures, user._id);
            shopPicturesUrls = uploadResults.map(result => result.url);
        }

        if (user.role === 'driver' && req.files && req.files.vehiclePictures) {
            const { vehicleIndex } = req.body; // Which vehicle to update
            const vIndex = parseInt(vehicleIndex) || 0;
            
            if (vIndex >= 0 && vIndex < user.driverDetails.vehicles.length) {
                // Delete old vehicle pictures if they exist
                const vehicle = user.driverDetails.vehicles[vIndex];
                if (vehicle.vehiclePictures && vehicle.vehiclePictures.length > 0) {
                    try {
                        const oldImageBlobNames = vehicle.vehiclePictures.map(url => 
                            azureUserBlobService.extractBlobNameFromUrl(url)
                        );
                        await azureUserBlobService.deleteVehiclePictures(oldImageBlobNames);
                    } catch (deleteError) {
                        console.warn("Failed to delete old vehicle pictures:", deleteError.message);
                    }
                }

                const uploadResults = await azureUserBlobService.uploadVehiclePictures(req.files.vehiclePictures, user._id, vIndex);
                vehiclePicturesUrls = uploadResults.map(result => result.url);
            }
        }

        // === BLOCK DISALLOWED UPDATES === //
        if (req.body.email || req.body.role) {
            return res.status(400).json({
                success: false,
                message: "Email and Role cannot be updated"
            });
        }

        // === ALLOW ADDRESS/DISTRICT UPDATE ONLY FOR NON-FARMERS === //
        if (user.role !== 'farmer') {
            if (address) {
                user.address = address;
            }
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
            // Explicitly reject if farmer tries to update address/district
            if (address !== undefined || district !== undefined) {
                return res.status(403).json({
                    success: false,
                    message: "Farmers are not allowed to update address or district"
                });
            }
        }

        // === NAME UPDATE === //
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

        // === NIC UPDATE === //
        if (nic) {
            const nicFormat = /^[0-9]{9}[vV]$|^[0-9]{12}$/;
            if (!nicFormat.test(nic)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid NIC number"
                });
            }

            const existingUser = await User.findOne({ 
                nic, 
                _id: { $ne: user._id } 
            });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "NIC is already in use by another user"
                });
            }
            user.nic = nic;
        }

        // === PHONE UPDATE === //
        if (phone) {
            const phoneFormat = /^07[0123456789]\d{7}$/;
            if (!phoneFormat.test(phone)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid phone number"
                });
            }

            const existingUser = await User.findOne({ 
                phone, 
                _id: { $ne: user._id } 
            });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "Phone number is already in use by another user"
                });
            }
            user.phone = phone;
        }

        // === PROFILE PICTURE === //
        if (profilePicUrl) {
            user.profilePic = profilePicUrl;
        }

        // === FARMER: Update Farm Pictures === //
        if (user.role === "farmer" && farmPicturesUrls) {
            if (Array.isArray(farmPicturesUrls)) {
                user.farmerDetails.farmPictures = farmPicturesUrls
                    .map(pic => pic.trim())
                    .filter(pic => pic && pic.startsWith('http'));
            } else {
                user.farmerDetails.farmPictures = farmPicturesUrls;
            }
        }

        // === BUYER: Update Shop Details === //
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
                if (Array.isArray(shopPicturesUrls)) {
                    user.buyerDetails.shopPictures = shopPicturesUrls
                        .map(pic => pic.trim())
                        .filter(pic => pic && pic.startsWith('http'));
                } else {
                    user.buyerDetails.shopPictures = shopPicturesUrls;
                }
            }
        }

        // === DRIVER: Update Driver Details with Multiple Vehicles === //
        if (user.role === "driver") {
            // License Number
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

            // === MULTIPLE VEHICLES SUPPORT === //
            if (Array.isArray(vehicles)) {
                const processedVehicles = [];

                for (let v of vehicles) {
                    if (!v.vehicleType || !v.numberPlate) continue;

                    const validTypes = ['Tuk-Tuk', 'Small Truck', 'Pickup Van', 'Lorry/Truck'];
                    if (!validTypes.includes(v.vehicleType)) {
                        continue; // Skip invalid type
                    }

                    const plate = v.numberPlate.toUpperCase();
                    const plateFormat = /^[A-Z]{2,3}-\d{4}$/;
                    if (!plateFormat.test(plate)) {
                        continue; // Skip invalid format
                    }

                    // Check duplicate number plate across users
                    const existingUser = await User.findOne({ 
                        'driverDetails.vehicles.numberPlate': plate,
                        _id: { $ne: user._id } 
                    });
                    if (existingUser) continue;

                    // Use uploaded vehicle pictures if available for this vehicle index
                    let pictures = [];
                    const currentIndex = processedVehicles.length;
                    if (vehiclePicturesUrls.length > 0 && req.body.vehicleIndex == currentIndex) {
                        pictures = vehiclePicturesUrls;
                    } else if (Array.isArray(v.vehiclePictures)) {
                        pictures = v.vehiclePictures
                            .map(pic => pic.trim())
                            .filter(pic => pic && pic.startsWith('http'));
                    }

                    processedVehicles.push({
                        vehicleType: v.vehicleType,
                        numberPlate: plate,
                        vehiclePictures: pictures
                    });
                }

                if (processedVehicles.length > 0) {
                    user.driverDetails.vehicles = processedVehicles;
                }
            }
        }

        // === SAVE UPDATED USER === //
        const updatedUser = await user.save();

        // === SEND PROFILE UPDATE NOTIFICATION === //
        try {
            await NotificationService.notifyProfileUpdate({
                _id: updatedUser._id,
                name: updatedUser.name,
                role: updatedUser.role
            });
        } catch (notificationError) {
            console.warn("Failed to send profile update notification:", notificationError.message);
        }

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

//Email verification
export async function verifyEmail(req, res) {
    try {
        const { token } = req.query;
        if(!token){
            return res.status(400).json({
                success: false,
                message: "Token is required"
            });
        }

        const decoded = jwt.verify(token, process.env.SECRET);
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Invalid token"
            });
        }

        user.email = decoded.email;
        await user.save();

        res.status(200).json({
            success: true,
            message: "Email verified successfully"
        });

    } catch (error) {
        console.log("Error in verifyEmail:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to verify email",
            error: error.message
        });
    }
}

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

        // === SEND STATUS UPDATE NOTIFICATION === //
        try {
            if (status === 'approved') {
                await NotificationService.notifyFarmerApproved(
                    farmer._id,
                    farmer.name,
                    agriOfficer._id,
                    agriOfficer.name
                );
            } else if (status === 'rejected') {
                await NotificationService.notifyFarmerRejected(
                    farmer._id,
                    farmer.name,
                    agriOfficer._id,
                    agriOfficer.name
                );
            }
        } catch (notificationError) {
            console.warn("Failed to send farmer status notification:", notificationError.message);
        }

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

        //Validate objectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user Id"
            });
        }

        const admin = await User.findById(req.user.id);

        //Ensure requester is an admin
        if (!admin || admin.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only admin can unblock users"
            });
        }

        //Try to find in User collection
        let user = await User.findById(id);
        let isOfficer = false;

        if (!user) {
            //Try to find in Officer collection
            user = await Officer.findById(id);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found"
                });
            }
        }

        user.isBlocked = false;
        await user.save();

        res.status(200).json({
            success: true,
            message: "User unblocked successfully"
        });

    } catch (error) {
        console.log("Error in unblockUser:", error);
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

        const drivers = await User.find({ role: 'driver', 'driverDetails.isAvailable': true }).select('-password');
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

//Delete own accounts for all users
export async function deleteUser(req, res) {
    try {
        const {id} = req.user;

        //Find in user collection
        let user = await User.findById(id);
        let isUser = Boolean(user);

        //Find in Officer collection
        let officer = null;
        if(!isUser){
            officer = await Officer.findById(id);
        }

        //if user not found in both collection
        if (!isUser && !officer) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        //farmer wants to delete their account, need admin approval

        //buyer, driver can delete their account without approval
        if(isUser && (user.role === "buyer" || user.role === "driver")){
            user.isBlocked = true;
            await user.save();

            return res.status(200).json({
                success: true,
                message: "Account deleted successfully"
            });
        }

        //agri officer and admin can delete their account without approval
        if(officer){
            officer.isBlocked = true;
            await officer.save();

            return res.status(200).json({
                success: true,
                message: "Account deleted successfully"
            });
        }

    } catch (error) {
        console.log("Error in deleteOwnAccount:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete account",
            error: error.message
        });
    }
}



//Approve farmer account deletion

//Deactivate inactive user accounts by admin (last 2 years )


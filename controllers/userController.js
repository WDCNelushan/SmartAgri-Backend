import User from "../models/users.js";
import Officer from "../models/officers.js";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import mongoose from "mongoose";
import azureUserBlobService from "../services/azureUserBlobService.js";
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
            vehiclePictues
        } = req.body;
    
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
                farmPictures : farmPictures || [],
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
                shopPictures: shopPictures || []
            };
        }

        if(role === 'driver'){
            if(!licenseNumber || !vehicleType || !numberPlate){
                return res.status(400).json({
                    success: false,
                    message: "Driver must provide license number and at least one vehicle with type and number plate"
                });
            }

            const validVehicleTypes = ['Tuk-Tuk', 'Small Truck', 'Pickup Van', 'Lorry/Truck'];
            if(!validVehicleTypes.includes(vehicleType)){
                return res.status(400).json({
                    success: false,
                    message: "Invalid vehicle type"
                });
            }

            //Number plate validation
            const numberPlateFormat = /^[A-Z]{2,3}-[0-9]{4}$/;
            if(!numberPlateFormat.test(numberPlate)){
                return res.status(400).json({
                    success: false,
                    message: "Number plate must be in format XX-0000"
                });
            }

            const existingDriver = await User.findOne({
                'driverDetails.licenseNumber': licenseNumber
            });

            if(existingDriver){
                return res.status(400).json({
                    success: false,
                    message: "License number already registered"
                });
            }

            roleDetails.driverDetails = {
                licenseNumber,
                isAvailable: true,
                vehicles: [{
                    vehicleType,
                    numberPlate,
                    vehiclePictues: vehiclePictues || []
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
            profilePic: req.body.profilePic,
            role,
            ...roleDetails
        });

        await newUser.save();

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
export async function LoginUser(req,res){

    try{
        const {email,password} = req.body;

        //check input feilds are empty
        if(!email){
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        if(!password){
            return res.status(400).json({
                success: false,
                message: "Password is required"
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

        let LoginUser = null;
        let role ='';

        //Find user in User Collection(farmer,buyer,driver)
        LoginUser = await User.findOne({email: email}).select("+password");
        if(LoginUser){
            role = LoginUser.role;
        }

        //Find user in Officer Collection(agriOfficer, admin)
        if(!LoginUser){
            LoginUser = await Officer.findOne({email: email}).select("+password");
            if(LoginUser){
                role = LoginUser.role;
            }
        }

        //Check  if user exists
        if(!LoginUser){
            return res.status(400).json({
                success: false,
                message: "User not found"
            });
        }

        //Verify password
        const isPasswordCorrect = await bcrypt.compare(password,LoginUser.password);
        if(!isPasswordCorrect){
            return res.status(400).json({
                success: false,
                message: "Invalid Password"
            });
        }

        //check if account is blocked
        if(LoginUser.isBlocked){
            return res.status(400).json({
                success: false,
                message: "Account is blocked"
            });
        }

        //Block login if user is a farmer and status is pending
        if(LoginUser.role === "farmer" && LoginUser.farmerDetails.status === "pending"){
            return res.status(403).json({
                success: false,
                message: "Your account is pending. Please wait for  agi officer's approval."
            });
        }

        //Generate JWT Token
        const token = jwt.sign({
            id: LoginUser._id,
            email: LoginUser.email,
            role
        }, process.env.SECRET);

        //Send success response
        res.status(200).json({
            success: true,
            message: "User Logged In",
            token: token,
            user: {
                id: LoginUser._id,
                email: LoginUser.email,
                name: LoginUser.name,
                role,
                district: LoginUser.district
            }
        });
    
    }catch (error){
        console.log("Login Error:", error);
        res.status(500).json({
            success: false,
            message: "Login failed",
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
                    message: "Invalid user ID"
                });
            }

            //Try to find farmer, buyer or driver
            let user = await User.findById(id).select("-password");
            if(user){
                console.log("=== GET USER DEBUG ===");
                console.log("User ID:", id);
                console.log("User profilePic:", user.profilePic);
                console.log("=== END DEBUG ===");
                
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
            newEmail,
            name,
            nic,
            phone,
            currentPassword,
            newPassword,
            profilePic,
            shopName,
            shopPictures,
            farmPictures,
            licenseNumber,
            vehicleType,
            numberPlate,
            vehiclePictures
        } = req.body;

        //Block disallowed updates
        if (req.body.address) {
            return res.status(400).json({
                success: false,
                message: "Address cannot be updated"
            });
        }

        if(req.body.district){
            return res.status(400).json({
                success: false,
                message: "District cannot be updated"
            });
        }

        if(req.body.role){
            return res.status(400).json({
                success: false,
                message: "Role cannot be updated"
            });
        }

        //Update general fields
        //Update Email
        if (newEmail && newEmail !== user.email) {
            const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if(!emailFormat.test(newEmail)){
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address"
                });
            }
        }

        const existingUser = await User.findOne({ email: newEmail });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "Email is already in use"
            });
        }

        //Generate verification token
        const token = jwt.sign({
            id: user._id,
            email: user.email,
            role: user.role
        }, process.env.SECRET, { expiresIn: "1h" });

        //return verification link

        //Update name
        if(name){
            const nameFormat = /^[a-zA-Z\s]+$/;
            if(!nameFormat.test(name)){
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid name"
                });
            }
            user.name = name;
        }

        //Update nic
        if(nic){
            const nicFormat = /^[0-9]{9}[vV]$|^[0-9]{12}$/;
            if(!nicFormat.test(nic)){
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid NIC"
                });
            }

            const existingUser = await User.findOne({ nic });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "NIC is already in use"
                });
            }
            user.nic = nic;
        }

        //Update phone number
        if(phone){
            const phoneFormat = /^07[0123456789]\d{7}$/;
            if(!phoneFormat.test(phone)){
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid phone number"
                });
            }

            const existingUser = await User.findOne({ phone });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "Phone number is already in use"
                });
            }
            user.phone = phone;
        }

        //Update Password
        if (newPassword) {
            if (!currentPassword) {
                return res.status(400).json({
                    success: false,
                    message: "Current password is required to change password"
                });
            }

            if(newPassword.length < 6) {
                return res.status(400).json({
                    success: false,
                    message: "New password must be at least 6 characters long"
                });
            }

            const isMatch = await bcrypt.compare(currentPassword, user.password);
            if (!isMatch) {
                return res.status(400).json({
                    success: false,
                    message: "Current password is incorrect"
                });
            }

            user.password = await bcrypt.hash(newPassword, 10);
        }

        //Update profile picture
        if(profilePic) {
            user.profilePic = profilePic;
        }

        // Update farm pictures
        if(user.role === "farmer"){
            if(Array.isArray(farmPictures)){
                user.farmerDetails.farmPictures = farmPictures;
            }
        }

        // Update buyer details(shop name, shop picture)
        if(user.role === "buyer"){
            if(shopName){
                const shopNameFormat = /^[A-Za-z\s]+$/;
                if(!shopNameFormat.test(shopName)){
                    return res.status(400).json({
                        success: false,
                        message: "Please provide a valid shop name"
                    });
                }
                user.buyerDetails.shopName = shopName;
            }

            if(Array.isArray(shopPictures)){
                user.buyerDetails.shopPictures = shopPictures;
            }
        }

        //Update driver details(license number, vehicleType, isAvailable, numberPlate, vehiclePictures)
        if(user.role === "driver"){
            if(licenseNumber){
                const existingUser = await User.findOne({ "driverDetails.licenseNumber": licenseNumber });
                if (existingUser) {
                    return res.status(400).json({
                        success: false,
                        message: "License number is already in use"
                    });
                }
                user.driverDetails.licenseNumber = licenseNumber;
            }

            if(isAvailable !== undefined){
                user.driverDetails.isAvailable = isAvailable;
            }

            const vehicle = user.driverDetails.vehicles[0];
            if(vehicleType){
                const validTypes = ['Tuk-Tuk', 'Small Truck','Pickup Van', 'Lorry/Truck'];
                if(!validTypes.includes(vehicleType)){
                    return res.status(400).json({
                        success: false,
                        message: "Please provide a valid vehicle type"
                    });
                }
                vehicle.vehicleType = vehicleType;
            }

            if(numberPlate){
                const existingUser = await User.findOne({ "driverDetails.vehicles.numberPlate": numberPlate });
                if (existingUser) {
                    return res.status(400).json({
                        success: false,
                        message: "Number plate is already in use"
                    });
                }
                vehicle.numberPlate = numberPlate;
            }

            if(Array.isArray(vehiclePictures)){
                vehicle.vehiclePictures = vehiclePictures;
            }
        }

        //Save all updates
        const updatedUser = await user.save();

        //Return success (exclude password)
        res.status(200).json({
            success: true,
            message: "User profile updated successfully",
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
        console.log("Error in UpdateUserProfile:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update user profile",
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

        //Validate objectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        const admin = await User.findById(req.user.id);

        //Ensure requester is an admin
        if (!admin || admin.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Only admin can block users"
            });
        }

        //Try to find in User collection
        let user = await User.findById(id);
        let isOfficer = false;

        if (!user) {
            //Try to find in Officer collection
            user = await Officer.findById(id);
            if(!user){
                return res.status(404).json({
                    success: false,
                    message: "User not found"
                });
            }
        }

        //Prevent Admin from blocking another admin
        if (user.role === "admin" && isOfficer) {
            return res.status(403).json({
                success: false,
                message: "Admin cannot block another admin"
            });
        }

        user.isBlocked = true;
        await user.save();

        res.status(200).json({
            success: true,
            message: "User blocked successfully"
        });

    } catch (error) {
        console.log("Error in blockUser:", error);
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
                message: "Invalid user ID"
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

// Upload user profile picture
export async function uploadUserProfilePicture(req, res) {
    try {
        const { userId } = req.params;
        
        console.log("=== PROFILE PICTURE UPLOAD DEBUG ===");
        console.log("User ID:", userId);
        console.log("File info:", req.file ? {
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
            size: req.file.size
        } : "No file");
        
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No file provided"
            });
        }

        console.log("Starting Azure upload...");
        // Upload to Azure
        const uploadResult = await azureUserBlobService.uploadUserProfilePicture(req.file, userId);
        console.log("Azure upload result:", uploadResult);
        
        // Update user profile with the new image URL
        console.log("Finding user in database...");
        const user = await User.findById(userId);
        if (!user) {
            console.log("User not found, cleaning up uploaded file");
            // Clean up uploaded file if user not found
            await azureUserBlobService.deleteFile(uploadResult.fileName);
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        console.log("User found, current profilePic:", user.profilePic);
        console.log("Updating profilePic to:", uploadResult.url);
        
        user.profilePic = uploadResult.url;
        const savedUser = await user.save();
        
        console.log("User saved, new profilePic:", savedUser.profilePic);
        console.log("=== UPLOAD COMPLETE ===");

        return res.status(200).json({
            success: true,
            message: "Profile picture uploaded successfully",
            data: {
                url: uploadResult.url,
                fileName: uploadResult.fileName,
                userProfilePic: savedUser.profilePic // Include this for verification
            }
        });

    } catch (error) {
        console.error("Error uploading profile picture:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload profile picture",
            error: error.message
        });
    }
}

// Upload shop pictures for buyers
export async function uploadShopPictures(req, res) {
    try {
        const { userId } = req.params;
        
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No files provided"
            });
        }

        // Upload to Azure
        const uploadResults = await azureUserBlobService.uploadShopPictures(req.files, userId);
        
        // Update user with new shop picture URLs
        const user = await User.findById(userId);
        if (!user) {
            // Clean up uploaded files if user not found
            const fileNames = uploadResults.map(result => result.fileName);
            await azureUserBlobService.deleteMultipleFiles(fileNames);
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (!user.buyerDetails) {
            user.buyerDetails = {};
        }

        const newUrls = uploadResults.map(result => result.url);
        user.buyerDetails.shopPictures = user.buyerDetails.shopPictures 
            ? [...user.buyerDetails.shopPictures, ...newUrls]
            : newUrls;
            
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Shop pictures uploaded successfully",
            data: {
                urls: newUrls,
                totalImages: user.buyerDetails.shopPictures.length
            }
        });

    } catch (error) {
        console.error("Error uploading shop pictures:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload shop pictures",
            error: error.message
        });
    }
}

// Upload farm pictures for farmers
export async function uploadFarmPictures(req, res) {
    try {
        const { userId } = req.params;
        
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No files provided"
            });
        }

        // Upload to Azure
        const uploadResults = await azureUserBlobService.uploadFarmPictures(req.files, userId);
        
        // Update user with new farm picture URLs
        const user = await User.findById(userId);
        if (!user) {
            // Clean up uploaded files if user not found
            const fileNames = uploadResults.map(result => result.fileName);
            await azureUserBlobService.deleteMultipleFiles(fileNames);
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (!user.farmerDetails) {
            user.farmerDetails = {};
        }

        const newUrls = uploadResults.map(result => result.url);
        user.farmerDetails.farmPictures = user.farmerDetails.farmPictures 
            ? [...user.farmerDetails.farmPictures, ...newUrls]
            : newUrls;
            
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Farm pictures uploaded successfully",
            data: {
                urls: newUrls,
                totalImages: user.farmerDetails.farmPictures.length
            }
        });

    } catch (error) {
        console.error("Error uploading farm pictures:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload farm pictures",
            error: error.message
        });
    }
}

// Upload vehicle pictures for drivers
export async function uploadVehiclePictures(req, res) {
    try {
        const { userId } = req.params;
        
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No files provided"
            });
        }

        // Upload to Azure
        const uploadResults = await azureUserBlobService.uploadVehiclePictures(req.files, userId);
        
        // Update user with new vehicle picture URLs
        const user = await User.findById(userId);
        if (!user) {
            // Clean up uploaded files if user not found
            const fileNames = uploadResults.map(result => result.fileName);
            await azureUserBlobService.deleteMultipleFiles(fileNames);
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (!user.driverDetails) {
            user.driverDetails = {};
        }

        const newUrls = uploadResults.map(result => result.url);
        user.driverDetails.vehiclePictures = user.driverDetails.vehiclePictures 
            ? [...user.driverDetails.vehiclePictures, ...newUrls]
            : newUrls;
            
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Vehicle pictures uploaded successfully",
            data: {
                urls: newUrls,
                totalImages: user.driverDetails.vehiclePictures.length
            }
        });

    } catch (error) {
        console.error("Error uploading vehicle pictures:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload vehicle pictures",
            error: error.message
        });
    }
}

// Upload user documents
export async function uploadUserDocuments(req, res) {
    try {
        const { userId } = req.params;
        
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No files provided"
            });
        }

        // Upload to Azure
        const uploadResults = await azureUserBlobService.uploadUserDocuments(req.files, userId);
        
        // Update user with new document URLs
        const user = await User.findById(userId);
        if (!user) {
            // Clean up uploaded files if user not found
            const fileNames = uploadResults.map(result => result.fileName);
            await azureUserBlobService.deleteMultipleFiles(fileNames);
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const newUrls = uploadResults.map(result => result.url);
        user.documents = user.documents 
            ? [...user.documents, ...newUrls]
            : newUrls;
            
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Documents uploaded successfully",
            data: {
                urls: newUrls,
                totalDocuments: user.documents.length
            }
        });

    } catch (error) {
        console.error("Error uploading documents:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload documents",
            error: error.message
        });
    }
}

// Delete user files from Azure
export async function deleteUserFiles(req, res) {
    try {
        const { userId } = req.params;
        const { fileUrls, folderType } = req.body;

        if (!fileUrls || !Array.isArray(fileUrls) || fileUrls.length === 0) {
            return res.status(400).json({
                success: false,
                message: "File URLs array is required"
            });
        }

        // Extract file names from URLs
        const fileNames = fileUrls.map(url => azureUserBlobService.extractBlobNameFromUrl(url));
        
        // Delete files from Azure
        await azureUserBlobService.deleteMultipleFiles(fileNames);
        
        // Update user record to remove the URLs
        const user = await User.findById(userId);
        if (user) {
            if (folderType === 'profile') {
                user.profilePic = "https://uxwing.com/wp-content/themes/uxwing/download/peoples-avatars/user-profile-icon.png";
            } else if (folderType === 'shop' && user.buyerDetails) {
                user.buyerDetails.shopPictures = user.buyerDetails.shopPictures.filter(
                    url => !fileUrls.includes(url)
                );
            } else if (folderType === 'farm' && user.farmerDetails) {
                user.farmerDetails.farmPictures = user.farmerDetails.farmPictures.filter(
                    url => !fileUrls.includes(url)
                );
            } else if (folderType === 'vehicle' && user.driverDetails) {
                user.driverDetails.vehiclePictures = user.driverDetails.vehiclePictures.filter(
                    url => !fileUrls.includes(url)
                );
            } else if (folderType === 'documents') {
                user.documents = user.documents.filter(
                    url => !fileUrls.includes(url)
                );
            }
            await user.save();
        }

        return res.status(200).json({
            success: true,
            message: "Files deleted successfully"
        });

    } catch (error) {
        console.error("Error deleting user files:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete files",
            error: error.message
        });
    }
}

//Approve farmer account deletion

//Deactivate inactive user accounts by admin (last 2 years )
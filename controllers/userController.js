import User from "../models/users.js";
import Officer from "../models/officers.js";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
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

        if(LoginUser.isBlocked){
            return res.status(400).json({
                success: false,
                message: "Account is blocked"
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


import User from "../models/users.js";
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
            vehicles
        } = req.body;
    

        //check if user already exists
        const existingUser = await User.findOne({
            $or: [
                {email : email},
                {nic : nic},
                {phone : phone}
            ]
        });

        if(existingUser){
            if(existingUser.email === email){
                return res.status(400).json({
                    message: "Email already in use"
                });
            }else if(existingUser.nic === nic){
                return res.status(400).json({
                    message: "NIC already registered"
                });
            }else{
                return res.status(400).json({
                    message: "Phone number already in use"
                });
            }
        }

        //Prepare role-specific data
        let farmerDetails = undefined;
        let buyerDetails = undefined;
        let driverDetails = undefined;

        if(role === 'farmer'){
            farmerDetails = {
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
            buyerDetails = {
                shopName,
                shopPictures: shopPictures || []
            };
        }

        if(role === 'driver'){
            if(!licenseNumber){
                return res.status(400).json({
                    success: false,
                    message: "License Number is required"
                });
            }
            if(!vehicles || !vehicles.length === 0){
                return res.status(400).json({
                    success: false,
                    message: "At least one vehicle is required for driver"
                });
            }

            for(const vehicle of vehicles){
                if(!vehicle.vehicleType){
                    return res.status(400).json({
                        success: false,
                        message: "Each vehicle must have vehicle type"
                    });
                }

                if(!vehicle.numberPlate){
                    return res.status(400).json({
                        success: false,
                        message: "Each vehicle must have number plate"
                    });
                }
            }

            driverDetails = {
                licenseNumber,
                isAvailable: true,
                vehicles
            };
        }

        const hashedPassword = bcrypt.hashSync(password,10);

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
            // Only include role-specific data if defined
            ...(farmerDetails && { farmerDetails }),
            ...(buyerDetails && { buyerDetails }),
            ...(driverDetails && { driverDetails })
        });

        await newUser.save();

        res.json({
            success: true,
            message: "User created successfully"
        });

    } catch(error) {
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

        const user = await User.findOne({email});
        if(!user){
            return res.status(400).json({
                success: false,
                message: "User not found"
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password,user.password);
        if(!isPasswordCorrect){
            return res.status(400).json({
                success: false,
                message: "Invalid Password"
            });
        }

        if(user.isBlocked){
            return res.status(400).json({
                success: false,
                message: "Account is blocked"
            });
        }

        const token = jwt.sign({
            id: user._id,
            email: user.email,
            role: user.role
        }, process.env.SECRET)

        res.status(200).json({
            success: true,
            message: "User Logged In",
            token: token
        });
    }catch (error){

        res.status(500).json({
            success: false,
            message: "Login failed",
            error: error.message
        });

    }
}
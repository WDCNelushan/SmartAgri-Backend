import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import Officer from '../models/officers.js';
import User from '../models/users.js';

dotenv.config();

//Authenticate user
export async function authenticateUser(req,res,next){

    let token;
    token = req.header("Authorization")?.replace("Bearer ","")

    if(!token){
        return res.status(401).json({
            success:false,
            message:"Not authorized, no token"
        });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.SECRET);

        //check if user is a farmer, buyer or driver
        const user = await User.findById(decoded.id).select("-password");
        if(user){
            req.user = {...decoded, role: user.role, name: user.name, _id: user._id};
            req.userModel = 'users'; // Add userModel for notification system
            return next();
        }

        //check if user is an agri Officer or an admin
        const officer = await Officer.findById(decoded.id).select("-password");
        if(officer){
            req.user= {...decoded, role: officer.role, name: officer.name, _id: officer._id};
            req.userModel = 'officers'; // Add userModel for notification system
            return next();
        }

        return res.status(401).json({
            success:false,
            message:"Not authorized, user not found"
        });

    } catch (error) {
        return res.status(401).json({
            success:false,
            message:"Not authorized, token failed"
        });
    }
}

//Only admin
export function adminOnly(req, res, next) {
    if (req.user.role === "admin") {
        return next();
    }
    return res.status(403).json({
        success: false,
        message: "Not authorized, admin only"
    });
}

//Only farmer
export function farmerOnly(req, res, next) {
    if (req.user.role === "farmer") {
        return next();
    }
    return res.status(403).json({
        success: false,
        message: "Not authorized, farmer only"
    });
}

//Only buyers
export function buyerOnly(req, res, next) {
    if (req.user.role === "buyer") {
        return next();
    }
    return res.status(403).json({
        success: false,
        message: "Not authorized, buyer only"
    });
}

//Only drivers
export function driverOnly(req, res, next) {
    if (req.user.role === "driver") {
        return next();
    }
    return res.status(403).json({
        success: false,
        message: "Not authorized, driver only"
    });
}

//Only Agri Officers
export function agriOfficerOnly(req, res, next) {
    if (req.user.role === "agriOfficer") {
        return next();
    }
    return res.status(403).json({
        success: false,
        message: "Not authorized, officer only"
    });
}


export function adminOrOfficer(req, res, next) {
    if (req.user.role === "admin" || req.user.role === "agriOfficer") {
        return next();
    }
    return res.status(403).json({
        success: false,
        message: "Not authorized, admin or officer only"
    });
}

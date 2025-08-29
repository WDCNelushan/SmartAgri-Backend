import Officer from "../models/officers.js";
import bcrypt from 'bcrypt';

//Register a new agri officer or another admin (Admin only)
export async function CreateOfficer(req,res){
    try {
        const {
            email,
            name,
            nic,
            phone,
            district,
            password,
            profilePic,
            role,
        } = req.body;
    

        // Validate common fields
        if(!email || !name || !nic || !phone || !district || !password || !role){
            return res.status(400).json({
                success: false,
                message: "All fields are required"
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

        //Validate districts
        const validDistricts = [
            "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
            "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
            "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
            "Badulla", "Monaragala", "Ratnapura", "Kegalle"
        ];

        if(!validDistricts.includes(district)){
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid district"
                });
        }

        // Validate role
        const validRoles = ['agriOfficer','admin'];
        if(!validRoles.includes(role)){
            return res.status(400).json({
                success: false,
                message: "Please provide a valid role"
            });
        }

        // Check for duplicates
        const existingOfficer = await Officer.findOne({
            $or: [
                {email : email},
                {nic : nic},
                {phone : phone}]
        });

        if(existingOfficer){
            if(existing.email === email){
                return res.status(400).json({
                    success: false,
                    message: "Email already in use"
                });
            }

            if(existingOfficer.nic === nic){
                return res.status(400).json({
                    message: "NIC already registered"
                });
            }

            if(existingOfficer.phone === phone){
                return res.status(400).json({
                    message: "Phone number already in use"
                });
            }
        }

        //Hash password
        const hashedPassword = await bcrypt.hash(password,10);

        //Create new officer
        const newOfficer = new Officer({
            email,
            name,
            nic,
            phone,
            district,
            password: hashedPassword,
            role,
            profilePic
        });

        await newOfficer.save();

        //Return success response
        res.status(201).json({
            success: true,
            message: "User created successfully",
            officer: {
                id: newOfficer._id,
                name: newOfficer.name,
                email: newOfficer.email,
                role: newOfficer.role,
                district:newOfficer.district
            }
        });

    }catch(error){
    console.error("Error during registration:", error);
        res.status(500).json({
            success: false,
            message: "Officer registration failed",
            error: error.message
        });
    }
}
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

        // Validate role
        const validRoles = ['agriOfficer','admin'];
        if(!validRoles.includes(role)){
            return res.status(400).json({
                success: false,
                message: "Please provide a valid role"
            });
        }

        //Validate districts
        const validDistricts = [
            "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
            "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
            "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
            "Badulla", "Monaragala", "Ratnapura", "Kegalle"
        ];

        if(role === 'agriOfficer'){
            if(!district){
                return res.status(400).json({
                    success: false,
                    message: "District is required for Agri Officers"
                });
            }

            if(!validDistricts.includes(district)){
                    return res.status(400).json({
                        success: false,
                        message: "Please provide a valid district"
                    });
            }
        }else if (role === 'admin' ){
            if(district){
                return res.status(400).json({
                    success: false,
                    message: "District is not needed for Admins"
                });
            }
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
            ...(role === 'agriOfficer' ? { district } : {}),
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

// Update Officer profiles
export async function updateOfficerProfile(req, res) {
    try{
        const officer = await Officer.findById(req.user.id).select("+password");

        if(!officer){
            return res.status(404).json({
                success: false,
                message: "Officer not found"
            });
        }

        const {
            name,
            phone,
            nic,
            profilePic,
            district: newDistrict,
            currentPassword,
            newPassword,
            newEmail
        } = req.body;

        //Block disallowed updates
        if(req.body.role){
            return res.status(400).json({
                success: false,
                message: "Role cannot be updated"
            });
        }

        //Update general fields
        //Update Email
        if (newEmail && newEmail !== officer.email) {
            const emailFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if(!emailFormat.test(newEmail)){
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address"
                });
            }
        }

        const existingUser = await Officer.findOne({ email: newEmail });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: "Email is already in use"
            });
        }

        //Generate verification token
        const token = jwt.sign({
            id: officer._id,
            email: officer.email,
            role: officer.role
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
            officer.name = name;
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

            const existingOfficer = await Officer.findOne({ nic });
            if (existingOfficer) {
                return res.status(400).json({
                    success: false,
                    message: "NIC is already in use"
                });
            }
            officer.nic = nic;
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

            const existingOfficer = await Officer.findOne({ phone });
            if (existingOfficer) {
                return res.status(400).json({
                    success: false,
                    message: "Phone number is already in use"
                });
            }
            officer.phone = phone;
        }

        //Update profile picture
        if(profilePic){
            officer.profilePic = profilePic;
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

            const isMatch = await bcrypt.compare(currentPassword, officer.password);
            if (!isMatch) {
                return res.status(400).json({
                    success: false,
                    message: "Current password is incorrect"
                });
            }

            officer.password = await bcrypt.hash(newPassword, 10);
        }

        //Update District (agri officers only)
        if(newDistrict !== undefined){
            const validDistricts = [
                "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
                "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
                "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
                "Badulla", "Monaragala", "Ratnapura", "Kegalle"
            ];

            if(!validDistricts.includes(newDistrict)){
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid district"
                });
            }

            //Only agri Officers can update district
            if(officer.role === 'agriOfficer') {
                officer.district = newDistrict;
            }else if (officer.role === 'admin' ){
                return res.status(403).json({
                    success: false,
                    message: "Only agricultural officers can update the district"
                });
            }
        }

        //Save updates
        const updatedOfficer = await officer.save();

        res.status(200).json({
            success: true,
            message: "Officer updated successfully",
            officer: {
                id: updatedOfficer._id,
                name: updatedOfficer.name,
                email: updatedOfficer.email,
                role: updatedOfficer.role,
                nic: updatedOfficer.nic,
                phone: updatedOfficer.phone,
                district: updatedOfficer.district,
                profilePic: updatedOfficer.profilePic
            }
        });

    }catch(error) {
        console.error("Error updating officer:", error);
        res.status(500).json({
            success: false,
            message: "Officer update failed",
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
        const officer = await Officer.findById(decoded.id);

        if (!officer) {
            return res.status(404).json({
                success: false,
                message: "Invalid token"
            });
        }

        officer.email = decoded.email;
        await officer.save();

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

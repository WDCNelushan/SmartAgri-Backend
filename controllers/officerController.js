import Officer from "../models/officers.js";
import User from "../models/users.js";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import azureOfficerBlobService from "../services/azureOfficerBlobService.js";
import NotificationService from "../services/notificationService.js";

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
        if(!email || !name || !nic || !phone  || !password || !role){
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
            if(existingOfficer.email === email){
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

        // Handle profile picture upload if file is provided
        let profilePicUrl = req.body.profilePic;
        
        //Create new officer first to get the ID
        const newOfficer = new Officer({
            email,
            name,
            nic,
            phone,
            ...(role === 'agriOfficer' ? { district } : {}),
            password: hashedPassword,
            role,
            profilePic: profilePicUrl
        });

        await newOfficer.save();

        // Upload profile picture if file is provided and update officer
        if (req.files && req.files.profilePicture && req.files.profilePicture[0]) {
            const uploadResult = await azureOfficerBlobService.uploadProfilePicture(req.files.profilePicture[0], newOfficer._id.toString());
            newOfficer.profilePic = uploadResult.url;
            await newOfficer.save();
        }

        //Return success response
        res.status(201).json({
            success: true,
            message: "Officer created successfully",
            officer: {
                id: newOfficer._id,
                name: newOfficer.name,
                email: newOfficer.email,
                role: newOfficer.role,
                district: newOfficer.district,
                profilePic: newOfficer.profilePic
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
        if (req.files && req.files.profilePicture && req.files.profilePicture[0]) {
            // Delete old profile picture if it exists and is not the default
            if (officer.profilePic && !officer.profilePic.includes('user-profile-icon.png')) {
                try {
                    const oldFileName = azureOfficerBlobService.extractBlobNameFromUrl(officer.profilePic);
                    await azureOfficerBlobService.deleteProfilePicture(oldFileName);
                } catch (error) {
                    console.warn("Could not delete old profile picture:", error.message);
                }
            }
            
            // Upload new profile picture
            const uploadResult = await azureOfficerBlobService.uploadProfilePicture(req.files.profilePicture[0], officer._id.toString());
            officer.profilePic = uploadResult.url;
        } else if (profilePic) {
            officer.profilePic = profilePic;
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


/*Get Inactive users (last two years)
export async function getInactiveUsers(req, res) {
  try {
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

    // Find users who haven't logged in for 2+ years AND are not already blocked
    const inactiveUsers = await User.find({
      lastLogin: { $lt: twoYearsAgo },
      isBlocked: false
    }).select('-password');

    const inactiveOfficers = await Officer.find({
      lastLogin: { $lt: twoYearsAgo },
      isBlocked: false
    }).select('-password');

    res.json({
      success: true,
      count: inactiveUsers.length + inactiveOfficers.length,
      users: inactiveUsers,
      officers: inactiveOfficers
    });

  } catch (error) {
    console.error("Error fetching inactive users:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch inactive users"
    });
  }
}*/

export async function getInactiveUsers(req, res) {
  try {
    // 🕒 For DEMO: Use 2 hours instead of 2 years
    const testMode = true; // Set to false in production
    const cutoffDate = new Date();

    if (testMode) {
      cutoffDate.setHours(cutoffDate.getHours() - 1); // 1 hours ago
      console.log("🧪 Test Mode: Finding users inactive for more than 2 hours");
    } else {
      cutoffDate.setFullYear(cutoffDate.getFullYear() - 2); // Production: 2 years
      console.log("📅 Production Mode: Finding users inactive for more than 2 years");
    }

    const inactiveUsers = await User.find({
      lastLogin: { $lt: cutoffDate },
      isBlocked: false
    }).select('-password');

    const inactiveOfficers = await Officer.find({
      lastLogin: { $lt: cutoffDate },
      isBlocked: false
    }).select('-password');

    console.log(`🔍 Found ${inactiveUsers.length} inactive users and ${inactiveOfficers.length} inactive officers`);

    res.json({
      success: true,
      count: inactiveUsers.length + inactiveOfficers.length,
      users: inactiveUsers,
      officers: inactiveOfficers,
      testMode // Helpful for frontend to show "Test Mode"
    });

  } catch (error) {
    console.error("Error fetching inactive users:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch inactive users"
    });
  }
}

// Upload or update officer profile picture
export async function uploadOfficerProfilePicture(req, res) {
  try {
    const officer = await Officer.findById(req.user.id);

    if (!officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found"
      });
    }

    if (!req.files || !req.files.profilePicture || !req.files.profilePicture[0]) {
      return res.status(400).json({
        success: false,
        message: "Profile picture file is required"
      });
    }

    // Delete old profile picture if it exists and is not the default
    if (officer.profilePic && !officer.profilePic.includes('user-profile-icon.png')) {
      try {
        const oldFileName = azureOfficerBlobService.extractBlobNameFromUrl(officer.profilePic);
        await azureOfficerBlobService.deleteProfilePicture(oldFileName);
      } catch (error) {
        console.warn("Could not delete old profile picture:", error.message);
      }
    }

    // Upload new profile picture
    const uploadResult = await azureOfficerBlobService.uploadProfilePicture(
      req.files.profilePicture[0], 
      officer._id.toString()
    );

    // Update officer with new profile picture URL
    officer.profilePic = uploadResult.url;
    await officer.save();

    res.status(200).json({
      success: true,
      message: "Profile picture uploaded successfully",
      profilePicUrl: uploadResult.url,
      officer: {
        id: officer._id,
        name: officer.name,
        email: officer.email,
        role: officer.role,
        nic: officer.nic,
        phone: officer.phone,
        district: officer.district,
        profilePic: officer.profilePic
      }
    });

  } catch (error) {
    console.error("Error uploading officer profile picture:", error);
    res.status(500).json({
      success: false,
      message: "Profile picture upload failed",
      error: error.message
    });
  }
}

// === NOTIFICATION MANAGEMENT FUNCTIONS === //

// Get all notifications for an officer
export async function getOfficerNotifications(req, res) {
  try {
    const officer = await Officer.findById(req.user.id);
    if (!officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found"
      });
    }

    const notifications = await NotificationService.getNotificationsByRecipient(officer._id, officer.role);

    res.status(200).json({
      success: true,
      count: notifications.length,
      notifications,
      message: "Officer notifications retrieved successfully"
    });

  } catch (error) {
    console.error("Error getting officer notifications:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get notifications",
      error: error.message
    });
  }
}

// Mark notification as read
export async function markNotificationAsRead(req, res) {
  try {
    const { notificationId } = req.params;
    const officer = await Officer.findById(req.user.id);
    
    if (!officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found"
      });
    }

    const notification = await NotificationService.markAsRead(notificationId, officer._id);

    res.status(200).json({
      success: true,
      notification,
      message: "Notification marked as read"
    });

  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark notification as read",
      error: error.message
    });
  }
}

// Get notification statistics for officer dashboard
export async function getNotificationStats(req, res) {
  try {
    const officer = await Officer.findById(req.user.id);
    if (!officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found"
      });
    }

    const stats = await NotificationService.getNotificationStats(officer._id, officer.role);

    res.status(200).json({
      success: true,
      stats,
      message: "Notification statistics retrieved successfully"
    });

  } catch (error) {
    console.error("Error getting notification stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get notification statistics",
      error: error.message
    });
  }
}

// Trigger system checks (for admin officers)
export async function triggerSystemChecks(req, res) {
  try {
    const officer = await Officer.findById(req.user.id);
    if (!officer || officer.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: "Only admin officers can trigger system checks"
      });
    }

    const results = {
      priceAnomalies: null,
      nearHarvestAlerts: null
    };

    // Import crop controller functions
    const { systemDetectPricingAnomalies, checkNearHarvestCrops } = await import('./cropController.js');

    // Run pricing anomaly detection
    try {
      results.priceAnomalies = await systemDetectPricingAnomalies();
    } catch (error) {
      console.error("Error running price anomaly detection:", error);
      results.priceAnomalies = { success: false, error: error.message };
    }

    // Run near harvest checks
    try {
      results.nearHarvestAlerts = await checkNearHarvestCrops();
    } catch (error) {
      console.error("Error running near harvest checks:", error);
      results.nearHarvestAlerts = { success: false, error: error.message };
    }

    res.status(200).json({
      success: true,
      message: "System checks completed",
      results
    });

  } catch (error) {
    console.error("Error triggering system checks:", error);
    res.status(500).json({
      success: false,
      message: "Failed to trigger system checks",
      error: error.message
    });
  }
}

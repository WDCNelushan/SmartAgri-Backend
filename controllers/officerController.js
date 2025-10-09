//Register a new agri officer or another admin (Admin only)
import mongoose from 'mongoose';
import Officer from "../models/officers.js";
import User from "../models/users.js";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import crypto from 'crypto';
//import { sendVerificationEmail } from '../services/emailServices.js';
import azureUserBlobService from "../services/azureUserBlobService.js";
import azureOfficerBlobService from "../services/azureOfficerBlobService.js";

dotenv.config();

export async function CreateOfficer(req, res) {
  try {
    const {
      email,
      name,
      nic,
      phone,
      district,
      password,
      role
    } = req.body;

    // Image URL
    let profilePicUrl = null;

    // Upload profile picture if provided (temporary ID)
    if (req.files && req.files.profilePicture && req.files.profilePicture[0]) {
      try {
        const result = await azureUserBlobService.uploadProfilePicture(req.files.profilePicture[0], 'temp-officer');
        profilePicUrl = result.url;
      } catch (uploadError) {
        console.warn("Failed to upload temporary profile picture:", uploadError.message);
        return res.status(500).json({
          success: false,
          message: "Failed to upload profile picture"
        });
      }
    }

    // === Validation Section ===

    // Common field validation
    if (!email || !name || !nic || !phone || !password || !role) {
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

    // Role validation
    const validRoles = ['agriOfficer', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role. Must be 'agriOfficer' or 'admin'."
      });
    }

    // District validation
    const validDistricts = [
      "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
      "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
      "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
      "Badulla", "Monaragala", "Ratnapura", "Kegalle"
    ];

    if (role === 'agriOfficer') {
      if (!district) {
        return res.status(400).json({
          success: false,
          message: "District is required for Agri Officers"
        });
      }
      if (!validDistricts.includes(district)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid district"
        });
      }
    } else if (role === 'admin') {
      if (district) {
        return res.status(400).json({
          success: false,
          message: "Admin should not have a district assigned"
        });
      }
    }

    // Duplicate check
    const existingOfficer = await Officer.findOne({
      $or: [{ email }, { nic }, { phone }]
    });

    if (existingOfficer) {
      if (existingOfficer.email === email) {
        return res.status(400).json({ success: false, message: "Email already in use" });
      }
      if (existingOfficer.nic === nic) {
        return res.status(400).json({ success: false, message: "NIC already registered" });
      }
      if (existingOfficer.phone === phone) {
        return res.status(400).json({ success: false, message: "Phone number already in use" });
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpiry = Date.now() + 86400000; // 24 hours

    // Build officer object
    const newOfficer = new Officer({
      email,
      name,
      nic,
      phone,
      district: role === 'agriOfficer' ? district : undefined,
      password: hashedPassword,
      role,
      profilePic: profilePicUrl,
      emailVerified: false,
      verificationToken,
      verificationTokenExpiry
    });

    // Save officer to DB
    await newOfficer.save();

    // // Send verification email
    // try {
    //   await sendVerificationEmail(newOfficer.email, verificationToken, 'officer');
    // } catch (emailError) {
    //   console.error("Failed to send verification email:", emailError.message);
    //   // Don't fail registration — user can resend later
    // }

    // Re-upload profile picture with actual officer ID (organized storage)
    if (req.files && req.files.profilePicture && req.files.profilePicture[0]) {
      try {
        const result = await azureUserBlobService.uploadProfilePicture(
          req.files.profilePicture[0],
          newOfficer._id
        );

        // Update officer with final URL
        newOfficer.profilePic = result.url;
        await newOfficer.save();

        // Cleanup temporary file
        if (profilePicUrl) {
          const tempBlobName = azureUserBlobService.extractBlobNameFromUrl(profilePicUrl);
          await azureUserBlobService.deleteFile(tempBlobName);
        }
      } catch (uploadError) {
        console.warn("Failed to re-upload officer profile picture:", uploadError.message);
        // Proceed even if re-upload fails
      }
    }

    // Return success response
    res.status(201).json({
      success: true,
      message: "Officer created successfully. Please verify your email.",
      officer: {
        id: newOfficer._id,
        name: newOfficer.name,
        email: newOfficer.email,
        role: newOfficer.role,
        district: newOfficer.district,
        emailVerified: newOfficer.emailVerified,
        profilePic: newOfficer.profilePic
      }
    });

  } catch (error) {
    console.error("Error during officer registration:", error);
    res.status(500).json({
      success: false,
      message: "Officer registration failed",
      error: error.message
    });
  }
}

export async function getOfficers(req, res) {
  try {
    const { id } = req.params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid officer ID format"
      });
    }

    const officer = await Officer.findById(id).select("-password -resetPasswordToken -resetPasswordExpires");

    if (!officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found"
      });
    }

    // Return sanitized officer data
    return res.status(200).json({
      success: true,
      officer: {
        id: officer._id,
        name: officer.name,
        email: officer.email,
        nic: officer.nic,
        phone: officer.phone,
        district: officer.district,
        role: officer.role,
        profilePic: officer.profilePic,
        isBlocked: officer.isBlocked,
        lastLogin: officer.lastLogin,
        emailVerified: officer.emailVerified,
        status: officer.isBlocked ? 'Blocked' : 'Active'
      }
    });

  } catch (error) {
    console.error("Error fetching officer:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch officer profile"
    });
  }
};

// Update Officer profiles
export async function updateOfficerProfile(req, res) {
  try {
    const officer = await Officer.findById(req.user.id).select("+password");
    if (!officer) {
      return res.status(404).json({
        success: false,
        message: "Officer not found"
      });
    }

    const { name, phone, nic, profilePic, district: newDistrict } = req.body;

    // Block role update
    if (req.body.role) {
      return res.status(400).json({
        success: false,
        message: "Role cannot be updated"
      });
    }

    // Update Name
    if (name) {
      const nameFormat = /^[a-zA-Z\s]+$/;
      if (!nameFormat.test(name)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid name"
        });
      }
      officer.name = name;
    }

    // Validate and Update NIC (only if changed)
    if (nic && nic !== officer.nic) {
      const nicFormat = /^[0-9]{9}[vV]$|^[0-9]{12}$/;
      if (!nicFormat.test(nic)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid NIC"
        });
      }

      // Check if another officer has this NIC
      const existingOfficer = await Officer.findOne({ 
        nic, 
        _id: { $ne: officer._id } // ← Exclude current officer!
      });
      if (existingOfficer) {
        return res.status(400).json({
          success: false,
          message: "NIC is already in use"
        });
      }
      officer.nic = nic;
    }

    // Validate and Update Phone (only if changed)
    if (phone && phone !== officer.phone) {
      const phoneFormat = /^07[0123456789]\d{7}$/;
      if (!phoneFormat.test(phone)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid phone number"
        });
      }

      // Check if another officer has this phone
      const existingOfficer = await Officer.findOne({ 
        phone, 
        _id: { $ne: officer._id } // ← Exclude current officer!
      });
      if (existingOfficer) {
        return res.status(400).json({
          success: false,
          message: "Phone number is already in use"
        });
      }
      officer.phone = phone;
    }

    // Update Profile Picture
    if (req.files && req.files.profilePicture && req.files.profilePicture[0]) {
      if (officer.profilePic && !officer.profilePic.includes('user-profile-icon.png')) {
        try {
          const oldFileName = azureOfficerBlobService.extractBlobNameFromUrl(officer.profilePic);
          await azureOfficerBlobService.deleteProfilePicture(oldFileName);
        } catch (error) {
          console.warn("Could not delete old profile picture:", error.message);
        }
      }
      
      const uploadResult = await azureOfficerBlobService.uploadProfilePicture(
        req.files.profilePicture[0], 
        officer._id.toString()
      );
      officer.profilePic = uploadResult.url;
    } else if (profilePic) {
      officer.profilePic = profilePic;
    }

    // Update District (agri officers only)
    if (newDistrict !== undefined) {
      const validDistricts = [
        "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
        "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
        "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
        "Badulla", "Monaragala", "Ratnapura", "Kegalle"
      ];

      if (!validDistricts.includes(newDistrict)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid district"
        });
      }

      if (officer.role === 'agriOfficer') {
        officer.district = newDistrict;
      } else if (officer.role === 'admin') {
        return res.status(403).json({
          success: false,
          message: "Only agricultural officers can update the district"
        });
      }
    }

    // Save updates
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

  } catch (error) {
    console.error("Error updating officer:", error);
    res.status(500).json({
      success: false,
      message: "Officer update failed",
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

const allDistricts = [
  "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
  "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu",
  "Batticaloa", "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura",
  "Polonnaruwa", "Badulla", "Monaragala", "Ratnapura", "Kegalle"
];

const pendingFarmersByDistrict = {};
allDistricts.forEach(d => {
  pendingFarmersByDistrict[d] = 0;
});
export async function getUserStats(req, res) {
  try {
    const users = await User.find({});
    const officers = await Officer.find({});

    const farmers = users.filter(u => u.role === 'farmer');
    const buyers = users.filter(u => u.role === 'buyer');
    const drivers = users.filter(u => u.role === 'driver');
    const agriOfficers = officers.filter(o => o.role === 'agriOfficer');

    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

    // Helper to count by role with conditions
    const countActive = (list, isFarmer = false) =>
      list.filter(u =>
        !u.isBlocked &&
        u.lastLogin &&
        new Date(u.lastLogin) >= twoHoursAgo &&
        (!isFarmer || u.farmerDetails?.status === 'approved')
      ).length;

    const countInactive = (list, isFarmer = false) =>
      list.filter(u =>
        !u.isBlocked &&
        u.lastLogin &&
        new Date(u.lastLogin) < twoHoursAgo &&
        (!isFarmer || u.farmerDetails?.status === 'approved')
      ).length;

    const countBlocked = (list) => list.filter(u => u.isBlocked).length;

    const activeUsersByRole = {
      farmer: countActive(farmers, true),
      buyer: countActive(buyers),
      driver: countActive(drivers),
      officer: countActive(agriOfficers)
    };

    const inactiveUsersByRole = {
      farmer: countInactive(farmers, true),
      buyer: countInactive(buyers),
      driver: countInactive(drivers),
      officer: countInactive(agriOfficers)
    };

    const blockedUsersByRole = {
      farmer: countBlocked(farmers),
      buyer: countBlocked(buyers),
      driver: countBlocked(drivers),
      officer: countBlocked(agriOfficers)
    };

    // Pending farmers by district
    const pendingFarmersByDistrict = {};
    allDistricts.forEach(d => {
      pendingFarmersByDistrict[d] = 0;
    });

    farmers
      .filter(f => f.farmerDetails?.status === 'pending')
      .forEach(f => {
        if (f.district && pendingFarmersByDistrict.hasOwnProperty(f.district)) {
          pendingFarmersByDistrict[f.district]++;
        }
      });

    return res.status(200).json({
      success: true,
      stats: {
        allUsers: users.length + officers.length,
        pendingFarmersByDistrict,
        activeUsersByRole,
        inactiveUsersByRole,
        blockedUsersByRole
      }
    });
  } catch (error) {
    console.error("Error in getUserStats:", error);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
}

export async function getFullUserReport(req, res) {
  try {
    const users = await User.find({});
    const officers = await Officer.find({});

    const farmers = users.filter(u => u.role === 'farmer');
    const buyers = users.filter(u => u.role === 'buyer');
    const drivers = users.filter(u => u.role === 'driver');

    const admins = officers.filter(o => o.role === 'admin');
    const agriOfficers = officers.filter(o => o.role === 'agriOfficer');

    // Define cutoff times clearly
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000); // 2 hours ago

    // Active Users: logged in within last 2 hours + approved if farmer
    const activeUsers = users.filter(u => 
      !u.isBlocked && 
      u.lastLogin && 
      new Date(u.lastLogin) >= twoHoursAgo &&
      (u.role !== 'farmer' || u.farmerDetails?.status === 'approved')
    ).length;

    // Inactive Users: not blocked + no login for >2 hours
    const inactiveUsers = users.filter(u => 
      !u.isBlocked && 
      u.lastLogin && 
      new Date(u.lastLogin) < twoHoursAgo &&
      (u.role !== 'farmer' || u.farmerDetails?.status === 'approved')
    ).length;

    // Blocked Users
    const blockedUsers = users.filter(u => u.isBlocked).length;

    // Pending Farmers
    const pendingFarmers = farmers.filter(f => f.farmerDetails?.status === 'pending').length;

    // District summary
    const allDistricts = [
      "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
      "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu",
      "Batticaloa", "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura",
      "Polonnaruwa", "Badulla", "Monaragala", "Ratnapura", "Kegalle"
    ];

    const districtSummary = {};
    allDistricts.forEach(d => {
      districtSummary[d] = { farmers: 0, officers: 0 };
    });

    farmers.forEach(f => {
      if (f.district && districtSummary[f.district]) {
        districtSummary[f.district].farmers++;
      }
    });

    agriOfficers.forEach(o => {
      if (o.district && districtSummary[o.district]) {
        districtSummary[o.district].officers++;
      }
    });

    return res.status(200).json({
      success: true,
       data:{
        summary: {
          totalUsers: users.length + officers.length,
          activeUsers,
          inactiveUsers,
          blockedUsers,
          pendingFarmers
        },
        farmers,
        buyers,
        drivers,
        officers: agriOfficers, // ← Only Agri Officers here
        admins,
        districtSummary
      }
    });
  } catch (error) {
    console.error("Error in getFullUserReport:", error);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
}
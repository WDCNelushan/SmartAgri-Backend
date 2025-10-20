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

export async function getActiveUsers(req, res) {
  try {
    const now = new Date();
    const oneWeekAgo = new Date(now);
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7); // 7 days ago

    // Find active regular users (farmers, buyers, drivers)
    const activeUsers = await User.find({
      isBlocked: false,
      isDeactivated: { $ne: true },
      lastLogin: { $gte: oneWeekAgo } // logged in within last 7 days
    }).select('-password');

    // Find active officers (agri officers + admins)
    const activeOfficers = await Officer.find({
      isBlocked: false,
      isDeactivated: { $ne: true },
      lastLogin: { $gte: oneWeekAgo }
    }).select('-password');

    console.log(`✅ Found ${activeUsers.length} active users and ${activeOfficers.length} active officers`);

    return res.status(200).json({
      success: true,
      count: activeUsers.length + activeOfficers.length,
      users: activeUsers,
      officers: activeOfficers
    });

  } catch (error) {
    console.error("Error fetching active users:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch active users"
    });
  }
}

export async function getInactiveUsers(req, res) {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 7); // 7 days ago

    // Fetch all non-blocked users with lastLogin before cutoff
    const allUsers = await User.find({
      lastLogin: { $lt: cutoffDate },
      isBlocked: false,
      isDeactivated: { $ne: true }
    }).select('-password');

    // Fetch all non-blocked officers with lastLogin before cutoff
    const inactiveOfficers = await Officer.find({
      lastLogin: { $lt: cutoffDate },
      isBlocked: false,
      isDeactivated: { $ne: true }
    }).select('-password');

    // Filter users: exclude farmers who are NOT approved
    const inactiveUsers = allUsers.filter(user => {
      if (user.role === 'farmer') {
        return user.farmerDetails?.status === 'approved';
      }
      // Buyers and drivers: include as-is
      return true;
    });

    console.log(`🔍 Found ${inactiveUsers.length} inactive users and ${inactiveOfficers.length} inactive officers`);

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

import Review from '../models/reviews.js';
import Ticket from '../models/tickets.js';
import FAQ from '../models/faqs.js';
import Contact from '../models/contactUs.js';

export async function getDashboardStats(req, res) {
  try {
    // Fetch non-deactivated users and officers
    const users = await User.find({ isDeactivated: { $ne: true } }).select('-password');
    const officers = await Officer.find({ isDeactivated: { $ne: true } }).select('-password');

    // Also get deactivated count
    const totalDeactivatedCount = await User.countDocuments({ isDeactivated: true }) 
                             + await Officer.countDocuments({ isDeactivated: true });

    // Filter by role
    const farmers = users.filter(u => u.role === 'farmer');
    const buyers = users.filter(u => u.role === 'buyer');
    const drivers = users.filter(u => u.role === 'driver');
    const agriOfficers = officers.filter(o => o.role === 'agriOfficer');
    const admins = officers.filter(o => o.role === 'admin');

    // Use 7 days as cutoff for "inactive"
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    // Helper: Is user active?
    const isActive = (user, isFarmer = false) => {
      if (user.isBlocked) return false;
      if (!user.lastLogin) return false;
      if (new Date(user.lastLogin) < oneWeekAgo) return false;
      if (isFarmer && user.farmerDetails?.status !== 'approved') return false;
      return true;
    };

     const isInactive = (user, isFarmer = false) => {
      if (user.isBlocked) return false;
      if (!user.lastLogin) return false;
      if (new Date(user.lastLogin) >= oneWeekAgo) return false;
      if (isFarmer && user.farmerDetails?.status !== 'approved') return false;
      return true;
    };

    // Count by role
    const activeUsersByRole = {
      farmer: farmers.filter(f => isActive(f, true)).length,
      buyer: buyers.filter(b => isActive(b)).length,
      driver: drivers.filter(d => isActive(d)).length,
      officer: [...agriOfficers, ...admins].filter(o => isActive(o)).length
    };

    const inactiveUsersByRole = {
      farmer: farmers.filter(f => isInactive(f, true)).length,
      buyer: buyers.filter(b => isInactive(b)).length,
      driver: drivers.filter(d => isInactive(d)).length,
      officer: [...agriOfficers, ...admins].filter(o => isInactive(o)).length
    };

    const blockedUsersByRole = {
      farmer: farmers.filter(f => f.isBlocked).length,
      buyer: buyers.filter(b => b.isBlocked).length,
      driver: drivers.filter(d => d.isBlocked).length,
      officer: [...agriOfficers, ...admins].filter(o => o.isBlocked).length
    };

    // District list
    const allDistricts = [
      "Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo",
      "Galle", "Gampaha", "Hambantota", "Jaffna", "Kalutara",
      "Kandy", "Kegalle", "Kilinochchi", "Kurunegala", "Mannar",
      "Matale", "Matara", "Monaragala", "Mullaitivu", "Nuwara Eliya",
      "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya"
    ];

    const pendingFarmersByDistrict = {};
    const rejectedFarmersByDistrict = {};
    const approvedFarmersByDistrict = {};

    allDistricts.forEach(d => {
      pendingFarmersByDistrict[d] = 0;
      rejectedFarmersByDistrict[d] = 0;
      approvedFarmersByDistrict[d] = 0;
    });

    farmers.forEach(f => {
      if (!f.district || !allDistricts.includes(f.district)) return;

      if (f.farmerDetails?.status === 'pending') {
        pendingFarmersByDistrict[f.district]++;
      } else if (f.farmerDetails?.status === 'rejected') {
        rejectedFarmersByDistrict[f.district]++;
      } else if (f.farmerDetails?.status === 'approved') {
        approvedFarmersByDistrict[f.district]++;
      }
    });

    // 🔧 COMMUNICATION STATS
    const [reviews, contacts, tickets, faqs] = await Promise.all([
      Review.find().populate('reviewer', 'name').lean(),
      Contact.find().lean(),
      Ticket.find().lean(),
      FAQ.find().sort({ createdAt: -1 }).limit(5).lean()
    ]);

    const reviewCounts = {
      system: reviews.filter(r => r.targetType === 'system').length,
      farmer: reviews.filter(r => r.targetType === 'farmer').length,
      driver: reviews.filter(r => r.targetType === 'driver').length
    };

    const messageCounts = {
      replied: contacts.filter(c => c.replied).length,
      pending: contacts.filter(c => !c.replied).length
    };

    const ticketCounts = {
      open: tickets.filter(t => t.status === 'Open').length,
      inProgress: tickets.filter(t => t.status === 'In Progress').length,
      closed: tickets.filter(t => t.status === 'Closed').length
    };

    return res.status(200).json({
      success: true,
      stats: {
        // User Section
        allUsers: users.length + officers.length,
        totalFarmers: farmers.length,
        totalBuyers: buyers.length,
        totalDrivers: drivers.length,
        totalAgriOfficers: agriOfficers.length,
        totalAdmins: admins.length,
        pendingFarmersByDistrict,
        rejectedFarmersByDistrict,
        approvedFarmersByDistrict,
        activeUsersByRole,
        inactiveUsersByRole,
        blockedUsersByRole,
        deactivatedCount: totalDeactivatedCount,

        // Communication Section
        communication: {
          totalReviews: reviews.length,
          reviewCounts,
          totalMessages: contacts.length,
          messageCounts,
          totalTickets: tickets.length,
          ticketCounts,
          totalFAQs: await FAQ.countDocuments(),
          latestFAQs: faqs
        }
      }
    });
  } catch (error) {
    console.error("Error in getDashboardStats:", error);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
}

export async function getFullUserReport(req, res) {
  try {
    // Fetch only non-deactivated users and officers
    const users = await User.find({ isDeactivated: { $ne: true } }).select('-password');
    const officers = await Officer.find({ isDeactivated: { $ne: true } }).select('-password');

    // Also get deactivated users for separate list
    const deactivatedUsers = await User.find({ isDeactivated: true }).select('-password');
    const deactivatedOfficers = await Officer.find({ isDeactivated: true }).select('-password');

    const farmers = users.filter(u => u.role === 'farmer');
    const buyers = users.filter(u => u.role === 'buyer');
    const drivers = users.filter(u => u.role === 'driver');

    const admins = officers.filter(o => o.role === 'admin');
    const agriOfficers = officers.filter(o => o.role === 'agriOfficer');

    // Define cutoff time: 1 week ago (7 days)
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    // ================================
    // Role-wise Active Users (logged in within last 7 days)
    // ================================
    const activeUsersByRole = {
      farmer: farmers.filter(f =>
        !f.isBlocked &&
        f.lastLogin &&
        new Date(f.lastLogin) >= oneWeekAgo &&
        f.farmerDetails?.status === 'approved'
      ).length,
      buyer: buyers.filter(b =>
        !b.isBlocked &&
        b.lastLogin &&
        new Date(b.lastLogin) >= oneWeekAgo
      ).length,
      driver: drivers.filter(d =>
        !d.isBlocked &&
        d.lastLogin &&
        new Date(d.lastLogin) >= oneWeekAgo
      ).length,
      agriOfficer: agriOfficers.filter(o =>
        !o.isBlocked &&
        o.lastLogin &&
        new Date(o.lastLogin) >= oneWeekAgo
      ).length,
      admin: admins.filter(a =>
        !a.isBlocked &&
        a.lastLogin &&
        new Date(a.lastLogin) >= oneWeekAgo
      ).length
    };

    // ================================
    // Role-wise Inactive Users (logged in >7 days ago, not blocked, approved if farmer)
    // ================================
    const inactiveUsersByRole = {
      farmer: farmers.filter(f =>
        !f.isBlocked &&
        f.lastLogin &&
        new Date(f.lastLogin) < oneWeekAgo &&
        f.farmerDetails?.status === 'approved'
      ).length,
      buyer: buyers.filter(b =>
        !b.isBlocked &&
        b.lastLogin &&
        new Date(b.lastLogin) < oneWeekAgo
      ).length,
      driver: drivers.filter(d =>
        !d.isBlocked &&
        d.lastLogin &&
        new Date(d.lastLogin) < oneWeekAgo
      ).length,
      agriOfficer: agriOfficers.filter(o =>
        !o.isBlocked &&
        o.lastLogin &&
        new Date(o.lastLogin) < oneWeekAgo
      ).length,
      admin: admins.filter(a =>
        !a.isBlocked &&
        a.lastLogin &&
        new Date(a.lastLogin) < oneWeekAgo
      ).length
    };

    // ================================
    // Role-wise Blocked Users
    // ================================
    const blockedUsersByRole = {
      farmer: farmers.filter(f => f.isBlocked).length,
      buyer: buyers.filter(b => b.isBlocked).length,
      driver: drivers.filter(d => d.isBlocked).length,
      agriOfficer: agriOfficers.filter(o => o.isBlocked).length,
      admin: admins.filter(a => a.isBlocked).length
    };

    // ================================
    // Summary Counts
    // ================================
    const totalActive = Object.values(activeUsersByRole).reduce((a, b) => a + b, 0);
    const totalInactive = Object.values(inactiveUsersByRole).reduce((a, b) => a + b, 0);
    const totalBlocked = Object.values(blockedUsersByRole).reduce((a, b) => a + b, 0);
    const pendingFarmers = farmers.filter(f => f.farmerDetails?.status === 'pending').length;

    // ================================
    // District Summary
    // ================================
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

    // ================================
    // Final Response
    // ================================
    return res.status(200).json({
      success: true,
      data: {
        summary: {
          totalUsers: users.length + officers.length,
          activeUsers: totalActive,
          inactiveUsers: totalInactive,
          blockedUsers: totalBlocked,
          pendingFarmers
        },
        activeUsersByRole,
        inactiveUsersByRole,
        blockedUsersByRole,
        farmers,
        buyers,
        drivers,
        officers: agriOfficers,
        admins,
        districtSummary,
        deactivatedUsers: [...deactivatedUsers, ...deactivatedOfficers]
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
import Tip from '../models/tips.js';
import VideoContent from '../models/videoContent.js';
import ArticleContent from '../models/articleContent.js';

export async function agriOfficerOverview(req, res) {
  try {
    // Authenticate requester as Agri Officer
    const officer = await Officer.findById(req.user.id);
    if (!officer || officer.role !== 'agriOfficer') {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const district = officer.district;

    // 1. District-Wise Farmer Status
    const [pendingFarmers, approvedFarmers, rejectedFarmers] = await Promise.all([
      User.countDocuments({
        role: 'farmer',
        district,
        'farmerDetails.status': 'pending'
      }),
      User.countDocuments({
        role: 'farmer',
        district,
        'farmerDetails.status': 'approved'
      }),
      User.countDocuments({
        role: 'farmer',
        district,
        'farmerDetails.status': 'rejected'
      })
    ]);

    // 2. Total Content Across All Uploaders (Not Filtered by Officer)
    const [totalTips, totalVideos, totalArticles] = await Promise.all([
      Tip.countDocuments(),                  
      VideoContent.countDocuments(),           
      ArticleContent.countDocuments()       
    ]);

    // 3. Latest 5 Items (From All Users)
    const [latestTips, latestVideos, latestArticles] = await Promise.all([
      Tip.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title category publish_date')
        .lean(),

      VideoContent.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title category publish_date view_count')
        .lean(),

      ArticleContent.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title category publish_date view_count')
        .lean()
    ]);

    // 4. Most Viewed Content (Across Entire Platform)
    const [mostViewedVideo, mostViewedArticle] = await Promise.all([
      VideoContent.findOne()
        .sort({ view_count: -1 })
        .limit(1)
        .select('title category view_count thumbnail_image description')
        .lean(),

      ArticleContent.findOne()
        .sort({ view_count: -1 })
        .limit(1)
        .select('title description author publish_date view_count')
        .lean()
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        district,
        pendingFarmers,
        approvedFarmers,
        rejectedFarmers,
        totalTips,
        totalVideos,
        totalArticles,
        latestTips,
        latestVideos,
        latestArticles,
        mostViewedVideo,
        mostViewedArticle
      }
    });
  } catch (error) {
    console.error("Error in agriOfficerOverview:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard stats"
    });
  }
}
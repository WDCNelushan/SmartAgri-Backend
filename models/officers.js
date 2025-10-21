import mongoose from "mongoose";

const districts = [
  "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
  "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
  "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
  "Badulla", "Monaragala", "Ratnapura", "Kegalle"
];

const officerSchema = mongoose.Schema({
    email:{
        type: String,
        required: true,
        unique: true
    },
    name:{
        type: String,
        required: true
    },
    nic:{
        type: String,
        required: true,
        unique: true
    },
    phone:{
        type: String,
        required: true,
        unique: true
    },
    district: {
        type: String,
        enum: districts,
        required: function() {
            return this.role === 'agriOfficer';
        }
    },
    password:{
        type: String,
        required: true,
        select: false  // ← This hides password by default
    },
    profilePic: {
        type: String,
        default: "https://uxwing.com/wp-content/themes/uxwing/download/peoples-avatars/user-profile-icon.png"
    },
    isBlocked:{
        type: Boolean,
        default: false
    },
    lastLogin: {
        type: Date,
        default: Date.now // Will update on each login
    },
    role:{
        type: String,
        required: true,
        enum: ['agriOfficer','admin']
    },

   emailVerified: {
        type: Boolean,
        default: false
    },

    verificationToken: {
        type: String,
        default: null
    },

    verificationTokenExpiry: {  
        type: Date,
        default: null
    },

    resetPasswordToken:{
        type: String
    },

    resetPasswordExpires: {
        type: Date
    },

    isDeactivated: {
        type: Boolean,
        default: false
    },
    
    deactivatedAt: {
        type: Date,
        default: null
    }

});

const Officer = mongoose.model('officers',officerSchema);

export default Officer;

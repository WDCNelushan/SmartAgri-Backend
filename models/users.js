import mongoose from 'mongoose';

const districts = [
  "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle",
  "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu", "Batticaloa",
  "Ampara", "Trincomalee", "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa",
  "Badulla", "Monaragala", "Ratnapura", "Kegalle"
];

const userSchema = mongoose.Schema({

    //common user information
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
    address:{
        type: String,
        required: true,
    },
    district: {
        type: String,
        required: true,
        enum: districts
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
    role:{
        type: String,
        required: true,
        enum: ['farmer','buyer','driver']
    },

    resetPasswordToken:{
        type: String
    },

    resetPasswordExpires: {
        type: Date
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

    isDeactivated: {
        type: Boolean,
        default: false
    },

    deactivatedAt: {
        type: Date,
        default: null
    },

    lastLogin: {
        type: Date,
        default: Date.now // Will update on each login
    },

    //farmer specific information
    farmerDetails:{
        farmPictures:[{
            type: String
        }],
        status:{
            type: String,
            enum: ['pending','approved','rejected'],
            default: 'pending'
        }
    },

    //buyer specific information
    buyerDetails: {
        shopName: {
            type: String,
            required: function() { 
                return this.role === 'buyer'; 
            }
        },
        shopPictures: [{
            type: String
        }]
    },

    //driver specific information
    driverDetails:{
        licenseNumber:{
            type: String,
            required: function() { 
                return this.role === 'driver'; 
            },
        },
        isAvailable: {
            type: Boolean,
            default: true
        },

        vehicleType: {
            type: String,
            required: function() { 
                return this.role === 'driver'; 
            },
            enum: ['Tuk-Tuk', 'Small Truck', 'Pickup Van', 'Lorry/Truck']
        },
        numberPlate: {
            type: String,
            required: function() { 
                return this.role === 'driver'; 
            },
        },
        vehiclePictures: [{
            type: String
        }]
    }
    
})

//License number should be unique when it is not null
userSchema.index(
  { "driverDetails.licenseNumber": 1 },
  {
    unique: true,
    partialFilterExpression: {
      "driverDetails.licenseNumber": { $exists: true, $ne: null }
    }
  }
);

const User = mongoose.model("users",userSchema);

export default User;


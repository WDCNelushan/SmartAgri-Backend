import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema({

    userId: { // reference to logged-in user
        type: mongoose.Schema.Types.ObjectId,
        ref: 'users',
        required: true
    },

    email: { // auto-filled from the user account
        type: String,
        required: true
    },

    messageType: {
        type: String,
        required: true
    },

    message: {
        type: String,
        required: true,
        trim: true
    },

    createdAt: {
        type: Date,
        default: Date.now
    },

});

// Auto-update updatedAt on save
contactSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

// Auto-update updatedAt on findOneAndUpdate
contactSchema.pre('findOneAndUpdate', function(next) {
    this.set({ updatedAt: Date.now() });
    next();
});

const Contact = mongoose.model('Contacts', contactSchema);

export default Contact;

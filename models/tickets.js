// models/tickets.js
import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Ticket title is required'],
    trim: true
  },
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Closed'],
    default: 'Open'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'users',
    required: true
  },
  messages: [{
    sender: {
      type: String,
      enum: ['farmer', 'buyer', 'driver', 'admin', 'user'],
      required: true
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'users',
      required: true
    },
    senderName: {
      type: String,
      required: true
    },
    content: {
      type: String,
      required: true,
      trim: true
    },
    attachments: [{
      type: String // base64 data URLs or file paths
    }],
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date
  }
});

// Auto-update updatedAt on save
ticketSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Auto-update updatedAt on findOneAndUpdate
ticketSchema.pre('findOneAndUpdate', function(next) {
  this.set({ updatedAt: Date.now() });
  next();
});

const Ticket = mongoose.model('Tickets', ticketSchema);
export default Ticket;
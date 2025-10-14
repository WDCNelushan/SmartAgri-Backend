// controllers/ticketController.js
import Ticket from "../models/tickets.js";

// controllers/ticketController.js
export async function createTicket(req, res) {
  try {
     console.log("REQ.USER OBJECT:", req.user);        // 👈 LOG FULL OBJECT
    console.log("REQ.USER.ID:", req.user.id);        // 👈 LOG ID
    console.log("REQ.USER.ROLE:", req.user.role); 
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: "User ID is missing. Please log in again." });
    }

    const { title, description, screenshots = [] } = req.body;

    if (!title || title.trim().length < 3) {
      return res.status(400).json({ message: "Title must be at least 3 characters" });
    }
    if (!description || description.trim().length < 10) {
      return res.status(400).json({ message: "Description must be at least 10 characters" });
    }

    // ✅ Create first message in thread
    const firstMessage = {
      sender: req.user.role,
      senderId: req.user.id,
      senderName: req.user.name || req.user.email.split('@')[0],
      content: description.trim(),
      attachments: screenshots
    };

    const ticket = new Ticket({
      title: title.trim(),
      userId: req.user.id,
      messages: [firstMessage]
    });

    await ticket.save();
    res.status(201).json({ message: "Ticket created successfully", ticket });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// Get tickets for current user only
export async function getUserTickets(req, res) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    const tickets = await Ticket.find({ userId: req.user.id })
     .populate('userId', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ success: true, tickets });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// Get all tickets — Admins only
export async function getTickets(req, res) {
  try {
    // ✅ Admin only
    if (req.user?.role !== "admin") {
      return res.status(403).json({ message: "Access denied: Admins only" });
    }

    const tickets = await Ticket.find()
      .populate('userId', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ success: true, tickets });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// Get ticket by ID — User can see their own, Admins can see all
export async function getTicketById(req, res) {
  try {
    const ticket = await Ticket.findById(req.params.ticketId).populate('userId', 'name email');
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    // ✅ Check permissions
    if (req.user?.role !== "admin" && ticket.userId.toString() !== req.user?._id.toString()) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json({ success: true, ticket });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// controllers/ticketController.js — UPDATE updateTicket

// export async function updateTicket(req, res) {
//   try {
//     if (req.user?.role !== "admin") {
//       return res.status(403).json({ message: "Access denied: Admins only" });
//     }

//     const { status, adminReply } = req.body;

//     if (status && !['Open', 'In Progress', 'Closed'].includes(status)) {
//       return res.status(400).json({ message: "Invalid status" });
//     }

//     const ticket = await Ticket.findById(req.params.ticketId);
//     if (!ticket) return res.status(404).json({ message: "Ticket not found" });

//     // ✅ If replying, add to message thread
//     if (adminReply && adminReply.trim().length > 0) {
//       const adminMessage = {
//         sender: 'admin',
//         senderId: req.user._id,
//         senderName: req.user.name || 'Support Team',
//         content: adminReply.trim(),
//         timestamp: new Date()
//       };
//       ticket.messages.push(adminMessage);
//     }

//     // Update status if provided
//     if (status) {
//       ticket.status = status;
//     }

//     ticket.updatedAt = Date.now();
//     await ticket.save();

//     res.json({ message: "Ticket updated successfully", ticket });
//   } catch (error) {
//     res.status(400).json({ message: error.message });
//   }
// }


export async function updateTicket(req, res) {
  try {
    if (req.user?.role !== "admin") {
      return res.status(403).json({ message: "Access denied: Admins only" });
    }

    const { status, $push } = req.body;
    const update = {};

    if (status) {
      if (!['Open', 'In Progress', 'Closed'].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      update.status = status;
    }

    if ($push && $push.messages) {
      update.$push = { messages: $push.messages };
    }

    update.updatedAt = Date.now();

    const ticket = await Ticket.findByIdAndUpdate(
      req.params.ticketId,
      update,
      { new: true }
    ).populate('userId', 'name email role');

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    res.json({ message: "Ticket updated successfully", ticket });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// Delete ticket — Admins only
export async function deleteTicket(req, res) {
  try {
    // ✅ Admin only
    if (req.user?.role !== "admin") {
      return res.status(403).json({ message: "Access denied: Admins only" });
    }

    const deleted = await Ticket.findByIdAndDelete(req.params.ticketId);
    if (!deleted) return res.status(404).json({ message: "Ticket not found" });

    res.json({ message: "Ticket deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// controllers/ticketController.js — ADD THIS

export async function replyToTicket(req, res) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    

    const { content, attachments = [] } = req.body;

    if (!content || content.trim().length < 1) {
      return res.status(400).json({ message: "Message content is required" });
    }

    // Find ticket
    const ticket = await Ticket.findById(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    // Check if user owns this ticket
    if (ticket.userId.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: "You can only reply to your own tickets" });
    }

    // Create reply message
    const replyMessage = {
      sender: 'user',
      senderId: req.user.id,
      senderName: req.user.name || req.user.email.split('@')[0] || 'User',
      content: content.trim(),
      attachments,
      timestamp: new Date()
    };

console.log("REQ.USER IN REPLY:", req.user);
console.log("REQ.USER.ID:", req.user?.id);
    // Add to messages array
    ticket.messages.push(replyMessage);
    ticket.updatedAt = Date.now();

    await ticket.save();
    res.json({ message: "Reply sent successfully", ticket });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}
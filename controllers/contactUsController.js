import ContactUs from "../models/contactUs.js";
import { sendReplyEmail } from "../services/emailServices.js";

// Create contact message
export async function createContact(req, res) {
  try {
    //Check if user is logged in
    if (!req.user) {
      return res.status(401).json({ message: "User not authenticated" });
    }
    const { subject, message } = req.body;

    // Basic validations
    if (!subject || subject.trim().length < 5) {
      return res
        .status(400)
        .json({ message: "Subject must be at least 5 characters long" });
    }

    if (!message || message.trim().length < 10) {
      return res
        .status(400)
        .json({ message: "Message must be at least 10 characters long" });
    }

    // Attach logged-in user info
    const contact = new ContactUs({
      userId: req.user._id, // logged-in user ID
      email: req.user.email,
      subject,
      message,
    });

    await contact.save();
    res.json({ message: "Message sent successfully" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// Get all messages (only Admin & agriOfficer)
export async function getContacts(req, res) {
  try {
    const allowedRoles = ["agriOfficer", "admin"];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      console.log("❌ Access denied for role:", req.user?.role);
      return res
        .status(403)
        .json({ message: "Access denied: agriOfficer or admin only" });
    }

    const contacts = await ContactUs.find()
      .populate("userId", "role")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: contacts.length, list: contacts });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// Get single message by ID (only Officers)
export async function getContactById(req, res) {
  try {
    const allowedRoles = ["agriOfficer", "admin"];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Access denied: agriOfficer or admin only" });
    }

    const contact = await ContactUs.findById(req.params.contactId);
    if (!contact) return res.status(404).json({ message: "Message not found" });

    res.json({ success: true, contact });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// Delete message (only Officers)
export async function deleteContact(req, res) {
  try {
    const allowedRoles = ["agriOfficer", "admin"];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Access denied: agriOfficer or admin only" });
    }

    const deleted = await ContactUs.findByIdAndDelete(req.params.contactId);
    if (!deleted) return res.status(404).json({ message: "Message not found" });

    res.json({ success: true, message: "Message deleted successfully" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

export async function replyToContact(req, res) {
  try {
    const allowedRoles = ["agriOfficer", "admin"];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Access denied: agriOfficer or admin only" });
    }

    const { replyMessage } = req.body;

    if (!replyMessage || replyMessage.trim().length < 5) {
      return res
        .status(400)
        .json({ message: "Reply must be at least 10 characters." });
    }

    const contact = await ContactUs.findByIdAndUpdate(
      req.params.contactId,
      {
        replied: true,
        replyMessage,
        repliedAt: new Date(),
      },
      { new: true }
    );

    if (!contact) {
      return res.status(404).json({ message: "Message not found" });
    }

    await sendReplyEmail(contact.email, contact.subject, replyMessage);

    res.json({
      success: true,
      message: "Reply sent successfully",
      contact,
    });
  } catch (error) {
    console.error("Error in replyToContact:", error);
    res.status(500).json({ message: "Failed to send reply. Please try again." });
  }
}


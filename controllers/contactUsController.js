import ContactUs from "../models/contactUs.js";
import User from "../models/users.js";
import NotificationService from "../services/notificationService.js";

// Create contact message
export async function createContact(req, res) {
    try {

        // ✅ Check if user is logged in
    if (!req.user) {
      return res.status(401).json({ message: "User not authenticated" });
    }
          const { subject, message } = req.body;

        // ✅ Basic validations
    if (!subject || subject.trim().length < 3) {
      return res.status(400).json({ message: "Subject must be at least 3 characters long" });
    }

    if (!message || message.trim().length < 5) {
      return res.status(400).json({ message: "Message must be at least 5 characters long" });
    }

    // ✅ Attach logged-in user info
    const contact = new ContactUs({
      userId: req.user._id, // logged-in user ID
    //   userName: req.user.name,
    email: req.user.email,
      subject,
      message,
    });

        await contact.save();

        // Send notification to admins about new contact form
        try {
            await NotificationService.notifyNewContactForm(
                {
                    _id: contact._id,
                    subject: contact.subject
                },
                req.user
            );
        } catch (notificationError) {
            console.error('Error sending new contact form notification:', notificationError);
            // Don't fail the contact form submission if notification fails
        }

        res.json({ message: "Message sent successfully" });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}

// Get all messages (only Admins)
export async function getContacts(req, res) {
  try {
    console.log("✅ Incoming user role:", req.user?.role);
    // ✅ Allow only agriOfficer or admin
    const allowedRoles = ["agriOfficer", "admin"];
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      console.log("❌ Access denied for role:", req.user?.role);
      return res.status(403).json({ message: "Access denied: agriOfficer or admin only" });
    }


    const contacts = await ContactUs.find()
    .populate('userId', 'role')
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
      return res.status(403).json({ message: "Access denied: agriOfficer or admin only" });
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
      return res.status(403).json({ message: "Access denied: agriOfficer or admin only" });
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
      return res.status(403).json({ message: "Access denied: agriOfficer or admin only" });
    }

    const { replyMessage } = req.body;
    
    if (!replyMessage || replyMessage.trim().length < 5) {
      return res.status(400).json({ message: "Reply must be at least 5 characters." });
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

    // Send notification to user about query reply
    try {
      const user = await User.findById(contact.userId);
      if (user) {
        await NotificationService.notifyQueryReplied(
          {
            _id: contact._id,
            subject: contact.subject
          },
          req.user, // admin data
          user      // user data
        );
      }
    } catch (notificationError) {
      console.error('Error sending query replied notification:', notificationError);
      // Don't fail the reply if notification fails
    }

    // ✅ Simulate sending email (you can integrate nodemailer later)
    console.log(`📧 Email sent to: ${contact.email}`);
    console.log(`📩 Reply: ${replyMessage}`);

    res.json({ 
      success: true, 
      message: "Reply sent successfully", 
      contact 
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
}

// // Get all messages
// export async function getContacts(req, res) {
//     try {
//         const contacts = await ContactUs.find();
//         res.json({ list: contacts });
//     } catch (error) {
//         res.status(400).json({ message: error.message });
//     }
// }

// // Get single message by ID
// export async function getContactById(req, res) {
//     try {
//         const contact = await ContactUs.findById(req.params.contactId);
//         if (!contact) return res.json({ message: "Message not found" });
//         res.json({ contact });
//     } catch (error) {
//         res.status(400).json({ message: error.message });
//     }
// }

// // Delete message
// export async function deleteContact(req, res) {
//     try {
//         await ContactUs.deleteOne({ _id: req.params.contactId });
//         res.json({ message: "Message deleted successfully" });
//     } catch (error) {
//         res.status(400).json({ message: error.message });
//     }
// }

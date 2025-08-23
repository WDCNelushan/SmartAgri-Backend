import ContactUs from "../models/contactUs.js";

// Create contact message
export async function createContact(req, res) {
    try {
        const contact = new ContactUs(req.body);
        await contact.save();
        res.json({ message: "Message sent successfully" });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}

// Get all messages
export async function getContacts(req, res) {
    try {
        const contacts = await ContactUs.find();
        res.json({ list: contacts });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}

// Get single message by ID
export async function getContactById(req, res) {
    try {
        const contact = await ContactUs.findById(req.params.contactId);
        if (!contact) return res.json({ message: "Message not found" });
        res.json({ contact });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}

// Delete message
export async function deleteContact(req, res) {
    try {
        await ContactUs.deleteOne({ _id: req.params.contactId });
        res.json({ message: "Message deleted successfully" });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
}

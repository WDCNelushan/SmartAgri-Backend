import express from "express";
import { createContact, getContacts, getContactById, deleteContact, replyToContact  } from "../controllers/contactUsController.js";
import { authenticateUser} from '../middleware/auth.js';

const contactUsRouter = express.Router();

contactUsRouter.post("/", authenticateUser, createContact);
contactUsRouter.get("/", authenticateUser, getContacts);
contactUsRouter.get("/target/:targetId", authenticateUser, getContactById);
contactUsRouter.put("/:contactId/reply", authenticateUser, replyToContact);
contactUsRouter.delete("/:contactId", authenticateUser, deleteContact);

export default contactUsRouter;

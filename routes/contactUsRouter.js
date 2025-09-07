import express from "express";
import { createContact, getContacts, getContactById, deleteContact } from "../controllers/contactUsController.js";

const contactUsRouter = express.Router();

contactUsRouter.post("/",createContact);
contactUsRouter.get("/", getContacts);
contactUsRouter.get("/target/:targetId", getContactById);
contactUsRouter.delete("/:reviewId", deleteContact);

export default contactUsRouter;

import express from "express"
import {createFAQ, getFAQs, getFAQById, updateFAQ, deleteFAQ } from "../controllers/faqController.js"
import { authenticateUser, adminOrOfficer } from '../middleware/auth.js';

const faqRouter = express.Router();

faqRouter.post("/", authenticateUser, adminOrOfficer, createFAQ);
faqRouter.get("/", getFAQs);
faqRouter.get("/:faqId", getFAQById);
faqRouter.put("/:faqId", authenticateUser, adminOrOfficer, updateFAQ);
faqRouter.delete("/:faqId", authenticateUser, adminOrOfficer, deleteFAQ);

export default faqRouter;



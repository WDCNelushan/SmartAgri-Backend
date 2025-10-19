import express from "express"
import {createFAQ, getFAQs, getFAQById, updateFAQ, deleteFAQ, searchFAQs, } from "../controllers/faqController.js"
import { authenticateUser} from '../middleware/auth.js';

const faqRouter = express.Router();

faqRouter.post("/",  authenticateUser, createFAQ);
faqRouter.get("/", getFAQs);
faqRouter.get("/:faqId", getFAQById);
faqRouter.get("/search/faqs", searchFAQs);
faqRouter.put("/:faqId",  authenticateUser, updateFAQ);
faqRouter.delete("/:faqId", authenticateUser,  deleteFAQ);

export default faqRouter;








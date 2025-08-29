import express from 'express';
import{createContent, getAllContents, updateContent, deleteContent} from '../controllers/gov_contentController.js';

const gov_contentRouter = express.Router();

gov_contentRouter.post("/", createContent);
gov_contentRouter.get("/", getAllContents);
gov_contentRouter.put("/:id", updateContent);
gov_contentRouter.delete("/:id", deleteContent);

export default gov_contentRouter;


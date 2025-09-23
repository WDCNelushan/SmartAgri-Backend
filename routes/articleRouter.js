import express from 'express';
import {createArticle, getAllArticles,getArticleById, updateArticle, deleteArticle, incrementArticleViews} from '../controllers/articleController.js';
import { agriOfficerOnly, authenticateUser, adminOrOfficer } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const articleRouter = express.Router();

articleRouter.post('/', authenticateUser, agriOfficerOnly, upload.single('image'), createArticle);
articleRouter.get('/',authenticateUser, getAllArticles);
articleRouter.get('/search/:name', getAllArticles);
articleRouter.get("/:id", getArticleById);
articleRouter.put('/:id', authenticateUser, agriOfficerOnly, upload.single('image'), updateArticle);
articleRouter.delete('/:id', authenticateUser, adminOrOfficer, deleteArticle);
articleRouter.patch('/:id/views', authenticateUser, incrementArticleViews);

export default articleRouter;
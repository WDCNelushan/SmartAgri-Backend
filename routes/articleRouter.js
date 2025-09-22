import express from 'express';
import {createArticle, getAllArticles,getArticleById, updateArticle, deleteArticle, incrementArticleViews} from '../controllers/articleController.js';
import { officerOnly, authenticateUser, adminOrOfficer } from '../middleware/auth.js';

const articleRouter = express.Router();

articleRouter.post('/',authenticateUser, officerOnly, createArticle);
articleRouter.get('/',authenticateUser, getAllArticles);
articleRouter.get('/search/:name', getAllArticles);
articleRouter.get("/:id", getArticleById);
articleRouter.put('/:id',authenticateUser, officerOnly, updateArticle);
articleRouter.delete('/:id', authenticateUser, adminOrOfficer, deleteArticle);
articleRouter.patch('/:id/views', authenticateUser, incrementArticleViews);

export default articleRouter;
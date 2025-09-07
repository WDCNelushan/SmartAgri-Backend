import express from 'express';
import {createArticle, getAllArticles, updateArticle, deleteArticle, incrementArticleViews} from '../controllers/articleController.js';

const articleRouter = express.Router();

articleRouter.post('/', createArticle);
articleRouter.get('/', getAllArticles);
articleRouter.get('/search/:name', getAllArticles);
articleRouter.put('/:id', updateArticle);
articleRouter.delete('/:id', deleteArticle);
articleRouter.patch('/:id/views', incrementArticleViews);

export default articleRouter;
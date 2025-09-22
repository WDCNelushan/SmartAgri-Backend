import express from 'express';
import {createTips, getAllTips, getTipsByCategory ,incrementTipLikes, deleteTip,getTipById, updateTip } from '../controllers/tipController.js';
import { adminOnly, officerOnly, authenticateUser, adminOrOfficer } from '../middleware/auth.js';

const tipRouter = express.Router();

tipRouter.post('/', authenticateUser, officerOnly, createTips);
tipRouter.get('/', getAllTips);
tipRouter.get('/category/:category', getTipsByCategory);
// tipRouter.get('/search/:term', searchTips);
tipRouter.get("/:id", getTipById);
tipRouter.delete('/:id', authenticateUser, adminOrOfficer, deleteTip);
tipRouter.put('/:id', authenticateUser, officerOnly, updateTip);
tipRouter.patch("/:id/like", authenticateUser, incrementTipLikes);

export default tipRouter;
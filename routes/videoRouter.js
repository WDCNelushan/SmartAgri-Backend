import express from 'express';
import {createVideo, getAllVideos, getVideosByCategory, getVideoCategories, searchVideos,getVideoById, updateVideo, deleteVideo, incrementVideoViews} from '../controllers/videoController.js';
import {agriOfficerOnly, authenticateUser, adminOrOfficer } from '../middleware/auth.js';

const videoRouter = express.Router();

videoRouter.post('/',authenticateUser, agriOfficerOnly, createVideo);
videoRouter.get('/',authenticateUser, getAllVideos);
videoRouter.get('/category/:category', getVideosByCategory);
videoRouter.get('/category', getVideoCategories);
videoRouter.get('/search/:name', searchVideos);
videoRouter.get("/:id", getVideoById); 
videoRouter.put('/:id',authenticateUser, agriOfficerOnly, updateVideo);
videoRouter.delete('/:id', authenticateUser, adminOrOfficer ,deleteVideo);
videoRouter.patch('/:id/views', incrementVideoViews);

export default videoRouter;
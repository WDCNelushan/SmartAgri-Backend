import express from 'express';
import {createVideo, getAllVideos,getVideosByCategory, searchVideos, updateVideo, deleteVideo, incrementVideoViews} from '../controllers/videoController.js';
import { adminOnly, officerOnly, authenticateUser } from '../middleware/auth.js';

const videoRouter = express.Router();

videoRouter.post('/',authenticateUser, officerOnly, createVideo);
videoRouter.get('/', getAllVideos);
videoRouter.get('/category/:category', getVideosByCategory);
videoRouter.get('/search/:name', searchVideos);
videoRouter.put('/:id',authenticateUser, officerOnly, updateVideo);
videoRouter.delete('/:id', authenticateUser, adminOnly, deleteVideo);
videoRouter.patch('/:id/views', incrementVideoViews);

export default videoRouter;
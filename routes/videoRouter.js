import express from 'express';
import {createVideo, getAllVideos,getVideosByCategory, searchVideos, updateVideo, deleteVideo, incrementVideoViews} from '../controllers/videoController.js';

const videoRouter = express.Router();

videoRouter.post('/', createVideo);
videoRouter.get('/', getAllVideos);
videoRouter.get('/category/:category', getVideosByCategory);
videoRouter.get('/search/:name', searchVideos);
videoRouter.put('/:id', updateVideo);
videoRouter.delete('/:id', deleteVideo);
videoRouter.patch('/:id/views', incrementVideoViews);

export default videoRouter;
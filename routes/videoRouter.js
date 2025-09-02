import express from 'express';
import {createVideo, getAllVideos, updateVideo, deleteVideo, incrementVideoViews} from '../controllers/videoController.js';

const videoRouter = express.Router();

videoRouter.post('/', createVideo);
videoRouter.get('/', getAllVideos);
videoRouter.get('/:category', getAllVideos);
videoRouter.get('/:search', getAllVideos);
videoRouter.put('/:id', updateVideo);
videoRouter.delete('/:id', deleteVideo);
videoRouter.patch('/:id/views', incrementVideoViews);

export default videoRouter;
import express from 'express';
import {createVideo, getAllVideos, getVideosByCategory, getVideoCategories, searchVideos,getVideoById, updateVideo, deleteVideo, incrementVideoViews} from '../controllers/videoController.js';
import {agriOfficerOnly, authenticateUser, adminOrOfficer } from '../middleware/auth.js';
import upload, { videoUpload } from '../middleware/upload.js';

const videoRouter = express.Router();

// Configure multer fields for video uploads (video file + thumbnail)
const videoUploadFields = videoUpload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]);

videoRouter.post('/', authenticateUser, agriOfficerOnly, videoUploadFields, createVideo);
videoRouter.get('/',authenticateUser, getAllVideos);
videoRouter.get('/category/:category', getVideosByCategory);
videoRouter.get('/category', getVideoCategories);
videoRouter.get('/search/:name', searchVideos);
videoRouter.get("/:id", getVideoById); 
videoRouter.put('/:id', authenticateUser, agriOfficerOnly, videoUploadFields, updateVideo);
videoRouter.delete('/:id', authenticateUser, adminOrOfficer ,deleteVideo);
videoRouter.patch('/:id/views', incrementVideoViews);

export default videoRouter;
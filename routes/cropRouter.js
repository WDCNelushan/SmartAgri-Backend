import express from 'express';
import { createCrop, createCropWithImages,deleteCrop, getCropById, getCrops, updateCrop,updateCropWithImages,searchCrops,getOwnCrop} from '../controllers/cropController.js';
import { authenticateUser, farmerOnly } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const cropRouter = express.Router();

// Routes without image upload
cropRouter.post("/", authenticateUser, farmerOnly, createCrop);
cropRouter.get("/", getCrops);
cropRouter.get('/search/:query', searchCrops);
cropRouter.get("/own", authenticateUser, farmerOnly, getOwnCrop);
cropRouter.get("/:cropId", getCropById);
cropRouter.delete("/:cropId", authenticateUser, farmerOnly, deleteCrop);
cropRouter.put("/:cropId", authenticateUser, farmerOnly, updateCrop);

// Routes with image upload
cropRouter.post("/with-images", 
    authenticateUser, 
    farmerOnly, 
    upload.fields([
        { name: 'main_image', maxCount: 1 },
        { name: 'additional_images', maxCount: 5 }
    ]), 
    createCropWithImages
);

cropRouter.put("/:cropId/with-images", 
    authenticateUser, 
    farmerOnly, 
    upload.fields([
        { name: 'main_image', maxCount: 1 },
        { name: 'additional_images', maxCount: 5 }
    ]), 
    updateCropWithImages
);

export default cropRouter;


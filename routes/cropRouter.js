import express from 'express';
import { createCrop, deleteCrop, getCropById, getCrops, updateCrop, searchCrops, getOwnCrop, updateStock} from '../controllers/cropController.js';
import { authenticateUser, farmerOnly } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const cropRouter = express.Router();

// Unified routes that handle both with and without images
cropRouter.post("/", 
    authenticateUser, 
    farmerOnly, 
    upload.fields([
        { name: 'main_image', maxCount: 1 },
        { name: 'additional_images', maxCount: 5 }
    ]), 
    createCrop
);

// Stock update endpoint - no farmer restriction
cropRouter.put("/:cropId/stock", authenticateUser, updateStock);

cropRouter.put("/:cropId", 
    authenticateUser,
    farmerOnly, 
    upload.fields([
        { name: 'main_image', maxCount: 1 },
        { name: 'additional_images', maxCount: 5 }
    ]), 
    updateCrop
);

// Other routes
cropRouter.get("/", getCrops);
cropRouter.get('/search/:query', searchCrops);
cropRouter.get("/own", authenticateUser, farmerOnly, getOwnCrop);
cropRouter.get("/:cropId", getCropById);
cropRouter.delete("/:cropId", authenticateUser, farmerOnly, deleteCrop);

export default cropRouter;


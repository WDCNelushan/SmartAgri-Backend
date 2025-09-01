import express from 'express';
import { createCrop, deleteCrop, getCropById, getCrops, updateCrop } from '../controllers/cropController.js';
import { authenticateUser,farmerOnly} from '../middleware/auth.js';

const cropRouter = express.Router();

cropRouter.post("/",authenticateUser,farmerOnly,createCrop);
cropRouter.get("/",authenticateUser, getCrops);
cropRouter.delete("/:vegetableId",authenticateUser,farmerOnly, deleteCrop);
cropRouter.put("/:cropId",authenticateUser,farmerOnly, updateCrop);
cropRouter.get("/:vegetableId",authenticateUser, getCropById);

export default cropRouter;


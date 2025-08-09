import express from 'express';
import { createCrop, deleteCrop, getCropById, getCrops, updateCrop } from '../controllers/cropController.js';

const cropRouter = express.Router();

cropRouter.post("/",createCrop);
cropRouter.get("/", getCrops);
cropRouter.delete("/:vegetableId", deleteCrop);
cropRouter.put("/:cropId", updateCrop);
cropRouter.get("/:vegetableId", getCropById);

export default cropRouter;


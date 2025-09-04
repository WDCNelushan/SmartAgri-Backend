import express from 'express';
import { createCrop, deleteCrop, getCropById, getCrops, updateCrop,searchCrops } from '../controllers/cropController.js';
import { authenticateUser,farmerOnly} from '../middleware/auth.js';

const cropRouter = express.Router();

cropRouter.post("/",authenticateUser,farmerOnly,createCrop);
cropRouter.get("/",authenticateUser, getCrops);
cropRouter.get('/search/:query',authenticateUser, searchCrops);
cropRouter.delete("/:cropId",authenticateUser,farmerOnly, deleteCrop);
cropRouter.put("/:cropId",authenticateUser,farmerOnly, updateCrop);
cropRouter.get("/:cropId",authenticateUser, getCropById);

export default cropRouter;


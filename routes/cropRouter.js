import express from 'express';
import { createCrop, deleteCrop, getCropById, getCrops, updateCrop,searchCrops ,getOwnCrop} from '../controllers/cropController.js';
import { authenticateUser,farmerOnly} from '../middleware/auth.js';

const cropRouter = express.Router();

cropRouter.post("/",authenticateUser,farmerOnly,createCrop);
cropRouter.get("/", getCrops);
cropRouter.get('/search/:query', searchCrops);
cropRouter.get("/own",authenticateUser,farmerOnly, getOwnCrop);
cropRouter.get("/:cropId", getCropById);
cropRouter.delete("/:cropId",authenticateUser,farmerOnly, deleteCrop);
cropRouter.put("/:cropId",authenticateUser,farmerOnly, updateCrop);

export default cropRouter;


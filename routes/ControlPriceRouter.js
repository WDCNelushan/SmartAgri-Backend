import express from 'express';
import {addControlPriceCrops,getControlPricesAllCrops,getControlPricesCropsID,deleteControlPriceCrops,updateControlPriceCrops,searchControlPriceCrops} from "../controllers/ControlPriceController.js";
import { authenticateUser, agriOfficerOnly, farmerOnly, } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const addControlPriceRouter  = express.Router();

// Routes with image upload support
addControlPriceRouter.post("/", 
    authenticateUser, 
    agriOfficerOnly, 
    upload.single('ControlPriceCropImage'), 
    addControlPriceCrops
);

addControlPriceRouter.put("/:ControlPriceID", 
    authenticateUser, 
    agriOfficerOnly, 
    upload.single('ControlPriceCropImage'), 
    updateControlPriceCrops
);

// Routes without file upload
addControlPriceRouter.get("/", authenticateUser, getControlPricesAllCrops);
addControlPriceRouter.get("/search", authenticateUser, searchControlPriceCrops);
addControlPriceRouter.get("/search/:query", authenticateUser, searchControlPriceCrops);
addControlPriceRouter.get("/:ControlPriceID", authenticateUser, getControlPricesCropsID);
addControlPriceRouter.delete("/:ControlPriceID", authenticateUser, agriOfficerOnly, deleteControlPriceCrops);

export default addControlPriceRouter;


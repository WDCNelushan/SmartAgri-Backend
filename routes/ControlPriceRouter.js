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
addControlPriceRouter.get("/search/:query", authenticateUser, searchControlPriceCrops);
addControlPriceRouter.get("/:ControlPriceID", authenticateUser, getControlPricesCropsID);
addControlPriceRouter.delete("/:ControlPriceID", authenticateUser, agriOfficerOnly, deleteControlPriceCrops);
addControlPriceRouter.post("/", authenticateUser, agriOfficerOnly, addControlPriceCrops);
addControlPriceRouter.get("/", authenticateUser, farmerOnly, getControlPricesAllCrops);
addControlPriceRouter.get("/search/:query", authenticateUser, searchControlPriceCrops);
addControlPriceRouter.get("/:ControlPriceID", authenticateUser, getControlPricesCropsID);
addControlPriceRouter.delete("/:ControlPriceID", authenticateUser, agriOfficerOnly, deleteControlPriceCrops);
addControlPriceRouter.put("/:ControlPriceID", authenticateUser, agriOfficerOnly, updateControlPriceCrops);

export default addControlPriceRouter;


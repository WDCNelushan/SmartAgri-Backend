import express from 'express';

import {addControlPriceCrops,getControlPricesAllCrops,getControlPricesCropsID,deleteControlPriceCrops,updateControlPriceCrops,searchControlPriceCrops} from "../controllers/ControlPriceController.js";
import { authenticateUser, agriOfficerOnly, farmerOnly, } from '../middleware/auth.js';

const addControlPriceRouter  = express.Router();

addControlPriceRouter.post("/", authenticateUser, agriOfficerOnly, addControlPriceCrops);
addControlPriceRouter.get("/", authenticateUser,  getControlPricesAllCrops);
addControlPriceRouter.get("/search/:query", authenticateUser, searchControlPriceCrops);
addControlPriceRouter.get("/:ControlPriceID", authenticateUser, getControlPricesCropsID);
addControlPriceRouter.delete("/:ControlPriceID", authenticateUser, agriOfficerOnly, deleteControlPriceCrops);
addControlPriceRouter.put("/:ControlPriceID", authenticateUser, agriOfficerOnly, updateControlPriceCrops);


export default addControlPriceRouter;


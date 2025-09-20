import express from 'express';

import {addControlPriceCrops,getControlPricesAllCrops,getControlPricesCropsID,deleteControlPriceCrops,updateControlPriceCrops,searchControlPriceCrops} from "../controllers/ControlPriceController.js";
import { authenticateUser, officerOnly, farmerOnly, } from '../middleware/auth.js';

const addControlPriceRouter  = express.Router();

addControlPriceRouter.post("/", authenticateUser, officerOnly, addControlPriceCrops);
addControlPriceRouter.get("/", authenticateUser,farmerOnly,  getControlPricesAllCrops);
addControlPriceRouter.get("/search/:query", authenticateUser, searchControlPriceCrops);
addControlPriceRouter.get("/:ControlPriceID", authenticateUser, getControlPricesCropsID);
addControlPriceRouter.delete("/:ControlPriceID", authenticateUser, officerOnly, deleteControlPriceCrops);
addControlPriceRouter.put("/:ControlPriceID", authenticateUser, officerOnly, updateControlPriceCrops);


export default addControlPriceRouter;


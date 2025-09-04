import express from 'express';
import {addControlPriceCrops,getControlPricesAllCrops,getControlPricesCropsID,deleteControlPriceCrops,updateControlPriceCrops,searchControlPriceCrops} from "../controllers/ControlPriceController.js";
import { officerOnly,farmerOnly } from '../middleware/auth.js';

const addControlPriceRouter  = express.Router();

addControlPriceRouter.post("/",officerOnly, addControlPriceCrops);
addControlPriceRouter.delete("/:ControlPriceID", officerOnly, deleteControlPriceCrops);
addControlPriceRouter.put("/:ControlPriceID", officerOnly, updateControlPriceCrops);
addControlPriceRouter.get("/",officerOnly,farmerOnly, getControlPricesAllCrops);
addControlPriceRouter.get("/search/:query", officerOnly,farmerOnly, searchControlPriceCrops);
addControlPriceRouter.get("/:ControlPriceID", officerOnly,farmerOnly, getControlPricesCropsID);


export default addControlPriceRouter;
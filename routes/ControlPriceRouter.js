import express from 'express';
import {addControlPriceCrops,getControlPricesAllCrops,getControlPricesCropsID,deleteControlPriceCrops,updateControlPriceCrops,searchControlPriceCrops} from "../controllers/ControlPriceController.js";


const addControlPriceRouter  = express.Router();

addControlPriceRouter.post("/", addControlPriceCrops);
addControlPriceRouter.get("/", getControlPricesAllCrops);
addControlPriceRouter.get("/search/:query", searchControlPriceCrops);
addControlPriceRouter.get("/:ControlPriceID", getControlPricesCropsID);
addControlPriceRouter.delete("/:ControlPriceID", deleteControlPriceCrops);
addControlPriceRouter.put("/:ControlPriceID", updateControlPriceCrops);


export default addControlPriceRouter;
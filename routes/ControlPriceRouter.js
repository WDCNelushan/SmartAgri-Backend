import express from 'express';
import {addControlPriceCrops,getControlPricesAllCrops,getControlPricesCropsID,deleteControlPriceCrops,updateControlPriceCrops,searchControlPriceCrops} from "../controllers/ControlPriceController.js";
import { authenticateUser, agriOfficerOnly, farmerOnly } from '../middleware/auth.js';

const ControlPriceRouter = express.Router();

ControlPriceRouter.post("/", authenticateUser, agriOfficerOnly, addControlPriceCrops);
ControlPriceRouter.get("/", authenticateUser, farmerOnly, getControlPricesAllCrops);
ControlPriceRouter.get("/search/:query", authenticateUser, searchControlPriceCrops);
ControlPriceRouter.get("/:ControlPriceID", authenticateUser, getControlPricesCropsID);
ControlPriceRouter.delete("/:ControlPriceID", authenticateUser, agriOfficerOnly, deleteControlPriceCrops);
ControlPriceRouter.put("/:ControlPriceID", authenticateUser, agriOfficerOnly, updateControlPriceCrops);

export default ControlPriceRouter;


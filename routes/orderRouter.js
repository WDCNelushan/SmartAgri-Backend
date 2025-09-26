import express from 'express';

import {createOrder,getOrders,updateOrder,deleteOrder,reassignDriver} from '../controllers/orderController.js';
import { searchOrders } from "../controllers/orderController.js";
import { authenticateUser, buyerOnly ,farmerOnly} from "../middleware/auth.js";


const orderRouter = express.Router();


orderRouter.post("/",authenticateUser,buyerOnly,createOrder);
orderRouter.get("/",authenticateUser,getOrders);
orderRouter.get("/search/:keyword",authenticateUser,searchOrders);
orderRouter.put("/:orderId/reassign-driver",authenticateUser,reassignDriver);
orderRouter.put("/:orderId",authenticateUser,updateOrder);
orderRouter.delete("/:orderId",authenticateUser,buyerOnly,deleteOrder);

export default orderRouter;


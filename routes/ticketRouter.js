import express from "express";
import { createTicket, getTickets, getTicketById, updateTicket, deleteTicket } from "../controllers/ticketController.js";

const ticketRouter = express.Router();

ticketRouter.post("/", createTicket);       
ticketRouter.get("/", getTickets);          
ticketRouter.get("/:ticketId", getTicketById); 
ticketRouter.put("/:ticketId", updateTicket); 
ticketRouter.delete("/:ticketId", deleteTicket); 

export default ticketRouter;
// routes/ticketRouter.js
import express from "express";
import { 
  createTicket, 
  getUserTickets,
  getTickets, 
  getTicketById, 
  updateTicket, 
  deleteTicket,
  replyToTicket  // ✅ Add this
} from "../controllers/ticketController.js";
import { authenticateUser } from '../middleware/auth.js';

const ticketRouter = express.Router();

ticketRouter.post("/", authenticateUser, createTicket);
ticketRouter.post("/:ticketId/reply", authenticateUser, replyToTicket); // ✅ New route
ticketRouter.get("/my", authenticateUser, getUserTickets);
ticketRouter.get("/", authenticateUser, getTickets);
ticketRouter.get("/:ticketId", authenticateUser, getTicketById);
ticketRouter.put("/:ticketId", authenticateUser, updateTicket);
ticketRouter.delete("/:ticketId", authenticateUser, deleteTicket);

export default ticketRouter;
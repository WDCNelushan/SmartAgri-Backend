import express from "express";
import { createAlert, getAlerts, updateAlert, deleteAlert } from "../controllers/weatherController.js";
import { adminOnly, agriOfficerOnly, authenticateUser, adminOrOfficer } from '../middleware/auth.js';

const weatherAlertsRoutes = express.Router();

// CREATE
weatherAlertsRoutes.post("/",authenticateUser, createAlert);

// READ all
weatherAlertsRoutes.get("/", getAlerts);

// UPDATE
weatherAlertsRoutes.put("/:id",authenticateUser, updateAlert);

// DELETE
weatherAlertsRoutes.delete("/:id",authenticateUser, deleteAlert);

export default weatherAlertsRoutes;

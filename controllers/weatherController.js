// controllers/weatherAlertsController.js
import WeatherAlerts from "../models/weather_alerts.js";

// CREATE alert
export const createAlert = async (req, res) => {
    try {
        const { title, type, description, date, alert_level, created_by } = req.body;

        const newAlert = new WeatherAlerts({
            title, type, description, date, alert_level, created_by
        });

        await newAlert.save();
        res.status(201).json({ message: "Alert created successfully", data: newAlert });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Error creating alert" });
    }
};

// READ all alerts (optionally filter by type or date)
export const getAlerts = async (req, res) => {
    try {
        const alerts = await WeatherAlerts.find().sort({ date: -1 });
        res.json(alerts);
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Error fetching alerts" });
    }
};

// UPDATE alert
export const updateAlert = async (req, res) => {
    try {
        const { id } = req.params;
        const updatedData = req.body;

        const updatedAlert = await WeatherAlerts.findByIdAndUpdate(id, updatedData, { new: true });
        res.json({ message: "Alert updated successfully", data: updatedAlert });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Error updating alert" });
    }
};

// DELETE alert
export const deleteAlert = async (req, res) => {
    try {
        const { id } = req.params;
        await WeatherAlerts.findByIdAndDelete(id);
        res.json({ message: "Alert deleted successfully" });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({ message: "Error deleting alert" });
    }
};

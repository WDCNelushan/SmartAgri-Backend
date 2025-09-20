import ControlPrice from "../models/ControlPrice.js";

export const addControlPriceCrops = async (req, res) => {
    try {
        const newControlPriceData = req.body;
        const newControlPrice = new ControlPrice(newControlPriceData);

        await newControlPrice.save();
        res.status(201).json({
            message: "Control Price Added Successfully",
            data: newControlPrice
        });
    } catch (err) {
        res.status(500).json({
            message: "Error adding control price", 
            error: err.message
        });
    }
};

export const getControlPricesAllCrops = async (req, res) => {
    try {
        const controlPrices = await ControlPrice.find();
        res.json(controlPrices);
    } catch (err) {
        res.status(500).json({
            message: "Error fetching control prices", 
            error: err.message
        });
    }
};

export const getControlPricesCropsID = async (req, res) => {
    try {
        const ControlPriceID = req.params.ControlPriceID;
        const controlPrice = await ControlPrice.findOne({ ControlPriceID: ControlPriceID });
        
        if (controlPrice) {
            res.json(controlPrice);
        } else {
            res.status(404).json({ message: "Control Price not found" });
        }
    } catch (error) {
        res.status(500).json({ 
            message: "Error fetching control price", 
            error: error.message 
        });
    }
};

export const deleteControlPriceCrops = async (req, res) => {
    try {
        const ControlPriceID = req.params.ControlPriceID;
        const result = await ControlPrice.deleteOne({ ControlPriceID: ControlPriceID });
        
        if (result.deletedCount > 0) {
            res.json({ message: "Control Price deleted successfully" });
        } else {
            res.status(404).json({ message: "Control Price not found" });
        }
    } catch (err) {
        res.status(500).json({ 
            message: "Error deleting control price", 
            error: err.message 
        });
    }
};

export const updateControlPriceCrops = async (req, res) => {
    try {
        const ControlPriceID = req.params.ControlPriceID;
        const updatedData = req.body;
        
        const result = await ControlPrice.updateOne(
            { ControlPriceID: ControlPriceID }, 
            updatedData
        );
        
        if (result.matchedCount > 0) {
            res.json({ message: "Control Price updated successfully" });
        } else {
            res.status(404).json({ message: "Control Price not found" });
        }
    } catch (err) {
        res.status(500).json({ 
            message: "Error updating control price", 
            error: err.message 
        });
    }
};

export const searchControlPriceCrops = async (req, res) => {
    try {
        const searchQuery = req.params.query;
        
        // Validate search query
        if (!searchQuery || searchQuery.trim() === '') {
            return res.status(400).json({
                message: "Search query is required"
            });
        }

        const results = await ControlPrice.find({
            $or: [
                { ControlPriceCropName: { $regex: searchQuery, $options: 'i' } },
                { ControlPriceID: { $regex: searchQuery, $options: 'i' } },
            ]
        });

        res.json({
            message: "Search completed successfully",
            count: results.length,
            data: results
        });

    } catch (error) {
        res.status(500).json({
            message: "Error searching control prices",
            error: error.message
        });
    }
};
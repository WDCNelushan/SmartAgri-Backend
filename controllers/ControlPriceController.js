import ControlPrice from "../models/ControlPrice.js";

export const addControlPriceCrops = async (req, res) => {

    const newControlPriceData = req.body;
    const newControlPrice = new ControlPrice(newControlPriceData);

    await newControlPrice.save()
    .then(() => {
        res.json(
            {message: "Control Price Added Successfully"}
        )
    })
    .catch((err) => {
        res.status(500).json(
            {message: "Error adding control price", error: err.message}
        )
    });
}


export const getControlPricesAllCrops = async (req, res) => {
    
    ControlPrice.find()
    .then((controlPrices) => {
        res.json(controlPrices);
    })
    .catch((err) => {
        res.status(500).json(
            {message: "Error fetching control prices", error: err.message}
        )
    });
}

export const getControlPricesCropsID = async (req, res) => {
    let ControlPriceID = req.params.ControlPriceID;

    try{
        const controlPrice = await ControlPrice.findOne({ ControlPriceID: ControlPriceID });
        if(controlPrice){
            res.json(controlPrice);
        } else {
            res.status(404).json({ message: "Control Price not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Error fetching control price", error: error.message });
    }
}

export function deleteControlPriceCrops(req, res) {
    let ControlPriceID = req.params.ControlPriceID;
    ControlPrice.deleteOne({ ControlPriceID: ControlPriceID })
    .then(() => {
        res.json({ message: "Control Price deleted successfully" });
    })
    .catch((err) => {
        res.status(500).json({ message: "Error deleting control price", error: err.message });
    })

}

export function updateControlPriceCrops(req, res) {

    const ControlPriceID = req.params.ControlPriceID;
    const updatedData = req.body;
    ControlPrice.updateOne({ ControlPriceID: ControlPriceID }, updatedData)
    .then(() => {
        res.json({ message: "Control Price updated successfully" });
    })
    .catch((err) => {
        res.status(500).json({ message: "Error updating control price", error: err.message });
    });
}

export async function searchControlPriceCrops(req, res) {
    const searchQuery = req.params.query;
    
    try {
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
            list: results
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
}

import ControlPrice from "../models/ControlPrice.js";
import azureControlPriceBlobService from "../services/azureControlPriceBlobService.js";
import NotificationService from "../services/notificationService.js";

export const addControlPriceCrops = async (req, res) => {
    try {

        let cropImageUrl = null;

        // Handle crop image upload if file is provided
        if (req.file) {
            const folderPath = `controlprices/${new Date().getFullYear()}/${new Date().getMonth() + 1}`;
            const uploadResult = await azureControlPriceBlobService.uploadFile(req.file, folderPath);
            cropImageUrl = uploadResult.url;
        }

        // Create control price data
        const newControlPriceData = {
            ...req.body,
            ControlPriceCropImage: cropImageUrl || req.body.ControlPriceCropImage
        };

        const newControlPrice = new ControlPrice(newControlPriceData);
        
        await newControlPrice.save();
        
        res.status(201).json({
            message: "Control Price Added Successfully",
            controlPriceId: newControlPrice.ControlPriceID,
            cropImageUrl: cropImageUrl,
            controlPrice: newControlPrice
        });
        
    } catch (error) {
        console.error("Error creating control price:", error);
        res.status(500).json({
            message: "Error adding control price", 
            error: error.message
        });
    }
}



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


export async function deleteControlPriceCrops(req, res) {
    try {
        let ControlPriceID = req.params.ControlPriceID;
        
        // Find the control price first to get image URL
        const controlPrice = await ControlPrice.findOne({ ControlPriceID: ControlPriceID });
        
        if (!controlPrice) {
            return res.status(404).json({
                message: "Control Price not found"
            });
        }
        
        // Delete image from Azure blob storage if it exists
        if (controlPrice.ControlPriceCropImage) {
            try {
                const imageBlobName = azureControlPriceBlobService.extractBlobNameFromUrl(controlPrice.ControlPriceCropImage);
                await azureControlPriceBlobService.deleteFile(imageBlobName);
            } catch (deleteError) {
                console.warn("Failed to delete image from Azure:", deleteError.message);
                // Continue with control price deletion even if image deletion fails
            }
        }
        
        // Delete control price from database
        await ControlPrice.deleteOne({ ControlPriceID: ControlPriceID });
        
        res.json({ 
            message: "Control Price and associated image deleted successfully" 
        });
        
    } catch (error) {
        console.error("Error deleting control price:", error);
        res.status(500).json({ 
            message: "Error deleting control price", 
            error: error.message 
        });
    }
}

export async function updateControlPriceCrops(req, res) {
    const ControlPriceID = req.params.ControlPriceID;
    
    try {
        // Find the existing control price
        const existingControlPrice = await ControlPrice.findOne({ ControlPriceID: ControlPriceID });
        
        if (!existingControlPrice) {
            return res.status(404).json({
                message: "Control Price not found"
            });
        }

        let updatedData = { ...req.body };
        
        // Handle crop image upload if file is provided
        if (req.file) {
            // Delete old image if it exists
            if (existingControlPrice.ControlPriceCropImage) {
                try {
                    const oldImageBlobName = azureControlPriceBlobService.extractBlobNameFromUrl(existingControlPrice.ControlPriceCropImage);
                    await azureControlPriceBlobService.deleteFile(oldImageBlobName);
                } catch (deleteError) {
                    console.warn("Failed to delete old image:", deleteError.message);
                }
            }
            
            // Upload new image
            const folderPath = `controlprices/${new Date().getFullYear()}/${new Date().getMonth() + 1}`;
            const uploadResult = await azureControlPriceBlobService.uploadFile(req.file, folderPath);
            updatedData.ControlPriceCropImage = uploadResult.url;
        }
        
        // Store previous price for notification
        const previousPrice = existingControlPrice.ControlPrice;
        
        // Update the control price
        const updatedControlPrice = await ControlPrice.findOneAndUpdate(
            { ControlPriceID: ControlPriceID }, 
            updatedData,
            { new: true }
        );

        // Send notification to farmers if price changed
        try {
            if (updatedData.ControlPrice && updatedData.ControlPrice !== previousPrice) {
                await NotificationService.notifyControlPriceChange(
                    {
                        ...updatedControlPrice.toObject(),
                        previousPrice: previousPrice,
                        cropType: updatedControlPrice.CropType
                    },
                    req.user
                );
            }
        } catch (notificationError) {
            console.error('Error sending control price change notification:', notificationError);
            // Don't fail the update if notification fails
        }
        
        res.json({ 
            message: "Control Price updated successfully",
            controlPrice: updatedControlPrice
        });
        
    } catch (error) {
        console.error("Error updating control price:", error);
        res.status(500).json({ 
            message: "Error updating control price", 
            error: error.message 
        });
    }
}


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
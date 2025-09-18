import Crop from '../models/crops.js';

export async function createCrop(req, res) {
    try{
        // Automatically set farmerId from the authenticated user's MongoDB ObjectID
        const cropData = {
            ...req.body,
            farmerId: req.user._id || req.user.id  // Use MongoDB ObjectID as farmerId
        };
        
        const crop = new Crop(cropData);
        await crop.save();
        res.json({
            message: "crop created",
            cropId: crop.cropID,
            farmerId: crop.farmerId
        })
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}
export async function getCrops(req, res) {

    try{
        const cropList = await Crop.find();
        res.json({
            list: cropList
        })
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}

export async function deleteCrop(req, res) {
   try{
       // Find the crop first to verify ownership
       const crop = await Crop.findOne({cropID: req.params.cropId});
       
       if (!crop) {
           return res.status(404).json({
               message: "Crop not found"
           });
       }
       
       // Verify that the authenticated user owns this crop (using MongoDB ObjectID)
       if (crop.farmerId !== (req.user._id || req.user.id)) {
           return res.status(403).json({
               message: "You can only delete your own crops"
           });
       }
       
       await Crop.deleteOne({cropID: req.params.cropId});
       res.json({
           message: "Crop deleted successfully"
       });
   }catch(error){
       res.status(400).json({
           message: error.message
       });
   }
}

export async function updateCrop(req, res) {
    const cropId = req.params.cropId;
    const updateData = req.body;

    try {
        // Find the crop first to verify ownership
        const crop = await Crop.findOne({cropID: cropId});
        
        if (!crop) {
            return res.status(404).json({
                message: "Crop not found"
            });
        }
        
        // Verify that the authenticated user owns this crop (using MongoDB ObjectID)
        if (crop.farmerId !== (req.user._id || req.user.id)) {
            return res.status(403).json({
                message: "You can only update your own crops"
            });
        }
        
        await Crop.updateOne({cropID: cropId}, updateData);
        res.json({
            message: "Crop updated successfully"
        });
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}

export async function getCropById(req, res) {
    const cropId = req.params.cropId;

    try {
        const crop = await Crop.findOne({cropID: cropId});
        
        if (!crop) {
            res.status(404).json({
                message: "Crop not found"
            });
        } else {
            res.json({
                crop: crop
            });
        }
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}

export async function searchCrops(req, res) {
    const searchQuery = req.params.query;
    
    try {
        // Validate search query
        if (!searchQuery || searchQuery.trim() === '') {
            return res.status(400).json({
                message: "Search query is required"
            });
        }

        const crops = await Crop.find({
            $or: [
                { name: { $regex: searchQuery, $options: 'i' } },
                { cropID: { $regex: searchQuery, $options: 'i' } },
                { state: { $regex: searchQuery, $options: 'i' } }
            ]
        });

        res.json({
            message: "Search completed successfully",
            count: crops.length,
            list: crops
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
}

export async function getOwnCrop(req, res) {
 
    try {
        // Check if user is authenticated
        if (!req.user) {
            return res.status(401).json({
                message: "User not authenticated"
            });
        }

        // Use MongoDB ObjectID as farmerId
        const farmerId = req.user._id || req.user.id;
        
        // Log for debugging
        console.log("Farmer ID:", farmerId);
        console.log("User object:", req.user);
        
        const crops = await Crop.find({ farmerId: farmerId });
        
        res.json({
            message: "Own crops retrieved successfully",
            count: crops.length,
            farmerId: farmerId,
            list: crops
        });
    } catch (error) {
        console.error("Error in getOwnCrop:", error);
        res.status(400).json({
            message: error.message
        });
    }
    
}

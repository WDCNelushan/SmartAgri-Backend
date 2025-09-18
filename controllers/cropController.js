import Crop from '../models/crops.js';
import azureBlobService from '../services/azureBlobService.js';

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

export async function createCropWithImages(req, res) {
    try {
        // Automatically set farmerId from the authenticated user's MongoDB ObjectID
        const farmerId = req.user._id || req.user.id;
        
        let mainImageUrl = null;
        let additionalImageUrls = [];

        // Handle main image upload
        if (req.files && req.files.main_image && req.files.main_image[0]) {
            const mainImageFile = req.files.main_image[0];
            const folderPath = `crops/${new Date().getFullYear()}/${new Date().getMonth() + 1}`;
            const uploadResult = await azureBlobService.uploadFile(mainImageFile, folderPath);
            mainImageUrl = uploadResult.url;
        }

        // Handle additional images upload
        if (req.files && req.files.additional_images) {
            const folderPath = `crops/${new Date().getFullYear()}/${new Date().getMonth() + 1}`;
            const uploadResults = await azureBlobService.uploadMultipleFiles(req.files.additional_images, folderPath);
            additionalImageUrls = uploadResults.map(result => result.url);
        }

        // Create crop data
        const cropData = {
            ...req.body,
            farmerId: farmerId,
            main_image: mainImageUrl,
            additional_images: additionalImageUrls
        };
        
        const crop = new Crop(cropData);
        await crop.save();
        
        res.status(201).json({
            message: "Crop created successfully with images",
            cropId: crop.cropID,
            farmerId: crop.farmerId,
            mainImageUrl: mainImageUrl,
            additionalImages: additionalImageUrls,
            crop: crop
        });
    } catch (error) {
        console.error("Error creating crop with images:", error);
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
       
       // Delete images from Azure blob storage
       try {
           const imagesToDelete = [];
           
           // Add main image to deletion list
           if (crop.main_image) {
               imagesToDelete.push(azureBlobService.extractBlobNameFromUrl(crop.main_image));
           }
           
           // Add additional images to deletion list
           if (crop.additional_images && crop.additional_images.length > 0) {
               const additionalImageBlobNames = crop.additional_images.map(url => 
                   azureBlobService.extractBlobNameFromUrl(url)
               );
               imagesToDelete.push(...additionalImageBlobNames);
           }
           
           // Delete all images from Azure
           if (imagesToDelete.length > 0) {
               await azureBlobService.deleteMultipleFiles(imagesToDelete);
           }
       } catch (deleteError) {
           console.warn("Failed to delete some images from Azure:", deleteError.message);
           // Continue with crop deletion even if image deletion fails
       }
       
       // Delete crop from database
       await Crop.deleteOne({cropID: req.params.cropId});
       res.json({
           message: "Crop and associated images deleted successfully"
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

export async function updateCropWithImages(req, res) {
    const cropId = req.params.cropId;
    
    try {
        // Find the crop first to verify ownership
        const existingCrop = await Crop.findOne({cropID: cropId});
        
        if (!existingCrop) {
            return res.status(404).json({
                message: "Crop not found"
            });
        }
        
        // Verify that the authenticated user owns this crop
        if (existingCrop.farmerId !== (req.user._id || req.user.id)) {
            return res.status(403).json({
                message: "You can only update your own crops"
            });
        }

        let updateData = { ...req.body };
        
        // Handle main image upload
        if (req.files && req.files.main_image && req.files.main_image[0]) {
            // Delete old main image if it exists
            if (existingCrop.main_image) {
                try {
                    const oldImageBlobName = azureBlobService.extractBlobNameFromUrl(existingCrop.main_image);
                    await azureBlobService.deleteFile(oldImageBlobName);
                } catch (deleteError) {
                    console.warn("Failed to delete old main image:", deleteError.message);
                }
            }
            
            // Upload new main image
            const mainImageFile = req.files.main_image[0];
            const folderPath = `crops/${new Date().getFullYear()}/${new Date().getMonth() + 1}`;
            const uploadResult = await azureBlobService.uploadFile(mainImageFile, folderPath);
            updateData.main_image = uploadResult.url;
        }

        // Handle additional images upload
        if (req.files && req.files.additional_images) {
            // Delete old additional images if they exist
            if (existingCrop.additional_images && existingCrop.additional_images.length > 0) {
                try {
                    const oldImageBlobNames = existingCrop.additional_images.map(url => 
                        azureBlobService.extractBlobNameFromUrl(url)
                    );
                    await azureBlobService.deleteMultipleFiles(oldImageBlobNames);
                } catch (deleteError) {
                    console.warn("Failed to delete old additional images:", deleteError.message);
                }
            }
            
            // Upload new additional images
            const folderPath = `crops/${new Date().getFullYear()}/${new Date().getMonth() + 1}`;
            const uploadResults = await azureBlobService.uploadMultipleFiles(req.files.additional_images, folderPath);
            updateData.additional_images = uploadResults.map(result => result.url);
        }
        
        // Update the crop
        const updatedCrop = await Crop.findOneAndUpdate(
            {cropID: cropId}, 
            updateData,
            { new: true }
        );
        
        res.json({
            message: "Crop updated successfully with images",
            crop: updatedCrop
        });
    } catch (error) {
        console.error("Error updating crop with images:", error);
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

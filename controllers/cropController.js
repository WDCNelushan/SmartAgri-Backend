import Crop from '../models/crops.js';
import azureBlobService from '../services/azureBlobService.js';

export async function createCrop(req, res) {
    try {
        // Automatically set farmerId from the authenticated user's MongoDB ObjectID
        const farmerId = req.user._id || req.user.id;
        
        // Validate that we have the farmer's name
        if (!req.user.name) {
            return res.status(400).json({
                message: "Farmer name is required but not found in user data"
            });
        }
        
        let mainImageUrl = null;
        let additionalImageUrls = [];

        // Handle main image upload if files are provided
        if (req.files && req.files.main_image && req.files.main_image[0]) {
            const mainImageFile = req.files.main_image[0];
            const folderPath = `crops/${new Date().getFullYear()}/${new Date().getMonth() + 1}`;
            const uploadResult = await azureBlobService.uploadFile(mainImageFile, folderPath);
            mainImageUrl = uploadResult.url;
        }

        // Handle additional images upload if files are provided
        if (req.files && req.files.additional_images) {
            const folderPath = `crops/${new Date().getFullYear()}/${new Date().getMonth() + 1}`;
            const uploadResults = await azureBlobService.uploadMultipleFiles(req.files.additional_images, folderPath);
            additionalImageUrls = uploadResults.map(result => result.url);
        }

        // Create crop data
        const cropData = {
            ...req.body,
            farmerId: farmerId,
            farmerName: req.user.name, // Add farmer's name from authenticated user
            main_image: mainImageUrl,
            additional_images: additionalImageUrls
        };
        
        const crop = new Crop(cropData);
        await crop.save();
        
        res.status(201).json({
            message: "Crop created successfully",
            cropId: crop.cropID,
            farmerId: crop.farmerId,
            farmerName: crop.farmerName,
            mainImageUrl: mainImageUrl,
            additionalImages: additionalImageUrls,
            crop: crop
        });
    } catch (error) {
        console.error("Error creating crop:", error);
        res.status(400).json({
            message: error.message
        });
    }
}
// export async function getCrops(req, res) {

//     try{
//         const cropList = await Crop.find();
//         res.json({
//             list: cropList
//         })
//     } catch (error) {
//         res.status(400).json({
//             message: error.message
//         });
//     }
// }


import User from '../models/users.js'; // The actual model is 'User', collection is 'users'

export async function getCrops(req, res) {
  try {
    // Step 1: Find all active (non-deactivated) farmer IDs
    const activeFarmers = await User.find(
      { isDeactivated: { $ne: true } ,
        isBlocked: { $ne: true }}, 
      { _id: 1 } // Only get IDs
    );
    
    const activeFarmerIds = activeFarmers.map(f => f._id);

    // Step 2: Find only crops from active farmers AND approved state
    const crops = await Crop.find({
      farmerId: { $in: activeFarmerIds },
      state: 'Approv' // Also fix typo here if needed
    })
      .populate({
        path: 'farmerId',
        model: User,
        select: 'name email phone district profilePic farmerDetails.status'
      })
      .lean();

    res.json({
      success: true,
      list: crops,
      totalCount: crops.length
    });
  } catch (error) {
    console.error("Error fetching crops:", error);
    
    if (error.message.includes('MissingSchemaError')) {
      return res.status(500).json({
        success: false,
        message: "Failed to load farmer data. Please check model configuration."
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to fetch crops"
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
       const currentUserId = String(req.user._id || req.user.id);
       const cropOwnerId = String(crop.farmerId);
       
       if (cropOwnerId !== currentUserId) {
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
    
    try {
        // Find the crop first to verify ownership
        const existingCrop = await Crop.findOne({cropID: cropId});
        
        if (!existingCrop) {
            return res.status(404).json({
                message: "Crop not found"
            });
        }
        
        // Verify that the authenticated user owns this crop
        const currentUserId = String(req.user._id || req.user.id);
        const cropOwnerId = String(existingCrop.farmerId);
        
        if (cropOwnerId !== currentUserId) {
            return res.status(403).json({
                message: "You can only update your own crops"
            });
        }

        let updateData = { ...req.body };
        
        // Handle main image upload if files are provided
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

        // Handle additional images upload if files are provided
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
            message: "Crop updated successfully",
            crop: updatedCrop
        });
    } catch (error) {
        console.error("Error updating crop:", error);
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

        // Create advanced search criteria
        const searchCriteria = {
            $or: [
                // Search by crop name
                { name: { $regex: searchQuery, $options: 'i' } },
                // Search by farmer name
                { farmerName: { $regex: searchQuery, $options: 'i' } },
                // Search by crop state/status
                { state: { $regex: searchQuery, $options: 'i' } },
                // Search by description
                { description: { $regex: searchQuery, $options: 'i' } }
            ]
        };

        // If the search query is a number, also search by price ranges and quantity
        if (!isNaN(searchQuery)) {
            const numericQuery = parseFloat(searchQuery);
            searchCriteria.$or.push(
                // Search by exact price
                { price: numericQuery },
                // Search by exact control price
                { ControlPrice: numericQuery },
                // Search by exact quantity
                { quantity: numericQuery },
                // Search by price range (±10% of searched value)
                { 
                    price: {
                        $gte: numericQuery * 0.9,
                        $lte: numericQuery * 1.1
                    }
                },
                // Search by control price range (±10% of searched value)
                { 
                    ControlPrice: {
                        $gte: numericQuery * 0.9,
                        $lte: numericQuery * 1.1
                    }
                }
            );
        }

        // Execute the search with sorting (most recent first)
        const crops = await Crop.find(searchCriteria)
            .sort({ _id: -1 }) // Sort by creation time (newest first)
            .lean(); // Use lean() for better performance

        // Group results by search relevance
        const results = {
            exactMatches: [],
            partialMatches: [],
            numericMatches: []
        };

        const lowerSearchQuery = searchQuery.toLowerCase();

        crops.forEach(crop => {
            // Check for exact matches
            if (
                crop.name?.toLowerCase() === lowerSearchQuery ||
                crop.farmerName?.toLowerCase() === lowerSearchQuery ||
                crop.state?.toLowerCase() === lowerSearchQuery
            ) {
                results.exactMatches.push(crop);
            }
            // Check for numeric matches
            else if (!isNaN(searchQuery) && (
                crop.price === parseFloat(searchQuery) ||
                crop.ControlPrice === parseFloat(searchQuery) ||
                crop.quantity === parseFloat(searchQuery)
            )) {
                results.numericMatches.push(crop);
            }
            // Otherwise, it's a partial match
            else {
                results.partialMatches.push(crop);
            }
        });

        // Combine results with exact matches first
        const sortedResults = [
            ...results.exactMatches,
            ...results.numericMatches,
            ...results.partialMatches
        ];

        res.json({
            message: "Advanced search completed successfully",
            searchQuery: searchQuery,
            totalCount: crops.length,
            exactMatches: results.exactMatches.length,
            partialMatches: results.partialMatches.length,
            numericMatches: results.numericMatches.length,
            searchFields: [
                "Crop Name",
                "Farmer Name",
                "State/Status",
                "Description",
                "Price",
                "Control Price",
                "Quantity"
            ],
            list: sortedResults
        });

    } catch (error) {
        console.error("Error in advanced search:", error);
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

export async function advancedSearchCrops(req, res) {
    try {
        const {
            name,
            farmerName,
            farmerId,
            state,
            minPrice,
            maxPrice,
            minQuantity,
            maxQuantity,
            harvestDateFrom,
            harvestDateTo,
            isTransportProvided,
            sortBy = 'createdAt',
            sortOrder = 'desc',
            page = 1,
            limit = 10
        } = req.query;

        // Build search criteria object
        let searchCriteria = {};

        // Text-based searches (case insensitive)
        if (name) {
            searchCriteria.name = { $regex: name, $options: 'i' };
        }
        
        if (farmerName) {
            searchCriteria.farmerName = { $regex: farmerName, $options: 'i' };
        }
        
        if (farmerId) {
            searchCriteria.farmerId = farmerId;
        }
        
        if (state) {
            searchCriteria.state = { $regex: state, $options: 'i' };
        }

        // Price range filtering
        if (minPrice || maxPrice) {
            searchCriteria.price = {};
            if (minPrice) searchCriteria.price.$gte = parseFloat(minPrice);
            if (maxPrice) searchCriteria.price.$lte = parseFloat(maxPrice);
        }

        // Quantity range filtering
        if (minQuantity || maxQuantity) {
            searchCriteria.quantity = {};
            if (minQuantity) searchCriteria.quantity.$gte = parseInt(minQuantity);
            if (maxQuantity) searchCriteria.quantity.$lte = parseInt(maxQuantity);
        }

        // Date range filtering
        if (harvestDateFrom || harvestDateTo) {
            searchCriteria.harvestDate = {};
            if (harvestDateFrom) searchCriteria.harvestDate.$gte = new Date(harvestDateFrom);
            if (harvestDateTo) searchCriteria.harvestDate.$lte = new Date(harvestDateTo);
        }

        // Transport filter
        if (isTransportProvided !== undefined) {
            searchCriteria.isTransportProvided = isTransportProvided === 'true';
        }

        // Pagination setup
        const pageNumber = parseInt(page);
        const limitNumber = parseInt(limit);
        const skip = (pageNumber - 1) * limitNumber;

        // Sorting setup
        const sortOptions = {};
        sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

        // Execute search with pagination
        const [crops, totalCount] = await Promise.all([
            Crop.find(searchCriteria)
                .sort(sortOptions)
                .skip(skip)
                .limit(limitNumber)
                .lean(),
            Crop.countDocuments(searchCriteria)
        ]);

        // Calculate pagination info
        const totalPages = Math.ceil(totalCount / limitNumber);
        const hasNextPage = pageNumber < totalPages;
        const hasPrevPage = pageNumber > 1;

        res.json({
            message: "Advanced search completed successfully",
            searchCriteria: searchCriteria,
            pagination: {
                currentPage: pageNumber,
                totalPages: totalPages,
                totalItems: totalCount,
                itemsPerPage: limitNumber,
                hasNextPage: hasNextPage,
                hasPrevPage: hasPrevPage
            },
            sorting: {
                sortBy: sortBy,
                sortOrder: sortOrder
            },
            list: crops
        });

    } catch (error) {
        console.error("Error in advanced search:", error);
        res.status(500).json({
            message: error.message
        });
    }
}

// Update stock quantity endpoint
export async function updateStock(req, res) {
    try {
        const { quantity } = req.body;
        const cropId = req.params.cropId;

        // Validate quantity
        if (quantity === undefined || !Number.isInteger(quantity) || quantity < 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid quantity (non-negative integer)"
            });
        }

        // Find crop and update quantity
        const crop = await Crop.findOne({ cropID: cropId });
        
        if (!crop) {
            return res.status(404).json({
                success: false,
                message: "Crop not found"
            });
        }

        // Store old quantity for response
        const oldQuantity = crop.quantity;
        
        // Update quantity
        crop.quantity = quantity;
        await crop.save();

        res.status(200).json({
            success: true,
            message: "Stock updated successfully",
            data: {
                cropId: crop.cropID,
                oldQuantity,
                newQuantity: quantity,
                updatedAt: new Date(),
                updatedBy: req.user._id
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Error updating stock",
            error: error.message
        });
    }
}

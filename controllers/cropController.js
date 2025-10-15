import Crop from '../models/crops.js';
import ControlPrice from '../models/ControlPrice.js';  
import azureBlobService from '../services/azureBlobService.js';
import NotificationService from "../services/notificationService.js";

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

        // Create crop data with automatic approval
        const cropData = {
            ...req.body,
            farmerId: farmerId,
            farmerName: req.user.name, // Add farmer's name from authenticated user
            main_image: mainImageUrl,
            additional_images: additionalImageUrls,
            state: 'Approv' // Automatically approve the crop
        };
        
        const crop = new Crop(cropData);
        await crop.save();

        // === SEND AUTOMATIC APPROVAL NOTIFICATIONS === //
        try {
            // Send crop status change notification to farmer
            await NotificationService.notifyCropStatusChange(
                { ...crop.toObject(), previousStatus: 'NotApprov' },
                { _id: 'system', name: 'System', role: 'system' },
                'approved'
            );

            // Notify buyers about favorite crop availability
            const User = (await import('../models/users.js')).default;
            const buyers = await User.find({ 
                role: 'buyer', 
                isBlocked: false,
                'buyerDetails.favoriteCrops': { $in: [crop.name] }
            });
            
            if (buyers.length > 0) {
                const buyerIds = buyers.map(buyer => buyer._id);
                await NotificationService.notifyFavoriteCropAvailable({
                    cropType: crop.name,
                    farmerName: crop.farmerName,
                    cropId: crop.cropID
                }, buyerIds);
            }
        } catch (notificationError) {
            console.warn("Failed to send automatic approval notifications:", notificationError.message);
        }
        
        res.status(201).json({
            message: "Crop created and automatically approved successfully",
            cropId: crop.cropID,
            farmerId: crop.farmerId,
            farmerName: crop.farmerName,
            status: crop.state,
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
        
        // Store previous status for notification
        const previousStatus = existingCrop.status;
        
        // Check for price deviation if price is being updated
        let priceDeviationDetails = null;
        if (updateData.price && updateData.price !== existingCrop.price) {
            try {
                // Find control price for this crop type
                const controlPrice = await ControlPrice.findOne({
                    ControlPriceCropName: { $regex: new RegExp(existingCrop.cropType, 'i') }
                });
                
                if (controlPrice && controlPrice.ControlPrice) {
                    const farmerPrice = parseFloat(updateData.price);
                    const controlPriceValue = parseFloat(controlPrice.ControlPrice);
                    const deviationPercentage = Math.abs((farmerPrice - controlPriceValue) / controlPriceValue * 100);
                    
                    // Check if deviation is significant (above 15%)
                    if (deviationPercentage > 15) {
                        priceDeviationDetails = {
                            controlPrice: controlPriceValue,
                            type: farmerPrice > controlPriceValue ? 'above' : 'below',
                            percentage: deviationPercentage.toFixed(2)
                        };
                    }
                }
            } catch (priceCheckError) {
                console.error('Error checking price deviation:', priceCheckError);
            }
        }
        
        // Update the crop
        const updatedCrop = await Crop.findOneAndUpdate(
            {cropID: cropId}, 
            updateData,
            { new: true }
        );

        // Send notification if status changed and it's being updated by an officer
        try {
            if (updateData.status && updateData.status !== previousStatus && 
                ['admin', 'agriOfficer'].includes(req.user.role)) {
                await NotificationService.notifyCropStatusChange(
                    { ...updatedCrop.toObject(), previousStatus }, 
                    req.user, 
                    updateData.status
                );
            }
        } catch (notificationError) {
            console.error('Error sending crop status change notification:', notificationError);
            // Don't fail the update if notification fails
        }

        // Send price deviation notification if detected
        try {
            if (priceDeviationDetails) {
                await NotificationService.notifyPriceDeviation(
                    {
                        ...updatedCrop.toObject(),
                        farmerId: updatedCrop.farmerId,
                        cropType: updatedCrop.cropType,
                        price: updatedCrop.price
                    },
                    priceDeviationDetails
                );
            }
        } catch (priceNotificationError) {
            console.error('Error sending price deviation notification:', priceNotificationError);
            // Don't fail the update if notification fails
        }
        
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
// Approve or reject crop (Officers only)
export async function approveCrop(req, res) {
    try {
        // Only officers can approve/reject crops
        if (!['admin', 'agriOfficer'].includes(req.user.role)) {
            return res.status(403).json({
                message: "Only agricultural officers and admins can approve crops"
            });
        }

        const { cropId } = req.params;
        const { status, rejectionReason } = req.body;

        // Validate status
        const validStatuses = ['approved', 'rejected', 'pending'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status. Must be 'approved', 'rejected', or 'pending'"
            });
        }

        // Find the crop
        const crop = await Crop.findOne({ cropID: cropId });
        if (!crop) {
            return res.status(404).json({
                message: "Crop not found"
            });
        }

        const previousStatus = crop.status;
        
        // Update crop status
        const updateData = { status };
        if (status === 'rejected' && rejectionReason) {
            updateData.rejectionReason = rejectionReason;
        }

        const updatedCrop = await Crop.findOneAndUpdate(
            { cropID: cropId },
            updateData,
            { new: true }
        );

        // Send notification to farmer
        try {
            await NotificationService.notifyCropStatusChange(
                { ...updatedCrop.toObject(), previousStatus },
                req.user,
                status
            );

            // If crop is approved, notify buyers about favorite crop availability
            if (status === 'approved') {
                const User = (await import('../models/users.js')).default;
                const buyers = await User.find({ 
                    role: 'buyer', 
                    isBlocked: false,
                    'buyerDetails.favoriteCrops': { $in: [updatedCrop.name] }
                });
                
                if (buyers.length > 0) {
                    const buyerIds = buyers.map(buyer => buyer._id);
                    await NotificationService.notifyFavoriteCropAvailable({
                        cropType: updatedCrop.name,
                        farmerName: updatedCrop.farmerName || 'Unknown Farmer',
                        cropId: updatedCrop.cropID
                    }, buyerIds);
                }
            }
        } catch (notificationError) {
            console.error('Error sending crop approval notification:', notificationError);
        }

        res.status(200).json({
            message: `Crop ${status} successfully`,
            crop: updatedCrop
        });

    } catch (error) {
        console.error("Error approving/rejecting crop:", error);
        res.status(500).json({
            message: error.message
        });
    }
}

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

        // === CHECK FOR LOW STOCK AND SEND NOTIFICATION === //
        const LOW_STOCK_THRESHOLD = 10; // Define low stock threshold
        if (quantity <= LOW_STOCK_THRESHOLD && quantity > 0) {
            try {
                await NotificationService.notifyLowStock(
                    crop._id,
                    crop.cropID,
                    crop.name,
                    quantity,
                    crop.farmer
                );
            } catch (notificationError) {
                console.warn("Failed to send low stock notification:", notificationError.message);
            }
        }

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

// Function to detect pricing anomalies and notify agri officers
export async function detectPricingAnomalies(req, res) {
    try {
        // Get all control prices
        const controlPrices = await ControlPrice.find({});
        const anomalies = [];

        for (const controlPrice of controlPrices) {
            // Find all crops of this type
            const crops = await Crop.find({
                cropType: { $regex: new RegExp(controlPrice.ControlPriceCropName, 'i') },
                price: { $exists: true, $ne: null }
            });

            if (crops.length > 0) {
                const controlPriceValue = parseFloat(controlPrice.ControlPrice);
                let totalDeviation = 0;
                let deviationCount = 0;
                let affectedFarmers = [];

                crops.forEach(crop => {
                    const cropPrice = parseFloat(crop.price);
                    const deviation = Math.abs((cropPrice - controlPriceValue) / controlPriceValue * 100);
                    
                    if (deviation > 20) { // Anomaly threshold: 20% deviation
                        totalDeviation += deviation;
                        deviationCount++;
                        affectedFarmers.push({
                            farmerId: crop.farmerId,
                            farmerName: crop.farmerName,
                            cropPrice: cropPrice,
                            deviation: deviation.toFixed(2)
                        });
                    }
                });

                // If more than 30% of farmers have significant deviation, it's an anomaly
                if (deviationCount > 0 && (deviationCount / crops.length) > 0.3) {
                    const averageDeviation = (totalDeviation / deviationCount).toFixed(2);
                    
                    const anomaly = {
                        cropType: controlPrice.ControlPriceCropName,
                        controlPriceId: controlPrice._id,
                        averageDeviation: averageDeviation,
                        affectedFarmers: affectedFarmers.length,
                        totalFarmers: crops.length,
                        affectedPercentage: ((affectedFarmers.length / crops.length) * 100).toFixed(2),
                        farmerDetails: affectedFarmers
                    };

                    anomalies.push(anomaly);

                    // Send notification to agri officers
                    try {
                        await NotificationService.notifyPricingAnomaly({
                            cropType: controlPrice.ControlPriceCropName,
                            controlPriceId: controlPrice._id,
                            averageDeviation: averageDeviation,
                            affectedFarmers: affectedFarmers.length
                        });
                    } catch (notificationError) {
                        console.error('Error sending pricing anomaly notification:', notificationError);
                    }
                }
            }
        }

        res.json({
            success: true,
            message: "Pricing anomaly detection completed",
            anomaliesDetected: anomalies.length,
            anomalies: anomalies
        });

    } catch (error) {
        console.error("Error detecting pricing anomalies:", error);
        res.status(500).json({
            success: false,
            message: "Error detecting pricing anomalies",
            error: error.message
        });
    }
}

// Function to manually trigger pricing anomaly detection (system/cron job)
export async function systemDetectPricingAnomalies() {
    try {
        console.log('Starting automated pricing anomaly detection...');
        
        const controlPrices = await ControlPrice.find({});
        let anomaliesDetected = 0;

        for (const controlPrice of controlPrices) {
            const crops = await Crop.find({
                cropType: { $regex: new RegExp(controlPrice.ControlPriceCropName, 'i') },
                price: { $exists: true, $ne: null }
            });

            if (crops.length > 0) {
                const controlPriceValue = parseFloat(controlPrice.ControlPrice);
                let totalDeviation = 0;
                let deviationCount = 0;

                crops.forEach(crop => {
                    const cropPrice = parseFloat(crop.price);
                    const deviation = Math.abs((cropPrice - controlPriceValue) / controlPriceValue * 100);
                    
                    if (deviation > 20) {
                        totalDeviation += deviation;
                        deviationCount++;
                    }
                });

                if (deviationCount > 0 && (deviationCount / crops.length) > 0.3) {
                    const averageDeviation = (totalDeviation / deviationCount).toFixed(2);
                    
                    try {
                        await NotificationService.notifyPricingAnomaly({
                            cropType: controlPrice.ControlPriceCropName,
                            controlPriceId: controlPrice._id,  
                            averageDeviation: averageDeviation,
                            affectedFarmers: deviationCount
                        });
                        anomaliesDetected++;
                    } catch (notificationError) {
                        console.error('Error sending pricing anomaly notification:', notificationError);
                    }
                }
            }
        }

        console.log(`Pricing anomaly detection completed. ${anomaliesDetected} anomalies detected.`);
        return { success: true, anomaliesDetected };

    } catch (error) {
        console.error("Error in system pricing anomaly detection:", error);
        return { success: false, error: error.message };
    }
}

// Function to check for crops near harvest and send notifications
export async function checkNearHarvestCrops(req, res) {
    try {
        const DAYS_BEFORE_HARVEST = 7; // Alert 7 days before harvest
        const today = new Date();
        const alertDate = new Date(today.getTime() + (DAYS_BEFORE_HARVEST * 24 * 60 * 60 * 1000));

        // Find crops with harvest dates within the alert period
        const nearHarvestCrops = await Crop.find({
            harvestDate: {
                $gte: today,
                $lte: alertDate
            },
            status: 'approved'
        }).populate('farmer', 'name email');

        let notificationsSent = 0;

        for (const crop of nearHarvestCrops) {
            try {
                const daysUntilHarvest = Math.ceil((crop.harvestDate - today) / (1000 * 60 * 60 * 24));
                
                await NotificationService.notifyNearHarvest(
                    crop._id,
                    crop.cropID,
                    crop.name,
                    crop.harvestDate,
                    daysUntilHarvest,
                    crop.farmer._id
                );
                
                notificationsSent++;
            } catch (notificationError) {
                console.warn(`Failed to send near harvest notification for crop ${crop.cropID}:`, notificationError.message);
            }
        }

        if (res) {
            res.status(200).json({
                success: true,
                message: `Near harvest check completed. ${notificationsSent} notifications sent.`,
                data: {
                    totalCropsChecked: nearHarvestCrops.length,
                    notificationsSent,
                    alertDays: DAYS_BEFORE_HARVEST
                }
            });
        }

        return { success: true, notificationsSent, totalCropsChecked: nearHarvestCrops.length };

    } catch (error) {
        console.error("Error checking near harvest crops:", error);
        if (res) {
            res.status(500).json({
                success: false,
                message: "Error checking near harvest crops",
                error: error.message
            });
        }
        return { success: false, error: error.message };
    }
}

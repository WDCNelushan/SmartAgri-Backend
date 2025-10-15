import Order from "../models/order.js";
import Crop from "../models/crops.js";
import NotificationService from "../services/notificationService.js";
import mongoose from "mongoose";

export async function createOrder(req, res) {
    try{
      //only buyers can place orders
      if(req.user.role !== 'buyer'){
        res.status(403).json({
          message : "Only buyers can create orders"
        })
        return
      }

      const { email, orderedItems, address, phone } = req.body;

      // Check for duplicate order with exact same details
      const existingOrder = await Order.findOne({
        email: email,
        address: address,
        phone: phone,
        'orderedItems.cropId': { $all: orderedItems.map(item => item.cropId) },
        'orderedItems.quantity': { $all: orderedItems.map(item => item.quantity) }
      });

      if (existingOrder) {
        return res.status(400).json({
          message: "Duplicate order detected. This exact order already exists in the system."
        });
      }

      // Validate crop existence and available quantity
      for(let item of orderedItems) {
        const crop = await Crop.findOne({ cropID: item.cropId });
        if(!crop) {
          return res.status(404).json({
            message: `Crop with ID ${item.cropId} not found`
          });
        }
        if(crop.quantity < item.quantity) {
          return res.status(400).json({
            message: `Not enough quantity available for crop ${crop.name}. Available: ${crop.quantity}, Requested: ${item.quantity}`
          });
        }
      }


// Generate orderId
      const latestOrder = await Order.find().sort({date : -1}).limit(1)

      let orderId;

      if(latestOrder.length == 0){

        orderId = "SMG0001"

      }else{

        const currentOrderId = latestOrder[0].orderId
        const numberString = currentOrderId.replace("SMG"," ")
        const number = parseInt(numberString)
        const newNumber = (number + 1).toString().padStart(4,"0")
        orderId = "SMG" + newNumber
      }
        const newOrderData = req.body

        newOrderData.orderId = orderId

        //newOrderData.email = req.user.email

        const order = new Order(newOrderData)

        await order.save()

        // Send notifications to farmers about new orders
        try {
          for (let item of orderedItems) {
            const crop = await Crop.findOne({ cropID: item.cropId });
            if (crop && crop.farmerId) {
              // Convert string IDs to ObjectIds for MongoDB
              let farmerObjectId;
              let buyerObjectId;
              let orderObjectId;
              
              try {
                // Handle farmerId - could be string or ObjectId
                farmerObjectId = mongoose.Types.ObjectId.isValid(crop.farmerId) 
                  ? new mongoose.Types.ObjectId(crop.farmerId)
                  : new mongoose.Types.ObjectId(); // fallback if invalid
                
                // Handle buyer ID
                buyerObjectId = req.user && req.user._id 
                  ? new mongoose.Types.ObjectId(req.user._id)
                  : new mongoose.Types.ObjectId(); // fallback
                
                // Handle order ID
                orderObjectId = new mongoose.Types.ObjectId(order._id);
                
              } catch (idError) {
                console.error('Error converting IDs to ObjectId:', idError);
                continue; // skip this notification if ID conversion fails
              }
              
              // Structure data to match notifyNewOrder expectations
              const orderData = {
                _id: orderObjectId,
                orderId: order.orderId,
                farmerId: farmerObjectId,
                cropType: crop.name,  // notifyNewOrder expects 'cropType'
                quantity: item.quantity,
                unit: 'kg',  // notifyNewOrder expects 'unit'
                totalAmount: crop.price * item.quantity,
                createdAt: order.date,  // notifyNewOrder expects 'createdAt'
                pickupLocation: order.address, // For driver notifications
                deliveryLocation: order.address, // For driver notifications
                driverId: order.driverId // Include driver ID
              };
              
              const buyerData = {
                _id: buyerObjectId,
                email: req.user?.email || order.email,
                name: req.user?.name || req.user?.email || order.email
              };
              
              console.log('Sending farmer notification with data:', { 
                farmerId: farmerObjectId.toString(), 
                buyerId: buyerObjectId.toString(),
                orderId: order.orderId,
                driverId: order.driverId || 'Not assigned'
              });
              
              // Send notification to farmer
              const farmerResult = await NotificationService.notifyNewOrder(orderData, buyerData);
              console.log('Farmer notification result:', farmerResult.success ? 'SUCCESS' : `FAILED: ${farmerResult.error}`);
            }
          }
          
          // NEW: Send notification to driver if one is assigned during order creation
          if (order.driverId) {
            try {
              const User = (await import('../models/users.js')).default;
              const driverUser = await User.findById(order.driverId);
              
              if (driverUser && driverUser.role === 'driver') {
                console.log('Sending driver notification for new order assignment...');
                
                // Get crop details for driver notification
                const firstCrop = await Crop.findOne({ cropID: orderedItems[0].cropId });
                const totalQuantity = orderedItems.reduce((sum, item) => sum + item.quantity, 0);
                const cropTypes = [];
                
                for (let item of orderedItems) {
                  const crop = await Crop.findOne({ cropID: item.cropId });
                  if (crop) {
                    cropTypes.push(`${item.quantity}kg ${crop.name}`);
                  }
                }
                
                const orderData = {
                  _id: new mongoose.Types.ObjectId(order._id),
                  orderId: order.orderId,
                  pickupLocation: order.address,
                  deliveryLocation: order.address,
                  totalQuantity: totalQuantity,
                  cropTypes: cropTypes.join(', '),
                  customerPhone: order.phone,
                  customerEmail: order.email
                };
                
                const driverData = {
                  _id: driverUser._id,
                  name: driverUser.name,
                  email: driverUser.email
                };
                
                const driverResult = await NotificationService.notifyDriverNewOrderAssignment(orderData, driverData);
                console.log('Driver notification result:', driverResult.success ? 'SUCCESS' : `FAILED: ${driverResult.error}`);
                
                // Log successful driver assignment
                if (driverResult.success) {
                  console.log(`✅ Driver ${driverUser.name} notified about new order assignment: ${order.orderId}`);
                }
              } else {
                console.log(`⚠️ Driver with ID ${order.driverId} not found or not a valid driver`);
              }
            } catch (driverNotificationError) {
              console.error('Error sending driver notification:', driverNotificationError);
              // Don't fail the order creation if driver notification fails
            }
          } else {
            console.log('ℹ️ No driver assigned during order creation');
          }
          
        } catch (notificationError) {
          console.error('Error sending new order notification:', notificationError);
          // Don't fail the order creation if notification fails
        }

        res.json({

          message : "Order created successfully"
        })

        }catch(error){
        res.status(500).json({
  
            message : error.message
        })
    
    }
  }

  export async function getOrders(req, res) {
    try {
      const orders = await Order.find();
      
      // Manually populate crop details
      const populatedOrders = await Promise.all(orders.map(async (order) => {
        const orderObj = order.toObject();
        
        // Populate each ordered item with crop details
        orderObj.orderedItems = await Promise.all(orderObj.orderedItems.map(async (item) => {
          const crop = await Crop.findOne({ cropID: item.cropId });
          return {
            ...item,
            cropDetails: crop ? {
              name: crop.name,
              price: crop.price,
              main_image: crop.main_image,
              description: crop.description,
              farmerId: crop.farmerId
            } : null
          };
        }));
        
        return orderObj;
      }));
      
      res.status(200).json({
        orderList: populatedOrders
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error fetching orders", error: error.message });
    }
  }



  /*export async function updateOrder(req, res) {
    try {
      const { id } = req.params; // order _id passed in URL
      const updateData = req.body;
  
      const updatedOrder = await Order.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true } // returns updated doc
      );
  
      if (!updatedOrder) {
        return res.status(404).json({ message: "Order not found" });
      }
  
      res.status(200).json({
        message: "Order updated successfully",
        order: updatedOrder
      });
  
    } catch (error) {
      console.error(error);
      res.status(500).json({
        message: "Error updating order",
        error: error.message
      });
    }
  }
  */

  // Update order by custom orderId (e.g., SMG0001)
export async function updateOrder(req, res) {
  try {
    const { orderId } = req.params; // custom orderId from URL
    const updatedData = req.body;   // values to update

    // VALIDATION: Check if trying to set status to "ready for pickup" without driver
    if (updatedData.status && 
        (updatedData.status.toLowerCase() === 'ready for pickup' || 
         updatedData.status.toLowerCase() === 'ready_for_pickup')) {
      
      // First, get the current order to check if driver is assigned
      const currentOrder = await Order.findOne({ orderId: orderId });
      
      if (!currentOrder) {
        return res.status(404).json({ message: "Order not found with ID " + orderId });
      }
      
      // Check if driver is assigned (either in current order or being assigned in this update)
      const hasCurrentDriver = currentOrder.driverId && currentOrder.driverId.trim() !== '';
      const hasNewDriver = updatedData.driverId && updatedData.driverId.trim() !== '';
      
      if (!hasCurrentDriver && !hasNewDriver) {
        // Get available drivers to suggest in error response
        try {
          const User = (await import('../models/users.js')).default;
          const availableDrivers = await User.find({ 
            role: 'driver', 
            'driverDetails.isAvailable': true 
          }).select('_id name phone driverDetails.vehicles.vehicleType').limit(5);
          
          return res.status(400).json({
            success: false,
            message: "Cannot set order to 'ready for pickup' without assigning a driver first.",
            errorCode: "DRIVER_REQUIRED",
            orderId: orderId,
            instructions: {
              step1: "First assign a driver to this order using PUT /orders/" + orderId + " with 'driverId' field",
              step2: "Then you can set the status to 'ready for pickup'",
              step3: "Both buyer and driver will receive notifications when order is ready for pickup"
            },
            availableDrivers: availableDrivers.map(driver => ({
              id: driver._id,
              name: driver.name,
              phone: driver.phone,
              vehicleType: driver.driverDetails?.vehicles?.[0]?.vehicleType || 'Unknown'
            })),
            suggestedAction: availableDrivers.length > 0 
              ? `Assign one of the ${availableDrivers.length} available drivers first`
              : "No drivers currently available. Please contact admin to add drivers.",
            apiExample: {
              method: "PUT",
              url: `/orders/${orderId}`,
              body: {
                driverId: "DRIVER_ID_HERE",
                status: "ready for pickup"
              }
            }
          });
        } catch (driverQueryError) {
          // Fallback error response if driver query fails
          return res.status(400).json({
            success: false,
            message: "Cannot set order to 'ready for pickup' without assigning a driver first. Please assign a driver before setting the order as ready for pickup.",
            errorCode: "DRIVER_REQUIRED",
            orderId: orderId,
            instructions: "Use PUT /orders/" + orderId + " with 'driverId' field to assign a driver first"
          });
        }
      }
    }

    const updatedOrder = await Order.findOneAndUpdate(
      { orderId: orderId },         // find by orderId instead of _id
      updatedData,
      { new: true }                 // return the updated document
    );

    if (!updatedOrder) {
      return res.status(404).json({ message: "Order not found with ID " + orderId });
    }

    // Send notifications based on status change
    try {
      if (updatedData.status) {
        // Get buyer information (the person who placed the order)
        const buyerEmail = updatedOrder.email;
        
        // Get user model for finding user details
        const User = (await import('../models/users.js')).default;
        
        // Try to find the buyer by email, if not found create a placeholder ObjectId
        let buyerObjectId;
        try {
          const buyer = await User.findOne({ email: buyerEmail });
          buyerObjectId = buyer ? buyer._id : new mongoose.Types.ObjectId();
        } catch (e) {
          buyerObjectId = new mongoose.Types.ObjectId(); // fallback
        }
        
        // Get crops from the order to find farmers
        const Crop = (await import('../models/crops.js')).default;
        const cropIds = updatedOrder.orderedItems.map(item => item.cropId);
        const crops = await Crop.find({ cropID: { $in: cropIds } });
        const farmerIds = [...new Set(crops.map(crop => crop.farmerId))];
        
        // Prepare order data for notifications
        const orderData = {
          _id: updatedOrder._id,
          orderId: updatedOrder.orderId,
          buyerId: buyerObjectId, // Use ObjectId for buyer
          driverId: updatedOrder.driverId, // Include driver ID for notifications
          status: updatedData.status,
          address: updatedOrder.address,
          phone: updatedOrder.phone,
          orderedItems: updatedOrder.orderedItems,
          pickupLocation: updatedOrder.address,
          deliveryLocation: updatedOrder.address,
          cropType: crops.length > 0 ? crops[0].name : 'Mixed crops'
        };
        
        switch (updatedData.status.toLowerCase()) {
          case 'processing':
            // Notify buyer that farmer is processing the order
            for (const farmerId of farmerIds) {
              // Convert farmerId to ObjectId
              const farmerObjectId = mongoose.Types.ObjectId.isValid(farmerId) 
                ? new mongoose.Types.ObjectId(farmerId)
                : new mongoose.Types.ObjectId();
              const farmerData = { _id: farmerObjectId, name: `Farmer ${farmerId}` };
              await NotificationService.notifyOrderProcessing(orderData, farmerData);
            }
            break;
            
          case 'confirmed':
            // Notify buyer that farmer confirmed the order
            for (const farmerId of farmerIds) {
              const farmerObjectId = mongoose.Types.ObjectId.isValid(farmerId) 
                ? new mongoose.Types.ObjectId(farmerId)
                : new mongoose.Types.ObjectId();
              const farmerData = { _id: farmerObjectId, name: `Farmer ${farmerId}` };
              await NotificationService.notifyOrderConfirmed(orderData, farmerData);
            }
            break;
            
          case 'ready for pickup':
          case 'ready_for_pickup':
            // Debug: Log the orderData to see what's being passed
            console.log('🔍 Ready for pickup - orderData:', {
              orderId: orderData.orderId,
              driverId: orderData.driverId,
              driverIdType: typeof orderData.driverId,
              hasDriverId: !!orderData.driverId
            });
            
            // Notify buyer and driver (if assigned) that order is ready for pickup
            for (const farmerId of farmerIds) {
              const farmerObjectId = mongoose.Types.ObjectId.isValid(farmerId) 
                ? new mongoose.Types.ObjectId(farmerId)
                : new mongoose.Types.ObjectId();
              const farmerData = { _id: farmerObjectId, name: `Farmer ${farmerId}` };
              
              const readyForPickupResult = await NotificationService.notifyReadyForPickup(orderData, farmerData);
              console.log(`Ready for pickup notification sent: ${readyForPickupResult.success ? 'SUCCESS' : 'FAILED'}`);
              if (readyForPickupResult.success) {
                console.log(`Notified ${readyForPickupResult.notificationCount} recipients`);
                console.log(`Buyer notified: ${readyForPickupResult.buyerNotified}`);
                console.log(`Driver notified: ${readyForPickupResult.driverNotified}`);
              } else {
                console.log(`Error: ${readyForPickupResult.error}`);
              }
            }
            break;
            
          case 'ready for driver':
          case 'ready_for_driver':
            // Notify available drivers about pickup readiness
            for (const farmerId of farmerIds) {
              const farmerObjectId = mongoose.Types.ObjectId.isValid(farmerId) 
                ? new mongoose.Types.ObjectId(farmerId)
                : new mongoose.Types.ObjectId();
              const farmerData = { 
                _id: farmerObjectId, 
                name: `Farmer ${farmerId}` 
              };
              
              const readyForDriverResult = await NotificationService.notifyReadyForDriver(orderData, farmerData);
              console.log(`Ready for driver notification sent: ${readyForDriverResult.success ? 'SUCCESS' : 'FAILED'}`);
              if (readyForDriverResult.success) {
                console.log(`Notified ${readyForDriverResult.notificationCount} drivers out of ${readyForDriverResult.totalDrivers} available`);
              }
            }
            break;
            
          case 'in transit':
          case 'in_transit':
            // Notify buyer that order is in transit
            if (updatedOrder.driverId) {
              const driverUser = await User.findById(updatedOrder.driverId);
              if (driverUser) {
                const driverData = {
                  _id: driverUser._id,
                  name: driverUser.name || `Driver ${driverUser._id}`,
                  phone: driverUser.phone
                };
                await NotificationService.notifyOrderInTransit(orderData, driverData);
              }
            }
            break;
            
          case 'delivered':
            // Notify buyer that order has been delivered
            if (updatedOrder.driverId) {
              const driverUser = await User.findById(updatedOrder.driverId);
              if (driverUser) {
                const driverData = {
                  _id: driverUser._id,
                  name: driverUser.name || `Driver ${driverUser._id}`,
                  phone: driverUser.phone
                };
                await NotificationService.notifyOrderDelivered(orderData, driverData);
              }
            }
            break;
            
          case 'completed':
            // Notify all parties that order is completed
            const systemData = { _id: 'system', name: 'System' };
            await NotificationService.notifyOrderCompleted(orderData, systemData);
            break;
            
          case 'cancelled':
          case 'canceled':
            // Notify all parties that order is cancelled
            const cancellerData = req.user || { _id: 'system', name: 'System' };
            await NotificationService.notifyOrderCancelled(orderData, cancellerData);
            break;
        }

        // Special handling for driver assignment
        if (updatedData.driverId && updatedData.driverId !== updatedOrder.driverId) {
          // Get driver details and send assignment notification
          const driverData = await User.findById(updatedData.driverId);
          if (driverData && driverData.role === 'driver') {
            const driverInfo = {
              _id: driverData._id,
              name: driverData.name || `Driver ${driverData._id}`,
              phone: driverData.phone
            };
            await NotificationService.notifyDriverAssigned(orderData, driverInfo);
          }
        }
      }
    } catch (notificationError) {
      console.error('Error sending order status notification:', notificationError);
      // Don't fail the update if notification fails
    }

    res.status(200).json({
      message: "Order updated successfully",
      order: updatedOrder
    });

  } catch (error) {
    res.status(500).json({
      message: "Error updating order",
      error: error.message
    });
  }
}

export async function deleteOrder(req, res) {
  try {
    const { orderId } = req.params;   // Get orderId from URL

    const deletedOrder = await Order.findOneAndDelete({ orderId: orderId });

    if (!deletedOrder) {
      return res.status(404).json({ message: "Order not found with ID " + orderId });
    }

    res.status(200).json({
      message: "Order deleted successfully",
      deletedOrder
    });

  } catch (error) {
    res.status(500).json({
      message: "Error deleting order",
      error: error.message
    });
  }
}

// Search orders by any word in orderId, email, status, address, phone, or orderedItems.name
export async function searchOrders(req, res) {
  try {
    const { keyword } = req.params;

    
    const orders = await Order.find({
      $or: [
        { orderId: { $regex: keyword, $options: "i" } },
        { email: { $regex: keyword, $options: "i" } },
        { status: { $regex: keyword, $options: "i" } },
        { address: { $regex: keyword, $options: "i" } },
        { phone: { $regex: keyword, $options: "i" } },
        { "orderedItems.name": { $regex: keyword, $options: "i" } }
      ]
    });

    res.status(200).json({ results: orders });
  } catch (error) {
    res.status(500).json({
      message: "Order not found",
      error: error.message
    });
  }
}

// Reassign driver to an order
export async function reassignDriver(req, res) {
  try {
    const { orderId } = req.params;
    const { newDriverId } = req.body;

    // Validate input
    if (!newDriverId) {
      return res.status(400).json({
        success: false,
        message: "New driver ID is required"
      });
    }

    // Find the order
    const order = await Order.findOne({ orderId: orderId });
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    // Store old driver ID for response
    const oldDriverId = order.driverId;

    // Update driver assignment
    order.driverId = newDriverId;
    order.assignedAt = new Date();

    // Reset delivery status to pending_pickup when reassigning
    order.deliveryStatus = "pending_pickup";

    await order.save();

    // Send notification to driver about assignment
    try {
      const User = (await import('../models/users.js')).default;
      const driverData = await User.findById(newDriverId);
      if (driverData && driverData.role === 'driver') {
        await NotificationService.notifyDriverAssigned(order, driverData);
      }
    } catch (notificationError) {
      console.error('Error sending driver assignment notification:', notificationError);
      // Don't fail the assignment if notification fails
    }

    res.status(200).json({
      success: true,
      message: "Driver reassigned successfully",
      data: {
        orderId: order.orderId,
        oldDriverId: oldDriverId,
        newDriverId: newDriverId,
        assignedAt: order.assignedAt,
        deliveryStatus: order.deliveryStatus
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error reassigning driver",
      error: error.message
    });
  }
}




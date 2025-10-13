import Order from "../models/order.js";
import Crop from "../models/crops.js";
import User from "../models/users.js";
import NotificationService from "../services/notificationService.js";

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

        // Send notifications to farmers for new order
        try {
          const buyer = await User.findById(req.user._id).select('name');
          const farmerNotifications = {};
          
          // Get farmer IDs from crops and calculate order values per farmer
          for (const item of orderedItems) {
            const crop = await Crop.findOne({ cropID: item.cropId }).select('farmerId');
            if (crop && crop.farmerId) {
              if (!farmerNotifications[crop.farmerId]) {
                farmerNotifications[crop.farmerId] = {
                  items: [],
                  totalValue: 0
                };
              }
              farmerNotifications[crop.farmerId].items.push(item);
              farmerNotifications[crop.farmerId].totalValue += (item.quantity * item.pricePerKg);
            }
          }
          
          // Send notification to each farmer
          for (const [farmerId, notificationData] of Object.entries(farmerNotifications)) {
            await NotificationService.notifyOrderPlaced(
              farmerId,
              buyer.name,
              orderId,
              notificationData.totalValue.toFixed(2)
            );
          }
        } catch (notificationError) {
          console.warn("Failed to send order notification:", notificationError.message);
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

    const updatedOrder = await Order.findOneAndUpdate(
      { orderId: orderId },         // find by orderId instead of _id
      updatedData,
      { new: true }                 // return the updated document
    );

    if (!updatedOrder) {
      return res.status(404).json({ message: "Order not found with ID " + orderId });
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




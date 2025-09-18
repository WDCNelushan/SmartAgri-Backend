import Order from "../models/order.js";

export async function createOrder(req, res) {
    try{

      //only buyers can place orders
      if(req.user.role !== 'buyer'){

        res.status(403).json({

          message : "Only buyers can create orders"
        })
        return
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
      res.status(200).json({
        orderList : orders});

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




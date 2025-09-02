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

        /*const newProductArray = []

        for(let i = 0; i < newOrderData.orderedItems.length; i++){

          const product = await Crop.findOne({cropID : newOrderData.orderedItems[i].cropID})

          if(product == null){

            res.json({ message : "Crop with ID "+newOrderData.orderedItems[i].cropID+" not found"})
            return
          }

          newProductArray[i] = {

            name : product.name,
            quantity : product.quantity,
            image : product.images[0]
          }*/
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

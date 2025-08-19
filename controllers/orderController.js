import Order from "../models/order.js";

export async function createOrder(req, res) {
    try{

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
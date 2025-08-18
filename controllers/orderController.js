import Order from "../models/order.js";

export async function createOrder(req, res) {
    try {

      const newOrder = new Order(req.body); // use all fields from req.body directly
      const savedOrder = await newOrder.save();
      res.status(201).json({ message: "Order created successfully", order: savedOrder });

    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error creating order", error: error.message });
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
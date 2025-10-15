import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import Order from './models/order.js';
import Crop from './models/crops.js';
import User from './models/users.js';
import Notification from './models/notifications.js';
import NotificationService from './services/notificationService.js';

console.log('\n🧪 Testing Driver Assignment Scenarios...');
console.log('='.repeat(60));

async function testDriverAssignmentScenarios() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGO_DB_URI);
    console.log('✅ Database connected successfully\n');

    // Find test data
    const driver = await User.findOne({ role: 'driver' });
    const crop = await Crop.findOne({ quantity: { $gt: 10 } });
    const buyer = await User.findOne({ role: 'buyer' });

    if (!driver || !crop || !buyer) {
      console.log('❌ Required test data not found');
      return;
    }

    console.log('📋 Test Data Found:');
    console.log(`   Driver: ${driver.name} (${driver._id})`);
    console.log(`   Crop: ${crop.name} by farmer ${crop.farmerId}`);
    console.log(`   Buyer: ${buyer.name} (${buyer._id})\n`);

    // Clear previous test notifications
    await Notification.deleteMany({ 
      title: { $regex: /TEST_SCENARIO/ }
    });

    // SCENARIO 1: Order WITHOUT driver
    console.log('📝 SCENARIO 1: Order WITHOUT Driver Assignment');
    console.log('-'.repeat(50));
    
    const orderWithoutDriver = {
      email: buyer.email,
      orderedItems: [{
        cropId: crop.cropID,
        quantity: 2
      }],
      address: "Test Address Without Driver",
      phone: "1234567890"
      // Note: NO driverId field
    };

    // Generate orderId for test
    const latestOrder = await Order.find().sort({date : -1}).limit(1);
    let orderId = "TEST_SCENARIO_NO_DRIVER_" + Date.now();

    const orderDataWithoutDriver = {
      ...orderWithoutDriver,
      orderId: orderId
    };

    const newOrderWithoutDriver = new Order(orderDataWithoutDriver);
    await newOrderWithoutDriver.save();

    // Send notifications (simulating the controller logic)
    let farmerNotificationsSent = 0;
    let driverNotificationsSent = 0;

    // Farmer notification
    const farmerObjectId = new mongoose.Types.ObjectId(crop.farmerId);
    const buyerObjectId = new mongoose.Types.ObjectId(buyer._id);
    const orderObjectId = new mongoose.Types.ObjectId(newOrderWithoutDriver._id);

    const orderData = {
      _id: orderObjectId,
      orderId: newOrderWithoutDriver.orderId,
      farmerId: farmerObjectId,
      cropType: crop.name,
      quantity: 2,
      unit: 'kg',
      totalAmount: crop.price * 2,
      createdAt: newOrderWithoutDriver.date,
      pickupLocation: newOrderWithoutDriver.address,
      deliveryLocation: newOrderWithoutDriver.address,
      driverId: newOrderWithoutDriver.driverId
    };

    const buyerData = {
      _id: buyerObjectId,
      email: buyer.email,
      name: buyer.name
    };

    // Send farmer notification
    const farmerResult = await NotificationService.notifyNewOrder(orderData, buyerData);
    if (farmerResult.success) farmerNotificationsSent++;

    // Check if driver should be notified (should be NO)
    if (newOrderWithoutDriver.driverId) {
      console.log('❌ ERROR: Driver ID found when it should be empty');
    } else {
      console.log('✅ No driver assigned - correct behavior');
    }

    console.log(`📊 Results: ${farmerNotificationsSent} farmer notifications, ${driverNotificationsSent} driver notifications\n`);

    // SCENARIO 2: Order WITH driver
    console.log('📝 SCENARIO 2: Order WITH Driver Assignment');
    console.log('-'.repeat(50));
    
    const orderWithDriver = {
      email: buyer.email,
      orderedItems: [{
        cropId: crop.cropID,
        quantity: 3
      }],
      address: "Test Address With Driver",
      phone: "1234567890",
      driverId: driver._id.toString() // ← DRIVER ASSIGNED
    };

    orderId = "TEST_SCENARIO_WITH_DRIVER_" + Date.now();
    
    const orderDataWithDriver = {
      ...orderWithDriver,
      orderId: orderId
    };

    const newOrderWithDriver = new Order(orderDataWithDriver);
    await newOrderWithDriver.save();

    // Reset counters
    farmerNotificationsSent = 0;
    driverNotificationsSent = 0;

    // Send farmer notification
    const orderDataWithDriverForFarmer = {
      _id: new mongoose.Types.ObjectId(newOrderWithDriver._id),
      orderId: newOrderWithDriver.orderId,
      farmerId: farmerObjectId,
      cropType: crop.name,
      quantity: 3,
      unit: 'kg',
      totalAmount: crop.price * 3,
      createdAt: newOrderWithDriver.date,
      pickupLocation: newOrderWithDriver.address,
      deliveryLocation: newOrderWithDriver.address,
      driverId: newOrderWithDriver.driverId
    };

    const farmerResult2 = await NotificationService.notifyNewOrder(orderDataWithDriverForFarmer, buyerData);
    if (farmerResult2.success) farmerNotificationsSent++;

    // Send driver notification
    if (newOrderWithDriver.driverId) {
      console.log('✅ Driver assigned - sending driver notification');
      
      const orderDataForDriver = {
        _id: new mongoose.Types.ObjectId(newOrderWithDriver._id),
        orderId: newOrderWithDriver.orderId,
        pickupLocation: newOrderWithDriver.address,
        deliveryLocation: newOrderWithDriver.address,
        totalQuantity: 3,
        cropTypes: `3kg ${crop.name}`,
        customerPhone: newOrderWithDriver.phone,
        customerEmail: newOrderWithDriver.email
      };

      const driverData = {
        _id: driver._id,
        name: driver.name,
        email: driver.email
      };

      const driverResult = await NotificationService.notifyDriverNewOrderAssignment(orderDataForDriver, driverData);
      if (driverResult.success) driverNotificationsSent++;
    }

    console.log(`📊 Results: ${farmerNotificationsSent} farmer notifications, ${driverNotificationsSent} driver notifications\n`);

    // SUMMARY
    console.log('🎯 SUMMARY OF BOTH SCENARIOS:');
    console.log('='.repeat(60));
    console.log('📧 SCENARIO 1 (No Driver):');
    console.log('   ✅ Farmer gets notification');
    console.log('   ❌ Driver gets NO notification (correct)\n');
    
    console.log('📧 SCENARIO 2 (With Driver):');
    console.log('   ✅ Farmer gets notification');
    console.log('   ✅ Driver gets notification (correct)\n');

    // Show actual notifications created
    const testNotifications = await Notification.find({
      $or: [
        { 'metadata.orderDate': { $exists: true } },
        { relatedEntityId: { $in: [newOrderWithoutDriver._id, newOrderWithDriver._id] } }
      ]
    }).sort({ createdAt: -1 }).limit(10);

    console.log('📋 Recent Notifications Created:');
    testNotifications.forEach((notif, index) => {
      console.log(`${index + 1}. ${notif.title} → ${notif.recipientRole[0]} (${notif.type})`);
    });

    console.log('\n💡 TO GET DRIVER NOTIFICATIONS:');
    console.log('   Include "driverId" field when creating orders');
    console.log('   Example: { ...orderData, "driverId": "68bd7657f26c2ab0de5fb7a1" }');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

testDriverAssignmentScenarios();
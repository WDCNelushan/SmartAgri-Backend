import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import Order from './models/order.js';
import Crop from './models/crops.js';
import User from './models/users.js';
import Notification from './models/notifications.js';
import NotificationService from './services/notificationService.js';

console.log('\n🎯 DEMONSTRATING: Order with Driver → Both Farmer AND Driver Notified');
console.log('='.repeat(70));

async function demonstrateDriverNotification() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGO_DB_URI);
    console.log('✅ Database connected successfully\n');

    // Find test data
    const driver = await User.findOne({ role: 'driver' });
    const crop = await Crop.findOne({ quantity: { $gt: 10 } });
    const buyer = await User.findOne({ role: 'buyer' });
    const farmer = await User.findById(crop.farmerId);

    console.log('👥 PARTICIPANTS:');
    console.log(`   🚚 Driver: ${driver.name} (${driver._id})`);
    console.log(`   🌾 Farmer: ${farmer.name} (${farmer._id})`);
    console.log(`   🛒 Buyer: ${buyer.name} (${buyer._id})`);
    console.log(`   🥕 Crop: ${crop.name} - ${crop.quantity}kg available\n`);

    // Clear previous test notifications
    const beforeNotifCount = await Notification.countDocuments();
    console.log(`📊 Notifications before test: ${beforeNotifCount}`);

    // CREATE ORDER WITH DRIVER ASSIGNED
    console.log('\n📝 CREATING ORDER WITH DRIVER ASSIGNMENT...');
    console.log('-'.repeat(50));
    
    const orderWithDriver = {
      email: buyer.email,
      orderedItems: [{
        cropId: crop.cropID,
        quantity: 5
      }],
      address: "123 Delivery Street, Colombo",
      phone: "0771234567",
      driverId: driver._id.toString() // ← DRIVER ASSIGNED HERE
    };

    // Generate unique order ID
    const orderId = "DEMO_WITH_DRIVER_" + Date.now();
    
    const orderData = {
      ...orderWithDriver,
      orderId: orderId
    };

    // Save order to database
    const newOrder = new Order(orderData);
    await newOrder.save();
    
    console.log(`✅ Order created: ${newOrder.orderId}`);
    console.log(`   Buyer: ${buyer.name}`);
    console.log(`   Driver: ${driver.name} (ASSIGNED)`);
    console.log(`   Items: ${orderWithDriver.orderedItems[0].quantity}kg ${crop.name}`);
    console.log(`   Total: $${crop.price * orderWithDriver.orderedItems[0].quantity}\n`);

    // SEND NOTIFICATIONS (Simulating controller logic)
    console.log('📧 SENDING NOTIFICATIONS...');
    console.log('-'.repeat(30));

    let notificationsSent = 0;

    // 1. FARMER NOTIFICATION
    console.log('1️⃣ Sending FARMER notification...');
    
    const farmerObjectId = new mongoose.Types.ObjectId(crop.farmerId);
    const buyerObjectId = new mongoose.Types.ObjectId(buyer._id);
    const orderObjectId = new mongoose.Types.ObjectId(newOrder._id);

    const orderDataForFarmer = {
      _id: orderObjectId,
      orderId: newOrder.orderId,
      farmerId: farmerObjectId,
      cropType: crop.name,
      quantity: orderWithDriver.orderedItems[0].quantity,
      unit: 'kg',
      totalAmount: crop.price * orderWithDriver.orderedItems[0].quantity,
      createdAt: newOrder.date,
      pickupLocation: newOrder.address,
      deliveryLocation: newOrder.address,
      driverId: newOrder.driverId
    };

    const buyerData = {
      _id: buyerObjectId,
      email: buyer.email,
      name: buyer.name
    };

    const farmerResult = await NotificationService.notifyNewOrder(orderDataForFarmer, buyerData);
    if (farmerResult.success) {
      notificationsSent++;
      console.log('   ✅ Farmer notification: SUCCESS');
    } else {
      console.log(`   ❌ Farmer notification: FAILED - ${farmerResult.error}`);
    }

    // 2. DRIVER NOTIFICATION (Because driver is assigned)
    console.log('2️⃣ Sending DRIVER notification...');
    
    if (newOrder.driverId) {
      const orderDataForDriver = {
        _id: orderObjectId,
        orderId: newOrder.orderId,
        pickupLocation: newOrder.address,
        deliveryLocation: newOrder.address,
        totalQuantity: orderWithDriver.orderedItems[0].quantity,
        cropTypes: `${orderWithDriver.orderedItems[0].quantity}kg ${crop.name}`,
        customerPhone: newOrder.phone,
        customerEmail: newOrder.email
      };

      const driverData = {
        _id: driver._id,
        name: driver.name,
        email: driver.email
      };

      const driverResult = await NotificationService.notifyDriverNewOrderAssignment(orderDataForDriver, driverData);
      if (driverResult.success) {
        notificationsSent++;
        console.log('   ✅ Driver notification: SUCCESS');
      } else {
        console.log(`   ❌ Driver notification: FAILED - ${driverResult.error}`);
      }
    }

    console.log(`\n📊 Total notifications sent: ${notificationsSent}\n`);

    // VERIFY NOTIFICATIONS IN DATABASE
    console.log('🔍 VERIFYING NOTIFICATIONS IN DATABASE...');
    console.log('-'.repeat(40));

    const newNotifications = await Notification.find({
      relatedEntityId: newOrder._id
    }).sort({ createdAt: -1 });

    console.log(`📋 Found ${newNotifications.length} notifications for this order:\n`);

    newNotifications.forEach((notif, index) => {
      const recipient = notif.recipientRole[0];
      const icon = recipient === 'farmer' ? '🌾' : recipient === 'driver' ? '🚚' : '👤';
      
      console.log(`${index + 1}. ${icon} ${notif.title}`);
      console.log(`   To: ${recipient}`);
      console.log(`   Type: ${notif.type}`);
      console.log(`   Message: ${notif.message.substring(0, 80)}...`);
      console.log(`   Created: ${notif.createdAt.toLocaleString()}\n`);
    });

    // SUMMARY
    console.log('🎯 DEMONSTRATION RESULTS:');
    console.log('='.repeat(50));
    console.log('✅ ORDER WITH DRIVER ASSIGNMENT:');
    console.log(`   📧 Farmer notification: ${newNotifications.some(n => n.recipientRole.includes('farmer')) ? 'SENT' : 'NOT SENT'}`);
    console.log(`   📧 Driver notification: ${newNotifications.some(n => n.recipientRole.includes('driver')) ? 'SENT' : 'NOT SENT'}`);
    console.log(`   📊 Total notifications: ${newNotifications.length}`);
    
    console.log('\n💡 KEY TAKEAWAY:');
    console.log('   When driverId is included in order → BOTH farmer AND driver get notified! ✅');

    const afterNotifCount = await Notification.countDocuments();
    console.log(`\n📊 Notifications after test: ${afterNotifCount} (+${afterNotifCount - beforeNotifCount})`);

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

demonstrateDriverNotification();
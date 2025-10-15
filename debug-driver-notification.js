/**
 * Debug Ready for Pickup Driver Notification
 * Simple test to debug why drivers aren't receiving notifications
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import NotificationService from './services/notificationService.js';

dotenv.config();

async function connectDB() {
  try {
    const mongoUrl = process.env.MONGO_DB_URI;
    await mongoose.connect(mongoUrl);
    console.log('✅ Database connected successfully');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
}

async function debugDriverNotification() {
  console.log('🔍 Debugging Driver Notification Issue...');
  console.log('=' .repeat(60));
  
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  try {
    // Test 1: With driverId (should notify both buyer and driver)
    console.log('\n📝 Test 1: Order WITH driverId...');
    
    const testDriverId = new mongoose.Types.ObjectId();
    const testBuyerId = new mongoose.Types.ObjectId();
    const testFarmerId = new mongoose.Types.ObjectId();
    const testOrderId = new mongoose.Types.ObjectId();
    
    const orderDataWithDriver = {
      _id: testOrderId,
      orderId: 'DEBUG_ORDER_001',
      buyerId: testBuyerId,
      driverId: testDriverId, // Driver is assigned
      address: 'Test Address',
      pickupLocation: 'Test Pickup Location',
      deliveryLocation: 'Test Delivery Location'
    };
    
    const farmerData = {
      _id: testFarmerId,
      name: 'Debug Farmer',
      farmLocation: 'Debug Farm Location'
    };
    
    console.log('📤 Sending notification with data:');
    console.log('Order Data:', {
      ...orderDataWithDriver,
      _id: orderDataWithDriver._id.toString(),
      buyerId: orderDataWithDriver.buyerId.toString(),
      driverId: orderDataWithDriver.driverId.toString()
    });
    console.log('Farmer Data:', {
      ...farmerData,
      _id: farmerData._id.toString()
    });
    
    const result1 = await NotificationService.notifyReadyForPickup(orderDataWithDriver, farmerData);
    
    console.log('\n📥 Results:');
    console.log('Success:', result1.success);
    console.log('Total Recipients:', result1.totalRecipients);
    console.log('Notifications Sent:', result1.notificationCount);
    console.log('Buyer Notified:', result1.buyerNotified);
    console.log('Driver Notified:', result1.driverNotified);
    
    if (result1.success && result1.notifications) {
      console.log('\n📋 Notification Details:');
      result1.notifications.forEach((notifResult, index) => {
        const notif = notifResult.notification;
        console.log(`${index + 1}. ${notif.title}`);
        console.log(`   Recipient: ${notif.recipient}`);
        console.log(`   Role: ${notif.recipientRole}`);
        console.log(`   Success: ${notifResult.success}`);
        if (!notifResult.success) {
          console.log(`   Error: ${notifResult.error}`);
        }
      });
    }
    
    if (!result1.success) {
      console.log('❌ Error:', result1.error);
    }

    // Test 2: Without driverId (should notify only buyer)
    console.log('\n📝 Test 2: Order WITHOUT driverId...');
    
    const orderDataWithoutDriver = {
      _id: testOrderId,
      orderId: 'DEBUG_ORDER_002',
      buyerId: testBuyerId,
      // No driverId
      address: 'Test Address',
      pickupLocation: 'Test Pickup Location',
      deliveryLocation: 'Test Delivery Location'
    };
    
    console.log('📤 Sending notification with data:');
    console.log('Order Data:', {
      ...orderDataWithoutDriver,
      _id: orderDataWithoutDriver._id.toString(),
      buyerId: orderDataWithoutDriver.buyerId.toString(),
      driverId: 'NONE'
    });
    
    const result2 = await NotificationService.notifyReadyForPickup(orderDataWithoutDriver, farmerData);
    
    console.log('\n📥 Results:');
    console.log('Success:', result2.success);
    console.log('Total Recipients:', result2.totalRecipients);
    console.log('Notifications Sent:', result2.notificationCount);
    console.log('Buyer Notified:', result2.buyerNotified);
    console.log('Driver Notified:', result2.driverNotified);

    // Test 3: Check if the issue is with ObjectId validation
    console.log('\n📝 Test 3: Checking ObjectId validation...');
    
    const stringDriverId = testDriverId.toString();
    const orderDataWithStringDriverId = {
      _id: testOrderId,
      orderId: 'DEBUG_ORDER_003',
      buyerId: testBuyerId,
      driverId: stringDriverId, // String instead of ObjectId
      address: 'Test Address',
      pickupLocation: 'Test Pickup Location'
    };
    
    console.log('📤 Testing with string driverId:', stringDriverId);
    
    const result3 = await NotificationService.notifyReadyForPickup(orderDataWithStringDriverId, farmerData);
    
    console.log('\n📥 Results:');
    console.log('Success:', result3.success);
    console.log('Driver Notified:', result3.driverNotified);
    console.log('Driver ID Type:', typeof orderDataWithStringDriverId.driverId);
    console.log('Driver ID Value:', orderDataWithStringDriverId.driverId);

    // Check recent notifications in database
    console.log('\n📝 Checking notifications in database...');
    
    const Notification = (await import('./models/notifications.js')).default;
    const recentNotifications = await Notification.find({
      type: 'ready_for_pickup'
    }).sort({ createdAt: -1 }).limit(10);
    
    console.log(`📋 Found ${recentNotifications.length} recent notifications:`);
    recentNotifications.forEach((notif, index) => {
      console.log(`${index + 1}. To: ${notif.recipientRole} | ${notif.title}`);
      console.log(`   Recipient: ${notif.recipient}`);
      console.log(`   Success: Created at ${notif.createdAt}`);
    });

    // Clean up test notifications
    await Notification.deleteMany({
      type: 'ready_for_pickup',
      relatedEntityId: testOrderId
    });

  } catch (error) {
    console.error('❌ Debug test failed:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the debug test
debugDriverNotification();
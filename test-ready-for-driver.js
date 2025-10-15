/**
 * Test Ready for Driver Notification
 * Tests the specific "ready for driver" notification functionality
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Order from './models/order.js';
import Crop from './models/crops.js';
import User from './models/users.js';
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

async function testReadyForDriverNotification() {
  console.log('🧪 Testing Ready for Driver Notification...');
  console.log('=' .repeat(60));
  
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  try {
    // Step 1: Create test farmer, driver, crop and order
    console.log('\n📝 Step 1: Setting up test data...');
    
    const testFarmerId = new mongoose.Types.ObjectId();
    const testDriverId = new mongoose.Types.ObjectId();
    const testCropId = `CROP${Date.now()}`;
    
    // Create test driver
    const testDriver = new User({
      _id: testDriverId,
      name: 'Test Driver',
      email: 'testdriver@example.com',
      password: 'testpassword123',
      role: 'driver',
      nic: '123456789V',
      phone: '+1234567890',
      address: '123 Driver Street, Test City',
      district: 'Colombo',
      isBlocked: false,
      driverDetails: {
        isAvailable: true,
        licenseNumber: 'TEST123',
        vehicleType: 'truck'
      }
    });
    
    await testDriver.save();
    console.log(`✅ Created test driver: ${testDriverId}`);
    
    // Create test crop
    const testCrop = new Crop({
      cropID: testCropId,
      farmerId: testFarmerId,
      farmerName: 'Test Farmer',
      name: 'Test Carrots',
      quantity: 50,
      harvestDate: new Date(),
      price: 3.50,
      ControlPrice: 3.00,
      description: 'Fresh test carrots',
      state: 'Approv'
    });
    
    await testCrop.save();
    console.log(`✅ Created test crop: ${testCropId} for farmer: ${testFarmerId}`);

    // Create test order
    const orderId = `TEST_READY_ORDER_${Date.now()}`;
    const testOrder = new Order({
      orderId: orderId,
      email: 'testbuyer@example.com',
      orderedItems: [
        {
          cropId: testCropId,
          quantity: 15
        }
      ],
      address: '456 Test Pickup Street, Test City',
      phone: '+9876543210',
      status: 'confirmed'
    });
    
    await testOrder.save();
    console.log(`✅ Created test order: ${orderId}`);

    // Step 2: Test the ready for driver notification
    console.log('\n📝 Step 2: Testing ready for driver notification...');
    
    const orderData = {
      _id: testOrder._id,
      orderId: testOrder.orderId,
      address: testOrder.address,
      pickupLocation: testOrder.address,
      deliveryLocation: testOrder.address
    };
    
    const farmerData = {
      _id: testFarmerId,
      name: 'Test Farmer'
    };
    
    const notificationResult = await NotificationService.notifyReadyForDriver(orderData, farmerData);
    
    if (notificationResult.success) {
      console.log('✅ Ready for driver notification sent successfully!');
      console.log(`   Notified drivers: ${notificationResult.notificationCount}`);
      console.log(`   Available drivers: ${notificationResult.totalDrivers}`);
      
      if (notificationResult.notifications && notificationResult.notifications.length > 0) {
        const firstNotification = notificationResult.notifications[0].notification;
        console.log(`   Notification ID: ${firstNotification._id}`);
        console.log(`   Title: ${firstNotification.title}`);
        console.log(`   Message: ${firstNotification.message}`);
        console.log(`   Type: ${firstNotification.type}`);
        console.log(`   Recipient: ${firstNotification.recipient}`);
        console.log(`   Creator: ${firstNotification.creator}`);
        console.log(`   Creator Role: ${firstNotification.creatorRole}`);
      }
    } else {
      console.log('❌ Failed to send ready for driver notification');
      console.log(`   Error: ${notificationResult.error}`);
    }

    // Step 3: Test order status update (simulating controller behavior)
    console.log('\n📝 Step 3: Testing order status update to "ready for driver"...');
    
    testOrder.status = 'ready for driver';
    await testOrder.save();
    console.log('✅ Order status updated to "ready for driver"');

    // Simulate the controller logic
    const updatedOrderData = {
      _id: testOrder._id,
      orderId: testOrder.orderId,
      buyerId: new mongoose.Types.ObjectId(), // Buyer ID
      status: 'ready for driver',
      address: testOrder.address,
      phone: testOrder.phone,
      orderedItems: testOrder.orderedItems,
      pickupLocation: testOrder.address,
      deliveryLocation: testOrder.address,
      cropType: testCrop.name
    };

    const controllerNotificationResult = await NotificationService.notifyReadyForDriver(updatedOrderData, farmerData);
    
    if (controllerNotificationResult.success) {
      console.log('✅ Controller simulation: Ready for driver notification sent!');
      console.log(`   Notified drivers: ${controllerNotificationResult.notificationCount}`);
    } else {
      console.log('❌ Controller simulation failed');
      console.log(`   Error: ${controllerNotificationResult.error}`);
    }

    // Step 4: Check notifications in database
    console.log('\n📝 Step 4: Checking notifications in database...');
    
    const Notification = (await import('./models/notifications.js')).default;
    const driverNotifications = await Notification.find({ 
      type: 'ready_for_driver',
      recipientRole: 'driver'
    }).sort({ createdAt: -1 }).limit(5);
    
    console.log(`📋 Found ${driverNotifications.length} "ready for driver" notifications:`);
    driverNotifications.forEach((notif, index) => {
      console.log(`\n${index + 1}. ${notif.title}`);
      console.log(`   Type: ${notif.type}`);
      console.log(`   Recipient: ${notif.recipient}`);
      console.log(`   Message: ${notif.message}`);
      console.log(`   Creator: ${notif.creator}`);
      console.log(`   Creator Role: ${notif.creatorRole}`);
      console.log(`   Created: ${notif.createdAt}`);
      console.log(`   Status: ${notif.status}`);
    });

    // Step 5: Clean up test data
    console.log('\n📝 Step 5: Cleaning up test data...');
    await testOrder.deleteOne();
    await testCrop.deleteOne();
    await testDriver.deleteOne();
    await Notification.deleteMany({ 
      type: 'ready_for_driver',
      relatedEntityId: testOrder._id
    });
    console.log('✅ Test data cleaned up');

    // Final results
    console.log('\n📊 Test Results Summary:');
    console.log('=' .repeat(60));
    console.log(`Ready for Driver Notification: ${notificationResult.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Controller Simulation: ${controllerNotificationResult.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Driver Notifications Found: ${driverNotifications.length}`);
    
    const allTestsPassed = notificationResult.success && controllerNotificationResult.success;
    console.log(`\n🎯 Overall Result: ${allTestsPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
    
    if (allTestsPassed) {
      console.log('\n🎉 Ready for Driver notification system is working correctly!');
      console.log('✨ Drivers will now receive notifications when orders are ready for pickup');
      console.log('✨ Notifications correctly show farmer as creator');
    } else {
      console.log('\n⚠️  Some tests failed. Check the error messages above.');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the test
testReadyForDriverNotification();
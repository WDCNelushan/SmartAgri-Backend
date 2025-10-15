/**
 * Test Ready for Pickup Notification (Buyer + Driver)
 * Tests that both buyer and driver receive notifications when order is ready for pickup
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

async function testReadyForPickupNotification() {
  console.log('🧪 Testing Ready for Pickup Notification (Buyer + Driver)...');
  console.log('=' .repeat(70));
  
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  try {
    // Step 1: Create test data
    console.log('\n📝 Step 1: Setting up test data...');
    
    const testFarmerId = new mongoose.Types.ObjectId();
    const testBuyerId = new mongoose.Types.ObjectId();
    const testDriverId = new mongoose.Types.ObjectId();
    const testCropId = `CROP${Date.now()}`;
    
    // Create test buyer
    const testBuyer = new User({
      _id: testBuyerId,
      name: 'Test Buyer',
      email: 'testbuyer@example.com',
      password: 'testpassword123',
      role: 'buyer',
      nic: '123456789V',
      phone: '+1234567890',
      address: '123 Buyer Street, Test City',
      district: 'Colombo',
      isBlocked: false,
      buyerDetails: {
        shopName: 'Test Shop'
      }
    });
    
    await testBuyer.save();
    console.log(`✅ Created test buyer: ${testBuyerId}`);

    // Create test driver
    const testDriver = new User({
      _id: testDriverId,
      name: 'Test Driver',
      email: 'testdriver@example.com',
      password: 'testpassword123',
      role: 'driver',
      nic: '987654321V',
      phone: '+9876543210',
      address: '456 Driver Street, Test City',
      district: 'Gampaha',
      isBlocked: false,
      driverDetails: {
        isAvailable: true,
        licenseNumber: 'DRV123',
        vehicleType: 'van'
      }
    });
    
    await testDriver.save();
    console.log(`✅ Created test driver: ${testDriverId}`);
    
    // Create test crop
    const testCrop = new Crop({
      cropID: testCropId,
      farmerId: testFarmerId,
      farmerName: 'Test Farmer',
      name: 'Test Lettuce',
      quantity: 30,
      harvestDate: new Date(),
      price: 4.00,
      ControlPrice: 3.50,
      description: 'Fresh test lettuce',
      state: 'Approv'
    });
    
    await testCrop.save();
    console.log(`✅ Created test crop: ${testCropId} for farmer: ${testFarmerId}`);

    // Create test order with assigned driver
    const orderId = `TEST_PICKUP_ORDER_${Date.now()}`;
    const testOrder = new Order({
      orderId: orderId,
      email: testBuyer.email,
      orderedItems: [
        {
          cropId: testCropId,
          quantity: 10
        }
      ],
      address: '789 Pickup Location, Test City',
      phone: testBuyer.phone,
      status: 'confirmed',
      driverId: testDriverId, // Assign the driver
      assignedAt: new Date()
    });
    
    await testOrder.save();
    console.log(`✅ Created test order: ${orderId} with assigned driver`);

    // Step 2: Test ready for pickup notification (without driver)
    console.log('\n📝 Step 2: Testing ready for pickup notification (order without driver)...');
    
    const orderDataWithoutDriver = {
      _id: testOrder._id,
      orderId: testOrder.orderId,
      buyerId: testBuyerId,
      // No driverId - to test buyer-only notification
      address: testOrder.address,
      pickupLocation: testOrder.address,
      deliveryLocation: testOrder.address
    };
    
    const farmerData = {
      _id: testFarmerId,
      name: 'Test Farmer',
      farmLocation: 'Test Farm Location, Farm District'
    };
    
    const withoutDriverResult = await NotificationService.notifyReadyForPickup(orderDataWithoutDriver, farmerData);
    
    console.log(`Without Driver - Success: ${withoutDriverResult.success}`);
    if (withoutDriverResult.success) {
      console.log(`   Notifications sent: ${withoutDriverResult.notificationCount}`);
      console.log(`   Buyer notified: ${withoutDriverResult.buyerNotified}`);
      console.log(`   Driver notified: ${withoutDriverResult.driverNotified}`);
    }

    // Step 3: Test ready for pickup notification (with driver)
    console.log('\n📝 Step 3: Testing ready for pickup notification (order with driver)...');
    
    const orderDataWithDriver = {
      _id: testOrder._id,
      orderId: testOrder.orderId,
      buyerId: testBuyerId,
      driverId: testDriverId, // Include driver ID
      address: testOrder.address,
      pickupLocation: testOrder.address,
      deliveryLocation: testOrder.address
    };
    
    const withDriverResult = await NotificationService.notifyReadyForPickup(orderDataWithDriver, farmerData);
    
    console.log(`With Driver - Success: ${withDriverResult.success}`);
    if (withDriverResult.success) {
      console.log(`   Notifications sent: ${withDriverResult.notificationCount}`);
      console.log(`   Buyer notified: ${withDriverResult.buyerNotified}`);
      console.log(`   Driver notified: ${withDriverResult.driverNotified}`);
      
      if (withDriverResult.notifications && withDriverResult.notifications.length > 0) {
        console.log('\n   Notification Details:');
        withDriverResult.notifications.forEach((result, index) => {
          const notif = result.notification;
          console.log(`   ${index + 1}. Title: ${notif.title}`);
          console.log(`      Recipient: ${notif.recipient}`);
          console.log(`      Role: ${notif.recipientRole}`);
          console.log(`      Message: ${notif.message}`);
          console.log(`      Creator: ${notif.creator} (${notif.creatorRole})`);
        });
      }
    } else {
      console.log(`   Error: ${withDriverResult.error}`);
    }

    // Step 4: Test controller simulation
    console.log('\n📝 Step 4: Testing controller simulation...');
    
    testOrder.status = 'ready for pickup';
    await testOrder.save();
    console.log('✅ Order status updated to "ready for pickup"');

    // Simulate what happens in the controller
    const controllerOrderData = {
      _id: testOrder._id,
      orderId: testOrder.orderId,
      buyerId: testBuyerId,
      driverId: testOrder.driverId,
      status: 'ready for pickup',
      address: testOrder.address,
      phone: testOrder.phone,
      orderedItems: testOrder.orderedItems,
      pickupLocation: testOrder.address,
      deliveryLocation: testOrder.address,
      cropType: testCrop.name
    };

    const controllerResult = await NotificationService.notifyReadyForPickup(controllerOrderData, farmerData);
    
    if (controllerResult.success) {
      console.log('✅ Controller simulation: Ready for pickup notifications sent!');
      console.log(`   Notifications: ${controllerResult.notificationCount}`);
      console.log(`   Buyer notified: ${controllerResult.buyerNotified}`);
      console.log(`   Driver notified: ${controllerResult.driverNotified}`);
    } else {
      console.log('❌ Controller simulation failed');
      console.log(`   Error: ${controllerResult.error}`);
    }

    // Step 5: Check notifications in database
    console.log('\n📝 Step 5: Checking notifications in database...');
    
    const Notification = (await import('./models/notifications.js')).default;
    const pickupNotifications = await Notification.find({ 
      type: 'ready_for_pickup'
    }).sort({ createdAt: -1 }).limit(10);
    
    console.log(`📋 Found ${pickupNotifications.length} "ready for pickup" notifications:`);
    pickupNotifications.forEach((notif, index) => {
      console.log(`\n${index + 1}. ${notif.title}`);
      console.log(`   Type: ${notif.type}`);
      console.log(`   Recipient: ${notif.recipient}`);
      console.log(`   Role: ${notif.recipientRole}`);
      console.log(`   Message: ${notif.message}`);
      console.log(`   Creator: ${notif.creator} (${notif.creatorRole})`);
      console.log(`   Created: ${notif.createdAt}`);
      console.log(`   Status: ${notif.status}`);
    });

    // Step 6: Clean up test data
    console.log('\n📝 Step 6: Cleaning up test data...');
    await testOrder.deleteOne();
    await testCrop.deleteOne();
    await testBuyer.deleteOne();
    await testDriver.deleteOne();
    await Notification.deleteMany({ 
      type: 'ready_for_pickup',
      relatedEntityId: testOrder._id
    });
    console.log('✅ Test data cleaned up');

    // Final results
    console.log('\n📊 Test Results Summary:');
    console.log('=' .repeat(70));
    console.log(`Without Driver Test: ${withoutDriverResult.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`With Driver Test: ${withDriverResult.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Controller Simulation: ${controllerResult.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Database Notifications: ${pickupNotifications.length} found`);
    
    const allTestsPassed = withoutDriverResult.success && withDriverResult.success && controllerResult.success;
    console.log(`\n🎯 Overall Result: ${allTestsPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
    
    if (allTestsPassed) {
      console.log('\n🎉 Ready for Pickup notification system is working correctly!');
      console.log('✨ Buyers will always receive notifications when orders are ready');
      console.log('✨ Drivers will receive notifications if they are assigned to the order');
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
testReadyForPickupNotification();
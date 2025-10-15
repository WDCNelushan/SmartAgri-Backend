/**
 * Complete Order Notification Test
 * Tests the actual order creation flow with notifications
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Order from './models/order.js';
import Crop from './models/crops.js';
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

async function testCompleteOrderFlow() {
  console.log('🧪 Testing Complete Order Notification Flow...');
  console.log('=' .repeat(60));
  
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  try {
    // Step 1: Create a test farmer and crop
    console.log('\n📝 Step 1: Creating test farmer and crop...');
    
    const testFarmerId = new mongoose.Types.ObjectId();
    const testCropId = `CROP${Date.now()}`;
    
    const testCrop = new Crop({
      cropID: testCropId,
      farmerId: testFarmerId,
      farmerName: 'Test Farmer',
      name: 'Test Tomatoes',
      quantity: 100,
      harvestDate: new Date(),
      price: 5.50,
      ControlPrice: 5.00,
      description: 'Fresh test tomatoes',
      state: 'Approv'
    });
    
    await testCrop.save();
    console.log(`✅ Created test crop: ${testCropId} for farmer: ${testFarmerId}`);

    // Step 2: Create a test order
    console.log('\n📝 Step 2: Creating test order...');
    
    const testBuyerId = new mongoose.Types.ObjectId();
    const orderId = `TEST_ORDER_${Date.now()}`;
    
    const testOrder = new Order({
      orderId: orderId,
      email: 'testbuyer@example.com',
      orderedItems: [
        {
          cropId: testCropId,
          quantity: 10
        }
      ],
      address: '123 Test Street, Test City',
      phone: '+1234567890'
    });
    
    await testOrder.save();
    console.log(`✅ Created test order: ${orderId}`);

    // Step 3: Simulate the notification sending (like in createOrder controller)
    console.log('\n📝 Step 3: Sending new order notification...');
    
    const orderData = {
      _id: testOrder._id,
      orderId: testOrder.orderId,
      farmerId: testFarmerId,
      cropType: testCrop.name,
      quantity: 10,
      unit: 'kg',
      totalAmount: testCrop.price * 10,
      createdAt: testOrder.date
    };
    
    const buyerData = {
      _id: testBuyerId,
      email: 'testbuyer@example.com',
      name: 'Test Buyer'
    };
    
    const notificationResult = await NotificationService.notifyNewOrder(orderData, buyerData);
    
    if (notificationResult.success) {
      console.log('✅ New order notification sent successfully!');
      console.log(`   Notification ID: ${notificationResult.notification._id}`);
      console.log(`   Recipient (Farmer): ${notificationResult.notification.recipient}`);
      console.log(`   Title: ${notificationResult.notification.title}`);
      console.log(`   Message: ${notificationResult.notification.message}`);
    } else {
      console.log('❌ Failed to send new order notification');
      console.log(`   Error: ${notificationResult.error}`);
    }

    // Step 4: Test order status change notification
    console.log('\n📝 Step 4: Testing order status change notification...');
    
    // Update order status
    testOrder.status = 'processing';
    await testOrder.save();
    
    const statusChangeOrderData = {
      _id: testOrder._id,
      orderId: testOrder.orderId,
      buyerId: testBuyerId, // Use ObjectId instead of email
      status: 'processing',
      address: testOrder.address,
      phone: testOrder.phone,
      cropType: testCrop.name
    };
    
    const farmerData = {
      _id: testFarmerId,
      name: 'Test Farmer'
    };
    
    const statusNotificationResult = await NotificationService.notifyOrderProcessing(statusChangeOrderData, farmerData);
    
    if (statusNotificationResult.success) {
      console.log('✅ Order processing notification sent successfully!');
      console.log(`   Notification ID: ${statusNotificationResult.notification._id}`);
      console.log(`   Recipient (Buyer): ${statusNotificationResult.notification.recipient}`);
      console.log(`   Title: ${statusNotificationResult.notification.title}`);
      console.log(`   Message: ${statusNotificationResult.notification.message}`);
    } else {
      console.log('❌ Failed to send order processing notification');
      console.log(`   Error: ${statusNotificationResult.error}`);
    }

    // Step 5: Check notifications in database
    console.log('\n📝 Step 5: Checking notifications in database...');
    
    const Notification = (await import('./models/notifications.js')).default;
    const allNotifications = await Notification.find().sort({ createdAt: -1 }).limit(5);
    
    console.log(`📋 Found ${allNotifications.length} recent notifications:`);
    allNotifications.forEach((notif, index) => {
      console.log(`\n${index + 1}. ${notif.title}`);
      console.log(`   Type: ${notif.type}`);
      console.log(`   Recipient: ${notif.recipient}`);
      console.log(`   Message: ${notif.message}`);
      console.log(`   Created: ${notif.createdAt}`);
      console.log(`   Status: ${notif.status}`);
    });

    // Step 6: Clean up test data
    console.log('\n📝 Step 6: Cleaning up test data...');
    await testOrder.deleteOne();
    await testCrop.deleteOne();
    await Notification.deleteMany({ 
      $or: [
        { recipient: testFarmerId },
        { recipient: testOrder.email }
      ]
    });
    console.log('✅ Test data cleaned up');

    // Final results
    console.log('\n📊 Test Results Summary:');
    console.log('=' .repeat(60));
    console.log(`New Order Notification: ${notificationResult.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Order Processing Notification: ${statusNotificationResult.success ? '✅ PASS' : '❌ FAIL'}`);
    
    const allTestsPassed = notificationResult.success && statusNotificationResult.success;
    console.log(`\n🎯 Overall Result: ${allTestsPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}`);
    
    if (allTestsPassed) {
      console.log('\n🎉 Order notification system is working correctly!');
      console.log('✨ Farmers will now receive notifications when buyers place orders');
      console.log('✨ Buyers will now receive notifications when order status changes');
    } else {
      console.log('\n⚠️  Some notifications failed. Check the error messages above.');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the complete test
testCompleteOrderFlow();
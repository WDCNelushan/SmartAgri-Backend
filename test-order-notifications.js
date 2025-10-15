/**
 * Test Script for Order Notifications
 * 
 * This script tests the order notification functionality to ensure:
 * 1. Farmers receive notifications when buyers place orders for their crops
 * 2. Drivers receive notifications when orders are ready for pickup
 * 3. Buyers receive notifications when order status changes
 */

import mongoose from 'mongoose';
import Order from './models/order.js';
import Crop from './models/crops.js';
import NotificationService from './services/notificationService.js';
import User from './models/users.js';

// Test configuration
const TEST_CONFIG = {
  // Test order data
  testOrder: {
    orderId: 'TEST001',
    email: 'buyer@test.com',
    orderedItems: [
      { cropId: 'CROP0001', quantity: 10 }
    ],
    address: '123 Test Street, Test City',
    phone: '+1234567890',
    status: 'pending'
  },
  
  // Test crop data
  testCrop: {
    cropID: 'CROP0001',
    farmerId: 'FARMER001',
    farmerName: 'Test Farmer',
    name: 'Test Tomatoes',
    quantity: 100,
    price: 5.50,
    ControlPrice: 5.00
  },
  
  // Test buyer data
  testBuyer: {
    _id: 'BUYER001',
    email: 'buyer@test.com',
    name: 'Test Buyer'
  },
  
  // Test farmer data
  testFarmer: {
    _id: 'FARMER001',
    name: 'Test Farmer',
    email: 'farmer@test.com'
  },
  
  // Test driver data
  testDriver: {
    _id: 'DRIVER001',
    name: 'Test Driver',
    email: 'driver@test.com',
    role: 'driver',
    isBlocked: false,
    driverDetails: { isAvailable: true }
  }
};

/**
 * Test 1: New Order Notification to Farmer
 */
async function testNewOrderNotification() {
  console.log('\n🧪 Testing New Order Notification to Farmer...');
  
  try {
    const orderData = {
      orderId: TEST_CONFIG.testOrder.orderId,
      farmerId: TEST_CONFIG.testCrop.farmerId,
      cropName: TEST_CONFIG.testCrop.name,
      quantity: TEST_CONFIG.testOrder.orderedItems[0].quantity,
      price: TEST_CONFIG.testCrop.price,
      totalAmount: TEST_CONFIG.testCrop.price * TEST_CONFIG.testOrder.orderedItems[0].quantity,
      address: TEST_CONFIG.testOrder.address,
      phone: TEST_CONFIG.testOrder.phone,
      status: TEST_CONFIG.testOrder.status,
      date: new Date(),
      items: TEST_CONFIG.testOrder.orderedItems,
      crops: [TEST_CONFIG.testCrop]
    };
    
    const buyerData = TEST_CONFIG.testBuyer;
    
    const result = await NotificationService.notifyNewOrder(orderData, buyerData);
    
    if (result.success) {
      console.log('✅ New order notification sent successfully!');
      console.log(`   Notification ID: ${result.notification._id}`);
      console.log(`   Recipient: ${result.notification.recipient}`);
      console.log(`   Message: ${result.notification.message}`);
    } else {
      console.log('❌ Failed to send new order notification');
      console.log(`   Error: ${result.error}`);
    }
    
    return result;
  } catch (error) {
    console.log('❌ Error in testNewOrderNotification:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Test 2: Order Processing Notification to Buyer
 */
async function testOrderProcessingNotification() {
  console.log('\n🧪 Testing Order Processing Notification to Buyer...');
  
  try {
    const orderData = {
      _id: 'test_order_id',
      orderId: TEST_CONFIG.testOrder.orderId,
      buyerId: TEST_CONFIG.testBuyer.email,
      status: 'processing',
      address: TEST_CONFIG.testOrder.address,
      phone: TEST_CONFIG.testOrder.phone,
      cropType: TEST_CONFIG.testCrop.name
    };
    
    const farmerData = TEST_CONFIG.testFarmer;
    
    const result = await NotificationService.notifyOrderProcessing(orderData, farmerData);
    
    if (result.success) {
      console.log('✅ Order processing notification sent successfully!');
      console.log(`   Notification ID: ${result.notification._id}`);
      console.log(`   Recipient: ${result.notification.recipient}`);
      console.log(`   Message: ${result.notification.message}`);
    } else {
      console.log('❌ Failed to send order processing notification');
      console.log(`   Error: ${result.error}`);
    }
    
    return result;
  } catch (error) {
    console.log('❌ Error in testOrderProcessingNotification:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Test 3: Driver Assignment Notification
 */
async function testDriverAssignmentNotification() {
  console.log('\n🧪 Testing Driver Assignment Notification...');
  
  try {
    const orderData = {
      _id: 'test_order_id',
      orderId: TEST_CONFIG.testOrder.orderId,
      pickupLocation: TEST_CONFIG.testOrder.address,
      deliveryLocation: TEST_CONFIG.testOrder.address
    };
    
    const driverData = TEST_CONFIG.testDriver;
    
    const result = await NotificationService.notifyDriverAssigned(orderData, driverData);
    
    if (result.success) {
      console.log('✅ Driver assignment notification sent successfully!');
      console.log(`   Notification ID: ${result.notification._id}`);
      console.log(`   Recipient: ${result.notification.recipient}`);
      console.log(`   Message: ${result.notification.message}`);
    } else {
      console.log('❌ Failed to send driver assignment notification');
      console.log(`   Error: ${result.error}`);
    }
    
    return result;
  } catch (error) {
    console.log('❌ Error in testDriverAssignmentNotification:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Test 4: Check Recent Notifications
 */
async function checkRecentNotifications() {
  console.log('\n📋 Checking Recent Notifications...');
  
  try {
    const Notification = (await import('./models/notifications.js')).default;
    
    // Get recent notifications (last 10)
    const recentNotifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(10);
    
    console.log(`Found ${recentNotifications.length} recent notifications:`);
    
    recentNotifications.forEach((notification, index) => {
      console.log(`\n${index + 1}. ${notification.title}`);
      console.log(`   Type: ${notification.type}`);
      console.log(`   Recipient: ${notification.recipient}`);
      console.log(`   Message: ${notification.message}`);
      console.log(`   Created: ${notification.createdAt}`);
      console.log(`   Read: ${notification.isRead ? 'Yes' : 'No'}`);
    });
    
    return recentNotifications;
  } catch (error) {
    console.log('❌ Error checking recent notifications:', error.message);
    return [];
  }
}

/**
 * Main Test Runner
 */
async function runOrderNotificationTests() {
  console.log('🚀 Starting Order Notification Tests...');
  console.log('=' .repeat(50));
  
  const results = {
    newOrder: null,
    orderProcessing: null,
    driverAssignment: null,
    recentNotifications: []
  };
  
  try {
    // Test 1: New Order Notification
    results.newOrder = await testNewOrderNotification();
    
    // Test 2: Order Processing Notification
    results.orderProcessing = await testOrderProcessingNotification();
    
    // Test 3: Driver Assignment Notification
    results.driverAssignment = await testDriverAssignmentNotification();
    
    // Test 4: Check Recent Notifications
    results.recentNotifications = await checkRecentNotifications();
    
    // Summary
    console.log('\n📊 Test Summary:');
    console.log('=' .repeat(50));
    console.log(`New Order Notification: ${results.newOrder?.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Order Processing Notification: ${results.orderProcessing?.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Driver Assignment Notification: ${results.driverAssignment?.success ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`Recent Notifications Found: ${results.recentNotifications.length}`);
    
    const passCount = [results.newOrder, results.orderProcessing, results.driverAssignment]
      .filter(r => r?.success).length;
    
    console.log(`\n🎯 Overall Result: ${passCount}/3 tests passed`);
    
    if (passCount === 3) {
      console.log('🎉 All order notification tests passed!');
    } else {
      console.log('⚠️  Some tests failed. Check the error messages above.');
    }
    
  } catch (error) {
    console.log('❌ Fatal error in test runner:', error.message);
  }
  
  return results;
}

/**
 * Usage Instructions
 */
function printUsageInstructions() {
  console.log('\n📖 How to use this test script:');
  console.log('=' .repeat(50));
  console.log('1. Make sure your MongoDB connection is active');
  console.log('2. Run: node test-order-notifications.js');
  console.log('3. Check the console output for test results');
  console.log('4. Use the Postman collection for end-to-end testing');
  console.log('\n🔍 What this script tests:');
  console.log('• New order notifications to farmers');
  console.log('• Order status change notifications to buyers');
  console.log('• Driver assignment notifications');
  console.log('• Recent notification retrieval');
  console.log('\n💡 Tips:');
  console.log('• Check the notifications collection in MongoDB');
  console.log('• Use the notification testing endpoints in Postman');
  console.log('• Monitor console logs during actual order creation');
}

// Export for use in other scripts
export { runOrderNotificationTests, TEST_CONFIG };

// Run tests if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  printUsageInstructions();
  
  // You can uncomment the line below to run tests automatically
  // await runOrderNotificationTests();
  
  console.log('\n💻 To run the tests, uncomment the line in this script or use:');
  console.log('import { runOrderNotificationTests } from "./test-order-notifications.js";');
  console.log('await runOrderNotificationTests();');
}
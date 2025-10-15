/**
 * Quick test to verify order notification creation
 * Run this with: node quick-notification-test.js
 */

import NotificationService from './services/notificationService.js';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

console.log('🧪 Testing notification creation...');

// Connect to database
async function connectDB() {
  try {
    const mongoUrl = process.env.MONGO_DB_URI;
    if (!mongoUrl) {
      throw new Error('MONGO_DB_URI not found in environment variables');
    }
    
    await mongoose.connect(mongoUrl);
    console.log('✅ Database connected successfully');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
}

async function testNotification() {
  // Connect to database first
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  // Test data with proper ObjectIds
  const testId = Date.now(); // Add unique identifier to avoid duplicates
  const orderData = {
    _id: new mongoose.Types.ObjectId(),
    orderId: `TEST${testId}`,
    farmerId: new mongoose.Types.ObjectId(),
    cropType: 'Tomatoes',
    quantity: 10,
    unit: 'kg',
    totalAmount: 55.00,
    createdAt: new Date()
  };

  const buyerData = {
    _id: new mongoose.Types.ObjectId(),
    email: `buyer${testId}@test.com`,
    name: `Test Buyer ${testId}`
  };

  console.log('📤 Sending notification with data:');
  console.log('OrderData:', {
    ...orderData,
    _id: orderData._id.toString(),
    farmerId: orderData.farmerId.toString()
  });
  console.log('BuyerData:', {
    ...buyerData,
    _id: buyerData._id.toString()
  });

  try {
    const result = await NotificationService.notifyNewOrder(orderData, buyerData);
    
    console.log('\n📥 Notification Result:');
    console.log('Success:', result.success);
    
    if (result.success) {
      console.log('✅ Notification created successfully!');
      console.log('Notification ID:', result.notification._id);
      console.log('Recipient:', result.notification.recipient);
      console.log('Title:', result.notification.title);
      console.log('Message:', result.notification.message);
      console.log('Type:', result.notification.type);
    } else {
      console.log('❌ Notification creation failed');
      console.log('Error:', result.error);
    }
  } catch (error) {
    console.log('❌ Exception occurred:', error.message);
    console.log('Stack:', error.stack);
  } finally {
    // Close database connection
    await mongoose.connection.close();
    console.log('\n🔍 Check your MongoDB notifications collection to verify the notification was created.');
    console.log('Database connection closed.');
  }
}

// Run the test
testNotification();
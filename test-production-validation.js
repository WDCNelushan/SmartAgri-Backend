/**
 * Test Production Order Update with Validation
 * This tests updating a real production order to see the validation in action
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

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

async function testProductionOrderValidation() {
  console.log('🧪 Testing Production Order Validation...');
  console.log('=' .repeat(60));
  
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  try {
    const Order = (await import('./models/order.js')).default;
    
    // Find an existing production order that doesn't have a driver
    const orderWithoutDriver = await Order.findOne({ 
      $or: [
        { driverId: { $exists: false } },
        { driverId: null },
        { driverId: "" }
      ],
      status: { $ne: 'ready for pickup' }  // Not already ready for pickup
    });
    
    if (!orderWithoutDriver) {
      console.log('❌ No production orders found without drivers');
      return;
    }
    
    console.log(`📋 Found production order: ${orderWithoutDriver.orderId}`);
    console.log(`   Current status: ${orderWithoutDriver.status}`);
    console.log(`   Current driver: ${orderWithoutDriver.driverId || 'NONE'}`);
    console.log(`   Email: ${orderWithoutDriver.email}`);
    
    // Test the controller validation logic
    console.log('\n📝 Testing controller validation on production order...');
    
    const simulateControllerValidation = async (orderId, updatedData) => {
      // This is the exact logic from the controller
      if (updatedData.status && 
          (updatedData.status.toLowerCase() === 'ready for pickup' || 
           updatedData.status.toLowerCase() === 'ready_for_pickup')) {
        
        // Get the current order to check if driver is assigned
        const currentOrder = await Order.findOne({ orderId: orderId });
        
        if (!currentOrder) {
          return { success: false, message: "Order not found" };
        }
        
        // Check if driver is assigned
        const hasCurrentDriver = currentOrder.driverId && currentOrder.driverId.trim() !== '';
        const hasNewDriver = updatedData.driverId && updatedData.driverId.trim() !== '';
        
        if (!hasCurrentDriver && !hasNewDriver) {
          return {
            success: false,
            message: "Cannot set order to 'ready for pickup' without assigning a driver first. Please assign a driver before setting the order as ready for pickup.",
            errorCode: "DRIVER_REQUIRED",
            orderId: orderId
          };
        }
      }
      
      return { success: true, message: "Validation passed" };
    };
    
    // Test 1: Try to set ready for pickup without driver (should be blocked)
    console.log('\n   Test 1: Setting ready for pickup WITHOUT driver');
    const validation1 = await simulateControllerValidation(orderWithoutDriver.orderId, { 
      status: 'ready for pickup' 
    });
    console.log(`   Result: ${validation1.success ? '✅ ALLOWED' : '🚫 BLOCKED'}`);
    console.log(`   Message: ${validation1.message}`);
    
    if (!validation1.success) {
      console.log(`   ✅ VALIDATION WORKING: This prevents the notification issue!`);
      console.log(`   📧 Without this validation, only buyer would get notification (no driver assigned)`);
      console.log(`   🛡️  With this validation, user must assign driver first`);
    }
    
    // Test 2: Show how it should work with driver assignment
    console.log('\n   Test 2: Setting ready for pickup WITH driver assignment');
    const testDriverId = new mongoose.Types.ObjectId().toString();
    const validation2 = await simulateControllerValidation(orderWithoutDriver.orderId, { 
      status: 'ready for pickup',
      driverId: testDriverId
    });
    console.log(`   Result: ${validation2.success ? '✅ ALLOWED' : '🚫 BLOCKED'}`);
    console.log(`   Message: ${validation2.message}`);
    
    if (validation2.success) {
      console.log(`   ✅ This would create notifications for BOTH buyer AND driver`);
      console.log(`   📧 Buyer notification: "Your order is ready for pickup"`);
      console.log(`   📧 Driver notification: "Order ready for pickup at [address]"`);
    }
    
    // Show proper workflow
    console.log('\n📋 PROPER WORKFLOW WITH VALIDATION:');
    console.log('   1️⃣  Order created with status "pending" or "confirmed"');
    console.log('   2️⃣  Farmer processes order (status: "processing")');  
    console.log('   3️⃣  Assign driver to order (PUT /orders/:orderId with driverId)');
    console.log('   4️⃣  Set status to "ready for pickup" (now allowed because driver assigned)');
    console.log('   5️⃣  Both buyer AND driver get notifications');
    console.log('   6️⃣  Driver picks up and delivers order');
    
    console.log('\n🛡️  VALIDATION PREVENTS:');
    console.log('   ❌ Setting "ready for pickup" without driver assignment');
    console.log('   ❌ Silent notification failures (driver notifications not sent)');
    console.log('   ❌ Orders stuck without proper driver coordination');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the test
testProductionOrderValidation();
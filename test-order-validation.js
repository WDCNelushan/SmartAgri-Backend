/**
 * Test Order Status Validation
 * This tests the new validation that prevents setting orders to "ready for pickup" without a driver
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

async function testOrderStatusValidation() {
  console.log('🧪 Testing Order Status Validation...');
  console.log('=' .repeat(60));
  
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  try {
    // Import models dynamically
    const Order = (await import('./models/order.js')).default;
    const Crop = (await import('./models/crops.js')).default;
    const User = (await import('./models/users.js')).default;

    // Step 1: Create a test order WITHOUT driver
    console.log('\n📝 Step 1: Creating test order WITHOUT driver...');
    
    const testFarmerId = new mongoose.Types.ObjectId();
    const testBuyerId = new mongoose.Types.ObjectId();
    const testCropId = `CROP${Date.now()}`;
    
    // Create test crop
    const testCrop = new Crop({
      cropID: testCropId,
      farmerId: testFarmerId,
      farmerName: 'Test Farmer',
      name: 'Test Spinach',
      quantity: 25,
      harvestDate: new Date(),
      price: 6.00,
      ControlPrice: 5.50,
      description: 'Fresh test spinach',
      state: 'Approv'
    });
    
    await testCrop.save();
    console.log(`✅ Created test crop: ${testCropId}`);

    // Create test order WITHOUT driver
    const orderId = `TEST_ORDER_${Date.now()}`;
    const testOrder = new Order({
      orderId: orderId,
      email: 'test@example.com',
      orderedItems: [
        {
          cropId: testCropId,
          quantity: 8
        }
      ],
      address: 'Test Address',
      phone: '+1234567890',
      status: 'confirmed'
      // NOTE: No driverId assigned
    });
    
    await testOrder.save();
    console.log(`✅ Created test order: ${orderId} (NO driver assigned)`);

    // Step 2: Test trying to set status to "ready for pickup" WITHOUT driver
    console.log('\n📝 Step 2: Testing validation - trying to set "ready for pickup" WITHOUT driver...');
    
    try {
      const updateResult = await Order.findOneAndUpdate(
        { orderId: orderId },
        { status: 'ready for pickup' },
        { new: true }
      );
      
      // This should actually succeed in the database level
      // The validation is in the controller, not the model
      console.log('⚠️  Database update succeeded (validation is in controller, not model)');
      console.log(`   Updated status: ${updateResult.status}`);
      console.log(`   Driver assigned: ${updateResult.driverId || 'NONE'}`);
      
      // Reset status for next test
      await Order.findOneAndUpdate(
        { orderId: orderId },
        { status: 'confirmed' },
        { new: true }
      );
      
    } catch (error) {
      console.log(`❌ Database update failed: ${error.message}`);
    }

    // Step 3: Test the controller validation by simulating the API call logic
    console.log('\n📝 Step 3: Testing controller validation logic...');
    
    // Simulate the controller validation logic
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
    
    // Test 1: Try to set ready for pickup without driver
    console.log('\n   Test 1: ready for pickup WITHOUT driver');
    const validation1 = await simulateControllerValidation(orderId, { status: 'ready for pickup' });
    console.log(`   Result: ${validation1.success ? 'ALLOWED' : 'BLOCKED'}`);
    console.log(`   Message: ${validation1.message}`);
    
    // Test 2: Try to set ready for pickup WITH driver in update data
    console.log('\n   Test 2: ready for pickup WITH driver in update');
    const testDriverId = new mongoose.Types.ObjectId().toString();
    const validation2 = await simulateControllerValidation(orderId, { 
      status: 'ready for pickup',
      driverId: testDriverId
    });
    console.log(`   Result: ${validation2.success ? 'ALLOWED' : 'BLOCKED'}`);
    console.log(`   Message: ${validation2.message}`);

    // Step 4: Test with pre-assigned driver
    console.log('\n📝 Step 4: Testing with pre-assigned driver...');
    
    // Assign a driver to the order first
    const driverId = new mongoose.Types.ObjectId().toString();
    await Order.findOneAndUpdate(
      { orderId: orderId },
      { driverId: driverId },
      { new: true }
    );
    console.log(`✅ Assigned driver: ${driverId}`);
    
    // Now test validation with pre-assigned driver
    const validation3 = await simulateControllerValidation(orderId, { status: 'ready for pickup' });
    console.log(`   Result: ${validation3.success ? 'ALLOWED' : 'BLOCKED'}`);
    console.log(`   Message: ${validation3.message}`);

    // Step 5: Test other status changes are not affected
    console.log('\n📝 Step 5: Testing other status changes are not affected...');
    
    const statusesToTest = ['processing', 'confirmed', 'delivered', 'cancelled'];
    
    for (const status of statusesToTest) {
      // Remove driver to test that other statuses work without driver
      await Order.findOneAndUpdate(
        { orderId: orderId },
        { $unset: { driverId: "" } },
        { new: true }
      );
      
      const validation = await simulateControllerValidation(orderId, { status: status });
      console.log(`   Status "${status}": ${validation.success ? 'ALLOWED' : 'BLOCKED'}`);
    }

    // Clean up
    console.log('\n📝 Cleaning up...');
    await testOrder.deleteOne();
    await testCrop.deleteOne();
    console.log('✅ Cleanup completed');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the test
testOrderStatusValidation();
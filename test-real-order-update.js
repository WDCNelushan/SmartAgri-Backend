/**
 * Test Real Order Update Scenario
 * This simulates updating an actual order status to "ready for pickup"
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

async function testRealOrderUpdate() {
  console.log('🧪 Testing Real Order Update to "Ready for Pickup"...');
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
    
    // Step 1: Create a complete test setup
    console.log('\n📝 Step 1: Creating test order with driver...');
    
    const testFarmerId = new mongoose.Types.ObjectId();
    const testBuyerId = new mongoose.Types.ObjectId();
    const testDriverId = new mongoose.Types.ObjectId();
    const testCropId = `CROP${Date.now()}`;
    
    // Create test buyer
    const testBuyer = new User({
      _id: testBuyerId,
      name: 'Real Test Buyer',
      email: 'realbuyer@example.com',
      password: 'testpassword123',
      role: 'buyer',
      nic: '111111111V',
      phone: '+1111111111',
      address: '111 Real Buyer Street',
      district: 'Colombo',
      isBlocked: false,
      buyerDetails: {
        shopName: 'Real Test Shop'
      }
    });
    
    await testBuyer.save();
    console.log(`✅ Created test buyer: ${testBuyerId}`);

    // Create test driver
    const testDriver = new User({
      _id: testDriverId,
      name: 'Real Test Driver',
      email: 'realdriver@example.com',
      password: 'testpassword123',
      role: 'driver',
      nic: '222222222V',
      phone: '+2222222222',
      address: '222 Real Driver Street',
      district: 'Gampaha',
      isBlocked: false,
      driverDetails: {
        isAvailable: true,
        licenseNumber: 'REAL123',
        vehicleType: 'truck'
      }
    });
    
    await testDriver.save();
    console.log(`✅ Created test driver: ${testDriverId}`);
    
    // Create test crop
    const testCrop = new Crop({
      cropID: testCropId,
      farmerId: testFarmerId,
      farmerName: 'Real Test Farmer',
      name: 'Real Test Spinach',
      quantity: 25,
      harvestDate: new Date(),
      price: 6.00,
      ControlPrice: 5.50,
      description: 'Fresh real test spinach',
      state: 'Approv'
    });
    
    await testCrop.save();
    console.log(`✅ Created test crop: ${testCropId} for farmer: ${testFarmerId}`);

    // Create test order WITH driver assigned
    const orderId = `REAL_ORDER_${Date.now()}`;
    const testOrder = new Order({
      orderId: orderId,
      email: testBuyer.email,
      orderedItems: [
        {
          cropId: testCropId,
          quantity: 8
        }
      ],
      address: '333 Real Pickup Address',
      phone: testBuyer.phone,
      status: 'confirmed',
      driverId: testDriverId, // IMPORTANT: Driver is assigned
      assignedAt: new Date()
    });
    
    await testOrder.save();
    console.log(`✅ Created test order: ${orderId}`);
    console.log(`   Driver assigned: ${testOrder.driverId}`);
    console.log(`   Driver assigned at: ${testOrder.assignedAt}`);

    // Step 2: Simulate the order controller updateOrder function
    console.log('\n📝 Step 2: Simulating order status update...');
    
    // This simulates what happens when PUT /orders/:orderId is called
    const updatedData = { status: 'ready for pickup' };
    
    const updatedOrder = await Order.findOneAndUpdate(
      { orderId: orderId },
      updatedData,
      { new: true }
    );
    
    console.log('📋 Order after update:');
    console.log(`   Status: ${updatedOrder.status}`);
    console.log(`   Driver ID: ${updatedOrder.driverId}`);
    console.log(`   Driver ID Type: ${typeof updatedOrder.driverId}`);
    console.log(`   Has Driver: ${!!updatedOrder.driverId}`);

    // Step 3: Manually trigger the notification logic from the controller
    console.log('\n📝 Step 3: Triggering notification logic...');
    
    // Simulate the exact logic from the controller
    const buyerEmail = updatedOrder.email;
    const cropIds = updatedOrder.orderedItems.map(item => item.cropId);
    
    // Try to find the buyer by email
    let buyerObjectId;
    try {
      const buyer = await User.findOne({ email: buyerEmail });
      buyerObjectId = buyer ? buyer._id : new mongoose.Types.ObjectId();
      console.log(`   Found buyer: ${buyerObjectId}`);
    } catch (e) {
      buyerObjectId = new mongoose.Types.ObjectId();
      console.log(`   Buyer not found, using fallback: ${buyerObjectId}`);
    }
    
    // Get crops to find farmers
    const crops = await Crop.find({ cropID: { $in: cropIds } });
    const farmerIds = [...new Set(crops.map(crop => crop.farmerId))];
    
    console.log(`   Found ${crops.length} crops for ${farmerIds.length} farmers`);
    
    // Prepare order data exactly like the controller does
    const orderData = {
      _id: updatedOrder._id,
      orderId: updatedOrder.orderId,
      buyerId: buyerObjectId,
      driverId: updatedOrder.driverId, // THIS IS KEY
      status: updatedData.status,
      address: updatedOrder.address,
      phone: updatedOrder.phone,
      orderedItems: updatedOrder.orderedItems,
      pickupLocation: updatedOrder.address,
      deliveryLocation: updatedOrder.address,
      cropType: crops.length > 0 ? crops[0].name : 'Mixed crops'
    };
    
    console.log('📤 OrderData prepared:');
    console.log(`   orderId: ${orderData.orderId}`);
    console.log(`   buyerId: ${orderData.buyerId}`);
    console.log(`   driverId: ${orderData.driverId}`);
    console.log(`   driverId type: ${typeof orderData.driverId}`);
    console.log(`   has driverId: ${!!orderData.driverId}`);

    // Import and call the notification service
    const NotificationService = (await import('./services/notificationService.js')).default;
    
    for (const farmerId of farmerIds) {
      console.log(`\n   Processing farmer: ${farmerId}`);
      
      const farmerObjectId = mongoose.Types.ObjectId.isValid(farmerId) 
        ? new mongoose.Types.ObjectId(farmerId)
        : new mongoose.Types.ObjectId();
      const farmerData = { _id: farmerObjectId, name: `Real Farmer ${farmerId}` };
      
      console.log(`   Calling notifyReadyForPickup...`);
      const result = await NotificationService.notifyReadyForPickup(orderData, farmerData);
      
      console.log(`   Result: ${result.success ? 'SUCCESS' : 'FAILED'}`);
      if (result.success) {
        console.log(`   Notified ${result.notificationCount} recipients`);
        console.log(`   Buyer notified: ${result.buyerNotified}`);
        console.log(`   Driver notified: ${result.driverNotified}`);
      } else {
        console.log(`   Error: ${result.error}`);
      }
    }

    // Step 4: Check what got created in the database
    console.log('\n📝 Step 4: Checking database results...');
    
    const Notification = (await import('./models/notifications.js')).default;
    const orderNotifications = await Notification.find({
      type: 'ready_for_pickup',
      relatedEntityId: updatedOrder._id
    });
    
    console.log(`📋 Found ${orderNotifications.length} notifications for this order:`);
    orderNotifications.forEach((notif, index) => {
      console.log(`${index + 1}. To: ${notif.recipientRole}`);
      console.log(`   Recipient: ${notif.recipient}`);
      console.log(`   Title: ${notif.title}`);
      console.log(`   Message: ${notif.message}`);
    });

    // Clean up
    console.log('\n📝 Cleaning up...');
    await testOrder.deleteOne();
    await testCrop.deleteOne();
    await testBuyer.deleteOne();
    await testDriver.deleteOne();
    await Notification.deleteMany({ relatedEntityId: updatedOrder._id });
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
testRealOrderUpdate();
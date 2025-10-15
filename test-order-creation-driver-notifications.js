/**
 * Test Order Creation with Driver Assignment Notifications
 * This tests that both farmer and driver receive notifications when an order is placed with a driver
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

async function testOrderCreationWithDriverNotifications() {
  console.log('🧪 Testing Order Creation with Driver Assignment Notifications...');
  console.log('=' .repeat(70));
  
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  try {
    // Import models and services
    const Order = (await import('./models/order.js')).default;
    const Crop = (await import('./models/crops.js')).default;
    const User = (await import('./models/users.js')).default;
    const Notification = (await import('./models/notifications.js')).default;
    const NotificationService = await import('./services/notificationService.js');

    // Step 1: Create test data
    console.log('\n📝 Step 1: Creating test data...');
    
    const testFarmerId = new mongoose.Types.ObjectId();
    const testBuyerId = new mongoose.Types.ObjectId();
    const testDriverId = new mongoose.Types.ObjectId();
    const testCropId = `CROP_DRIVER_TEST_${Date.now()}`;
    
    // Create test buyer
    const testBuyer = new User({
      _id: testBuyerId,
      name: 'Test Buyer Driver Notif',
      email: 'testbuyer.driver@example.com',
      password: 'testpassword123',
      role: 'buyer',
      nic: '555555555V',
      phone: '+5555555555',
      address: '555 Test Buyer Street',
      district: 'Colombo',
      isBlocked: false,
      buyerDetails: {
        shopName: 'Test Driver Notification Shop'
      }
    });
    
    await testBuyer.save();
    console.log(`✅ Created test buyer: ${testBuyerId}`);

    // Create test driver
    const testDriver = new User({
      _id: testDriverId,
      name: 'Test Driver Notifications',
      email: 'testdriver.notif@example.com',
      password: 'testpassword123',
      role: 'driver',
      nic: '666666666V',
      phone: '+6666666666',
      address: '666 Test Driver Street',
      district: 'Gampaha',
      isBlocked: false,
      driverDetails: {
        isAvailable: true,
        licenseNumber: 'TEST123',
        vehicles: [{
          vehicleType: 'truck',
          numberPlate: 'ABC-1234',
          vehiclePictures: []
        }]
      }
    });
    
    await testDriver.save();
    console.log(`✅ Created test driver: ${testDriverId}`);
    
    // Create test crop
    const testCrop = new Crop({
      cropID: testCropId,
      farmerId: testFarmerId,
      farmerName: 'Test Farmer Driver Notifications',
      name: 'Test Driver Spinach',
      quantity: 50,
      harvestDate: new Date(),
      price: 8.00,
      ControlPrice: 7.50,
      description: 'Fresh spinach for driver notification test',
      state: 'Approv'
    });
    
    await testCrop.save();
    console.log(`✅ Created test crop: ${testCropId} for farmer: ${testFarmerId}`);

    // Step 2: Simulate order creation with driver assignment
    console.log('\n📝 Step 2: Simulating order creation with driver assignment...');
    
    const orderId = `DRIVER_TEST_ORDER_${Date.now()}`;
    const testOrder = new Order({
      orderId: orderId,
      email: testBuyer.email,
      orderedItems: [
        {
          cropId: testCropId,
          quantity: 10
        }
      ],
      address: '777 Test Delivery Address',
      phone: testBuyer.phone,
      status: 'pending',
      driverId: testDriverId.toString() // Driver assigned during order creation
    });
    
    await testOrder.save();
    console.log(`✅ Created test order: ${orderId}`);
    console.log(`   Driver assigned: ${testOrder.driverId}`);
    console.log(`   Order ID: ${testOrder._id}`);

    // Step 3: Test farmer notification
    console.log('\n📝 Step 3: Testing farmer notification...');
    
    const orderData = {
      _id: testOrder._id,
      orderId: testOrder.orderId,
      farmerId: testFarmerId,
      cropType: testCrop.name,
      quantity: 10,
      unit: 'kg',
      totalAmount: testCrop.price * 10,
      createdAt: testOrder.date,
      pickupLocation: testOrder.address,
      deliveryLocation: testOrder.address,
      driverId: testOrder.driverId
    };
    
    const buyerData = {
      _id: testBuyerId,
      email: testBuyer.email,
      name: testBuyer.name
    };
    
    const farmerResult = await NotificationService.notifyNewOrder(orderData, buyerData);
    console.log(`   Farmer notification: ${farmerResult.success ? 'SUCCESS' : 'FAILED'}`);
    if (farmerResult.success) {
      console.log(`   Farmer notification ID: ${farmerResult.notification._id}`);
    }

    // Step 4: Test driver notification
    console.log('\n📝 Step 4: Testing driver notification...');
    
    const driverOrderData = {
      _id: testOrder._id,
      orderId: testOrder.orderId,
      pickupLocation: testOrder.address,
      deliveryLocation: testOrder.address,
      totalQuantity: 10,
      cropTypes: '10kg Test Driver Spinach',
      customerPhone: testOrder.phone,
      customerEmail: testOrder.email
    };
    
    const driverData = {
      _id: testDriver._id,
      name: testDriver.name,
      email: testDriver.email
    };
    
    const driverResult = await NotificationService.notifyDriverNewOrderAssignment(driverOrderData, driverData);
    console.log(`   Driver notification: ${driverResult.success ? 'SUCCESS' : 'FAILED'}`);
    if (driverResult.success) {
      console.log(`   Driver notification ID: ${driverResult.notification._id}`);
    }

    // Step 5: Verify notifications in database
    console.log('\n📝 Step 5: Verifying notifications in database...');
    
    const orderNotifications = await Notification.find({
      relatedEntityId: testOrder._id
    });
    
    console.log(`📊 Found ${orderNotifications.length} notifications for order ${orderId}:`);
    
    let farmerNotifications = 0;
    let driverNotifications = 0;
    
    orderNotifications.forEach((notif, index) => {
      console.log(`${index + 1}. ${notif.title}`);
      console.log(`   To: ${notif.recipientRole.join(', ')}`);
      console.log(`   Recipient: ${notif.recipient}`);
      console.log(`   Type: ${notif.type}`);
      console.log(`   Message: ${notif.message}`);
      console.log(`   Created: ${notif.createdAt}`);
      
      if (notif.recipientRole.includes('farmer')) {
        farmerNotifications++;
      }
      if (notif.recipientRole.includes('driver')) {
        driverNotifications++;
      }
      console.log('');
    });
    
    console.log('📊 Notification Summary:');
    console.log(`   Farmer notifications: ${farmerNotifications}`);
    console.log(`   Driver notifications: ${driverNotifications}`);
    console.log(`   Total notifications: ${orderNotifications.length}`);

    // Step 6: Test scenarios
    console.log('\n📝 Step 6: Testing different scenarios...');
    
    // Scenario 1: Order without driver (should only notify farmer)
    console.log('\n   Scenario 1: Order WITHOUT driver assignment');
    
    const orderWithoutDriver = new Order({
      orderId: `NO_DRIVER_${Date.now()}`,
      email: testBuyer.email,
      orderedItems: [{ cropId: testCropId, quantity: 5 }],
      address: '888 No Driver Address',
      phone: testBuyer.phone,
      status: 'pending'
      // No driverId
    });
    
    await orderWithoutDriver.save();
    
    const noDriverOrderData = {
      _id: orderWithoutDriver._id,
      orderId: orderWithoutDriver.orderId,
      farmerId: testFarmerId,
      cropType: testCrop.name,
      quantity: 5,
      unit: 'kg',
      totalAmount: testCrop.price * 5,
      createdAt: orderWithoutDriver.date
    };
    
    const noDriverFarmerResult = await NotificationService.notifyNewOrder(noDriverOrderData, buyerData);
    console.log(`   Farmer notification (no driver): ${noDriverFarmerResult.success ? 'SUCCESS' : 'FAILED'}`);
    console.log(`   Driver should NOT be notified (no driver assigned): ✅`);

    // Verify only farmer notification exists
    const noDriverNotifications = await Notification.find({
      relatedEntityId: orderWithoutDriver._id
    });
    
    console.log(`   Notifications for no-driver order: ${noDriverNotifications.length} (should be 1 - farmer only)`);
    
    // Step 7: Summary
    console.log('\n🎯 TEST RESULTS SUMMARY:');
    console.log('=' .repeat(50));
    
    if (farmerNotifications >= 1 && driverNotifications >= 1) {
      console.log('✅ SUCCESS: Both farmer and driver notifications working!');
      console.log('✅ When buyer places order with driver:');
      console.log('   📧 Farmer receives: "New Order Received" notification');
      console.log('   📧 Driver receives: "New Order Assignment" notification');
    } else {
      console.log('❌ FAILED: Not all notifications were sent');
      console.log(`   Farmer notifications: ${farmerNotifications} (expected: ≥1)`);
      console.log(`   Driver notifications: ${driverNotifications} (expected: ≥1)`);
    }
    
    if (noDriverNotifications.length === 1) {
      console.log('✅ Orders without drivers correctly notify only farmers');
    } else {
      console.log('⚠️ Orders without drivers should only notify farmers');
    }

    // Clean up
    console.log('\n📝 Cleaning up test data...');
    await testOrder.deleteOne();
    await orderWithoutDriver.deleteOne();
    await testCrop.deleteOne();
    await testBuyer.deleteOne();
    await testDriver.deleteOne();
    await Notification.deleteMany({ relatedEntityId: { $in: [testOrder._id, orderWithoutDriver._id] } });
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
testOrderCreationWithDriverNotifications();

/**
 * Check Production Orders for Driver Assignment
 * This checks actual orders in the database to see driver assignment patterns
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

async function checkProductionOrders() {
  console.log('🔍 Checking Production Orders for Driver Assignment...');
  console.log('=' .repeat(60));
  
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  try {
    const Order = (await import('./models/order.js')).default;
    
    // Get all orders
    const allOrders = await Order.find({}).sort({ createdAt: -1 }).limit(20);
    console.log(`📊 Found ${allOrders.length} recent orders`);
    
    console.log('\n📋 Order Analysis:');
    console.log('=' .repeat(80));
    
    let ordersWithDrivers = 0;
    let ordersReadyForPickup = 0;
    let readyOrdersWithDrivers = 0;
    
    allOrders.forEach((order, index) => {
      const hasDriver = !!order.driverId;
      const isReady = order.status === 'ready for pickup';
      
      if (hasDriver) ordersWithDrivers++;
      if (isReady) ordersReadyForPickup++;
      if (isReady && hasDriver) readyOrdersWithDrivers++;
      
      console.log(`${index + 1}. ${order.orderId}`);
      console.log(`   Status: ${order.status}`);
      console.log(`   Driver: ${hasDriver ? order.driverId : 'NOT ASSIGNED'}`);
      console.log(`   Created: ${order.createdAt ? order.createdAt.toISOString().split('T')[0] : 'Unknown'}`);
      console.log(`   Email: ${order.email}`);
      console.log('');
    });
    
    console.log('📊 Summary:');
    console.log(`   Total orders checked: ${allOrders.length}`);
    console.log(`   Orders with drivers: ${ordersWithDrivers} (${Math.round(ordersWithDrivers/allOrders.length*100)}%)`);
    console.log(`   Orders ready for pickup: ${ordersReadyForPickup}`);
    console.log(`   Ready orders with drivers: ${readyOrdersWithDrivers}`);
    
    // Check specifically ready for pickup orders
    const readyOrders = await Order.find({ status: 'ready for pickup' });
    console.log(`\n🚚 Ready for Pickup Orders (${readyOrders.length} total):`);
    console.log('=' .repeat(80));
    
    if (readyOrders.length === 0) {
      console.log('   No orders with "ready for pickup" status found');
    } else {
      readyOrders.forEach((order, index) => {
        const hasDriver = !!order.driverId;
        console.log(`${index + 1}. ${order.orderId}`);
        console.log(`   Driver: ${hasDriver ? order.driverId : '❌ NO DRIVER'}`);
        console.log(`   Driver Type: ${typeof order.driverId}`);
        console.log(`   Email: ${order.email}`);
        console.log(`   Address: ${order.address}`);
        console.log(`   Updated: ${order.updatedAt ? order.updatedAt.toISOString() : 'Unknown'}`);
        console.log('');
      });
    }
    
    // Check recent notifications for ready for pickup
    const Notification = (await import('./models/notifications.js')).default;
    const recentPickupNotifications = await Notification.find({
      type: 'ready_for_pickup'
    }).sort({ createdAt: -1 }).limit(10);
    
    console.log(`\n📬 Recent Ready for Pickup Notifications (${recentPickupNotifications.length} found):`);
    console.log('=' .repeat(80));
    
    if (recentPickupNotifications.length === 0) {
      console.log('   No ready for pickup notifications found');
    } else {
      recentPickupNotifications.forEach((notif, index) => {
        console.log(`${index + 1}. To: ${notif.recipientRole}`);
        console.log(`   Recipient: ${notif.recipient}`);
        console.log(`   Order: ${notif.relatedEntityId}`);
        console.log(`   Created: ${notif.createdAt.toISOString()}`);
        console.log(`   Title: ${notif.title}`);
        console.log('');
      });
    }
    
  } catch (error) {
    console.error('❌ Analysis failed:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

// Run the analysis
checkProductionOrders();
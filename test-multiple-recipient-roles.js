/**
 * Test Multiple Recipient Roles in Notifications
 * This demonstrates how notifications can now target multiple user roles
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

async function testMultipleRecipientRoles() {
  console.log('🧪 Testing Multiple Recipient Roles in Notifications...');
  console.log('=' .repeat(60));
  
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.log('🚫 Cannot proceed without database connection');
    return;
  }

  try {
    const Notification = (await import('./models/notifications.js')).default;
    
    // Test 1: Single recipient role (existing functionality)
    console.log('\n📝 Test 1: Single recipient role...');
    
    const singleRoleNotification = new Notification({
      recipient: new mongoose.Types.ObjectId(),
      recipientModel: 'users',
      recipientRole: ['farmer'], // Single role in array format
      title: 'Single Role Test',
      message: 'This notification is for farmers only',
      type: 'crop_harvest_reminder',
      relatedEntity: 'Crop',
      relatedEntityId: new mongoose.Types.ObjectId(),
      creator: new mongoose.Types.ObjectId(),
      creatorModel: 'system',
      creatorRole: 'system'
    });
    
    const savedSingle = await singleRoleNotification.save();
    console.log(`✅ Single role notification created: ${savedSingle._id}`);
    console.log(`   Recipient roles: ${savedSingle.recipientRole.join(', ')}`);
    
    // Test 2: Multiple recipient roles (new functionality)
    console.log('\n📝 Test 2: Multiple recipient roles...');
    
    const multiRoleNotification = new Notification({
      recipient: new mongoose.Types.ObjectId(),
      recipientModel: 'users',
      recipientRole: ['farmer', 'buyer', 'driver'], // Multiple roles
      title: 'Multi Role Test',
      message: 'This notification is for farmers, buyers, and drivers',
      type: 'new_article',
      relatedEntity: 'ArticleContent',
      relatedEntityId: new mongoose.Types.ObjectId(),
      creator: new mongoose.Types.ObjectId(),
      creatorModel: 'officers',
      creatorRole: 'agriOfficer'
    });
    
    const savedMulti = await multiRoleNotification.save();
    console.log(`✅ Multiple role notification created: ${savedMulti._id}`);
    console.log(`   Recipient roles: ${savedMulti.recipientRole.join(', ')}`);
    
    // Test 3: Query notifications by role (should work with arrays)
    console.log('\n📝 Test 3: Querying notifications by role...');
    
    // Find notifications for farmers (should include both single and multi-role)
    const farmerNotifications = await Notification.find({
      recipientRole: 'farmer'
    });
    
    console.log(`📊 Found ${farmerNotifications.length} notifications for farmers:`);
    farmerNotifications.forEach((notif, index) => {
      console.log(`   ${index + 1}. ${notif.title}`);
      console.log(`      Roles: ${notif.recipientRole.join(', ')}`);
      console.log(`      Type: ${notif.type}`);
    });
    
    // Find notifications for buyers
    const buyerNotifications = await Notification.find({
      recipientRole: 'buyer'
    });
    
    console.log(`\n📊 Found ${buyerNotifications.length} notifications for buyers:`);
    buyerNotifications.forEach((notif, index) => {
      console.log(`   ${index + 1}. ${notif.title}`);
      console.log(`      Roles: ${notif.recipientRole.join(', ')}`);
      console.log(`      Type: ${notif.type}`);
    });
    
    // Test 4: Query notifications targeting multiple specific roles
    console.log('\n📝 Test 4: Advanced role querying...');
    
    const multiRoleQuery = await Notification.find({
      recipientRole: { $in: ['farmer', 'buyer'] }
    });
    
    console.log(`📊 Found ${multiRoleQuery.length} notifications for farmers OR buyers:`);
    multiRoleQuery.forEach((notif, index) => {
      console.log(`   ${index + 1}. ${notif.title}`);
      console.log(`      Roles: ${notif.recipientRole.join(', ')}`);
    });
    
    // Test 5: Validation test (empty array should fail)
    console.log('\n📝 Test 5: Validation test...');
    
    try {
      const invalidNotification = new Notification({
        recipient: new mongoose.Types.ObjectId(),
        recipientModel: 'users',
        recipientRole: [], // Empty array should fail validation
        title: 'Invalid Test',
        message: 'This should fail validation',
        type: 'new_article',
        creator: new mongoose.Types.ObjectId(),
        creatorModel: 'system',
        creatorRole: 'system'
      });
      
      await invalidNotification.save();
      console.log('❌ Validation failed - empty array was accepted');
    } catch (error) {
      console.log('✅ Validation working - empty array rejected');
      console.log(`   Error: ${error.message}`);
    }
    
    // Test 6: Example use cases
    console.log('\n📝 Test 6: Practical use cases...');
    
    const useCases = [
      {
        scenario: 'System maintenance announcement',
        roles: ['farmer', 'buyer', 'driver', 'agriOfficer'],
        title: 'System Maintenance Scheduled',
        message: 'The system will be down for maintenance from 2 AM to 4 AM tomorrow.',
        type: 'new_article'
      },
      {
        scenario: 'New pricing policy affects farmers and buyers',
        roles: ['farmer', 'buyer'],
        title: 'New Pricing Policy Update',
        message: 'Updated pricing policies are now in effect for crop sales.',
        type: 'control_price_change'
      },
      {
        scenario: 'Driver recruitment campaign',
        roles: ['driver'],
        title: 'Driver Recruitment Program',
        message: 'Join our driver recruitment program with attractive incentives.',
        type: 'new_article'
      }
    ];
    
    console.log('\n💡 PRACTICAL USE CASES:');
    
    for (const useCase of useCases) {
      const notification = new Notification({
        recipient: new mongoose.Types.ObjectId(),
        recipientModel: 'users',
        recipientRole: useCase.roles,
        title: useCase.title,
        message: useCase.message,
        type: useCase.type,
        creator: new mongoose.Types.ObjectId(),
        creatorModel: 'system',
        creatorRole: 'system'
      });
      
      const saved = await notification.save();
      console.log(`\n   📢 ${useCase.scenario}:`);
      console.log(`      Target roles: ${useCase.roles.join(', ')}`);
      console.log(`      Title: ${useCase.title}`);
      console.log(`      Created: ✅ ${saved._id}`);
    }
    
    // Show summary
    console.log('\n📊 SUMMARY:');
    const totalNotifications = await Notification.countDocuments();
    console.log(`   Total notifications created: ${totalNotifications}`);
    
    const roleDistribution = await Notification.aggregate([
      { $unwind: '$recipientRole' },
      { $group: { _id: '$recipientRole', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    console.log('\n   Role distribution:');
    roleDistribution.forEach(role => {
      console.log(`      ${role._id}: ${role.count} notifications`);
    });
    
    // Clean up
    console.log('\n📝 Cleaning up test notifications...');
    await Notification.deleteMany({
      title: { $in: [
        'Single Role Test',
        'Multi Role Test', 
        'System Maintenance Scheduled',
        'New Pricing Policy Update',
        'Driver Recruitment Program'
      ]}
    });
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
testMultipleRecipientRoles();
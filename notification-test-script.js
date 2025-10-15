// Quick Test Script for Notification System
// Run this in your browser console after logging in to test notifications

const BASE_URL = 'http://localhost:3000';
let authToken = ''; // Set this after login

// Helper function to make API calls
async function apiCall(method, endpoint, data = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    }
  };
  
  if (data) {
    options.body = JSON.stringify(data);
  }
  
  const response = await fetch(`${BASE_URL}${endpoint}`, options);
  return await response.json();
}

// Test Functions
async function testNotificationSystem() {
  console.log('🔔 Testing SmartAgri Notification System...\n');
  
  try {
    // 1. Test Authentication
    console.log('1️⃣ Testing Authentication...');
    const notifications = await apiCall('GET', '/api/notifications');
    console.log('✅ Authentication successful');
    console.log(`📊 Current notifications: ${notifications.data?.length || 0}`);
    
    // 2. Get Notification Stats
    console.log('\n2️⃣ Getting Notification Statistics...');
    const stats = await apiCall('GET', '/api/notifications/stats');
    console.log('📈 Notification Stats:', stats.stats);
    
    // 3. Test Crop Creation (Triggers Notifications)
    console.log('\n3️⃣ Creating Test Crop (Should trigger notifications)...');
    const cropData = {
      name: 'Test Tomatoes',
      quantity: 50,
      price: 200,
      ControlPrice: 180,
      harvestDate: '2025-11-20',
      expectedPeriod: 7,
      isTransportProvided: true,
      description: 'Test crop for notification system'
    };
    
    const cropResult = await apiCall('POST', '/api/crops', cropData);
    console.log('🌾 Crop created:', cropResult.success ? '✅ Success' : '❌ Failed');
    
    // 4. Check for New Notifications
    console.log('\n4️⃣ Checking for new notifications...');
    const newNotifications = await apiCall('GET', '/api/notifications');
    console.log(`📬 Total notifications now: ${newNotifications.data?.length || 0}`);
    
    // 5. Test Low Stock Alert
    console.log('\n5️⃣ Testing Low Stock Alert...');
    if (cropResult.cropId) {
      const stockUpdate = await apiCall('PUT', `/api/crops/${cropResult.cropId}/stock`, { quantity: 3 });
      console.log('⚠️ Stock updated:', stockUpdate.success ? '✅ Success' : '❌ Failed');
    }
    
    // 6. Final Stats Check
    console.log('\n6️⃣ Final Statistics Check...');
    const finalStats = await apiCall('GET', '/api/notifications/stats');
    console.log('📊 Final Stats:', finalStats.stats);
    
    console.log('\n🎉 Notification System Test Complete!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Login Helper
async function login(email, password) {
  console.log('🔐 Logging in...');
  const response = await fetch(`${BASE_URL}/api/users/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, password })
  });
  
  const result = await response.json();
  if (result.success) {
    authToken = result.token;
    console.log('✅ Login successful!');
    console.log('🎫 Token set for testing');
    return result.token;
  } else {
    console.error('❌ Login failed:', result.message);
    return null;
  }
}

// Quick Setup and Test
async function quickTest() {
  console.log('🚀 Quick Notification Test Starting...\n');
  
  // Try to login with test user
  const token = await login('testfarmer@example.com', 'password123');
  
  if (token) {
    await testNotificationSystem();
  } else {
    console.log('📝 Please create a test user first:');
    console.log(`
POST ${BASE_URL}/api/users
{
  "name": "Test Farmer",
  "email": "testfarmer@example.com", 
  "password": "password123",
  "nic": "123456789V",
  "phone": "0771234567",
  "address": "Test Address",
  "district": "Colombo",
  "role": "farmer"
}
    `);
  }
}

// Instructions
console.log(`
🔔 SmartAgri Notification System Test Script
=============================================

To test your notification system:

1. Make sure your backend server is running
2. Run: quickTest()
3. Or manually set token and run: testNotificationSystem()

Commands:
- quickTest()                          // Full automated test
- login('email', 'password')           // Login and set token
- testNotificationSystem()             // Run notification tests
- authToken = 'your_jwt_token_here'    // Set token manually

Ready to test! 🚀
`);

// Export functions for use
window.notificationTest = {
  quickTest,
  login,
  testNotificationSystem,
  apiCall
};
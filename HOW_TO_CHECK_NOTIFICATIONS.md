# 🔍 How to Check Your Notification System

## 🚀 Quick Start Guide

### Step 1: Import Postman Collection
1. **Open Postman** on your computer
2. Click **"Import"** button (top left)
3. **Drag and drop** or browse for these files:
   - `postman-collection-notifications.json`
   - `postman-environment-notifications.json`
4. Select **"SmartAgri Notification Environment"** from dropdown

### Step 2: Start Your Backend Server
```bash
# Navigate to your project folder
cd "d:\SLIIT\2Y 2sem\project\ITP\SmartAgri-Backend"

# Start the server
npm start
# OR
npm run dev
```

### Step 3: Set Environment Variables
1. In Postman, click the **Environment** dropdown
2. Select **"SmartAgri Notification Environment"**
3. Set `base_url` to `http://localhost:3000` (or your server URL)

## 🧪 Testing Process

### Phase 1: Authentication Setup

#### 1.1 Register a Test User
```http
POST {{base_url}}/api/users
Content-Type: application/json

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
```

#### 1.2 Login and Get Token
```http
POST {{base_url}}/api/users/login
Content-Type: application/json

{
  "email": "testfarmer@example.com",
  "password": "password123"
}
```

**Copy the JWT token** from response and set it in `jwt_token` environment variable.

#### 1.3 Verify Authentication
```http
GET {{base_url}}/api/notifications
Authorization: Bearer {{jwt_token}}
```

### Phase 2: Test Basic Notification Functions

#### 2.1 Check Current Notifications
```http
GET {{base_url}}/api/notifications
```
**Expected**: List of notifications (may be empty initially)

#### 2.2 Get Notification Statistics
```http
GET {{base_url}}/api/notifications/stats
```
**Expected**: 
```json
{
  "success": true,
  "stats": {
    "total": 0,
    "unread": 0,
    "read": 0,
    "byType": {},
    "byPriority": {}
  }
}
```

### Phase 3: Trigger Notifications

#### 3.1 Test Crop Creation (Auto-Approval)
```http
POST {{base_url}}/api/crops
Content-Type: application/json
Authorization: Bearer {{jwt_token}}

{
  "name": "Tomatoes",
  "quantity": 100,
  "price": 250,
  "ControlPrice": 200,
  "harvestDate": "2025-11-15",
  "expectedPeriod": 7,
  "isTransportProvided": true,
  "description": "Fresh organic tomatoes"
}
```

**Expected**: 
- Crop created with `state: "Approv"`
- Notifications created for farmer and buyers

#### 3.2 Verify Notifications Were Created
```http
GET {{base_url}}/api/notifications
```

**Expected**: New notifications in the list

#### 3.3 Test Low Stock Alert
```http
PUT {{base_url}}/api/crops/CROP0001/stock
Content-Type: application/json
Authorization: Bearer {{jwt_token}}

{
  "quantity": 5
}
```

**Expected**: Low stock notification created

### Phase 4: Test Order Lifecycle

#### 4.1 Create Order (as Buyer)
First, register a buyer account and use their token:

```http
POST {{base_url}}/api/orders
Content-Type: application/json
Authorization: Bearer {{buyer_jwt_token}}

{
  "crops": [
    {
      "cropId": "CROP0001",
      "quantity": 10,
      "unitPrice": 250
    }
  ],
  "totalAmount": 2500,
  "deliveryAddress": "Test Delivery Address"
}
```

#### 4.2 Update Order Status
```http
PUT {{base_url}}/api/orders/{{order_id}}
Content-Type: application/json
Authorization: Bearer {{farmer_jwt_token}}

{
  "status": "confirmed"
}
```

## 🔍 Verification Methods

### Method 1: Check via API
```http
GET {{base_url}}/api/notifications?status=unread
GET {{base_url}}/api/notifications?type=crop_status_change
GET {{base_url}}/api/notifications/stats
```

### Method 2: Check Database Directly
```javascript
// MongoDB Compass or MongoDB Shell
db.notifications.find().sort({createdAt: -1})
db.notifications.countDocuments({status: "unread"})
db.notifications.find({type: "crop_status_change"})
```

### Method 3: Check Server Logs
```bash
# Watch server console for notification creation logs
npm run dev

# Look for messages like:
# "Notification created successfully"
# "Failed to send notification"
```

## 📊 Expected Results

### Successful Notification Creation
```json
{
  "success": true,
  "data": {
    "_id": "670d...",
    "recipient": "670d...",
    "recipientModel": "users",
    "recipientRole": "farmer",
    "title": "Crop Approved",
    "message": "Your crop Tomatoes has been automatically approved",
    "type": "crop_status_change",
    "status": "unread",
    "priority": "medium",
    "createdAt": "2025-10-15T...",
    "updatedAt": "2025-10-15T..."
  }
}
```

### Notification Stats After Testing
```json
{
  "success": true,
  "stats": {
    "total": 5,
    "unread": 3,
    "read": 2,
    "byType": {
      "crop_status_change": 2,
      "low_quantity_alert": 1,
      "new_order": 1,
      "order_confirmed": 1
    },
    "byPriority": {
      "high": 1,
      "medium": 3,
      "low": 1
    }
  }
}
```

## 🚨 Troubleshooting

### Common Issues and Solutions

#### 1. **401 Unauthorized**
- **Problem**: JWT token not set or expired
- **Solution**: Login again and update `jwt_token` variable

#### 2. **404 Not Found**
- **Problem**: Wrong endpoint URL
- **Solution**: Check router paths in the documentation

#### 3. **No Notifications Created**
- **Problem**: Notification service not working
- **Solution**: Check server logs for errors

#### 4. **Empty Notification List**
- **Problem**: Testing with wrong user
- **Solution**: Ensure you're authenticated as the correct user role

### Debug Commands

#### Check Server Status
```bash
curl http://localhost:3000/api/notifications
```

#### Check Database Connection
```javascript
// In MongoDB Shell
use smartagri_db
db.notifications.find().count()
```

#### Check Notification Service
Add this test endpoint in development:
```javascript
// In notificationController.js (for testing only)
export const testNotification = async (req, res) => {
  try {
    const notification = await NotificationService.notifyProfileUpdate({
      _id: req.user._id,
      name: req.user.name,
      role: req.user.role
    });
    
    res.json({ success: true, notification });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
```

## ✅ Testing Checklist

### Basic Functions ✅
- [ ] Server starts successfully
- [ ] Can authenticate and get token
- [ ] Can fetch notifications (empty list OK)
- [ ] Can get notification stats

### Notification Creation ✅
- [ ] Crop creation triggers notifications
- [ ] Low stock triggers alerts
- [ ] Order creation triggers notifications
- [ ] Status changes trigger notifications

### Notification Management ✅
- [ ] Can mark notifications as read
- [ ] Can delete notifications
- [ ] Stats update correctly
- [ ] Filtering works

### All Scenarios ✅
- [ ] User management (5 scenarios)
- [ ] Crop management (8 scenarios)
- [ ] Order lifecycle (8 scenarios)
- [ ] Educational content (6 scenarios)
- [ ] Communication (8 scenarios)
- [ ] Price management (2 scenarios)

## 🎯 Success Criteria

✅ **Notifications Created**: Each action creates appropriate notifications  
✅ **Correct Recipients**: Notifications sent to right users  
✅ **Proper Types**: Notification types are correct  
✅ **Real-time**: Notifications appear immediately  
✅ **Persistent**: Notifications stored in database  
✅ **Manageable**: Can read, delete, filter notifications  

---

**Follow this guide step by step to thoroughly test your notification system! 🚀**
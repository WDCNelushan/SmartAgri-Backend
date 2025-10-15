# 🔔 SmartAgri Notification System - Postman Testing Guide

## 📋 Overview
This guide provides step-by-step instructions for testing all 37 notification scenarios in the SmartAgri backend using Postman.

## 🚀 Quick Setup

### 1. Import Files into Postman
1. Open Postman
2. Click **Import** button
3. Import these files:
   - `postman-collection-notifications.json` (Collection)
   - `postman-environment-notifications.json` (Environment)

### 2. Environment Setup
1. Select "SmartAgri Notification Environment" from the environment dropdown
2. Set the `base_url` to your server URL (default: `http://localhost:3000`)

## 🔐 Authentication Setup

### Step 1: Get Authentication Token
1. **Register a user** or **login** using the User Management endpoints
2. Copy the JWT token from the response
3. Set the `jwt_token` environment variable with this token

### Step 2: Auto-Authentication
The collection is configured with Bearer token authentication using `{{jwt_token}}` variable.

## 📊 Testing All 37 Notification Scenarios

### 🧪 Test Workflow

#### **Phase 1: User Registration & Authentication**
```
1. Register New Farmer → Triggers farmer registration notification to agri officers
2. Login User → May trigger suspicious login notification (if after 30+ days)
3. Update Profile → Triggers profile update notification to user
4. Approve Farmer → Triggers approval notification to farmer
```

#### **Phase 2: Crop Management**
```
5. Create Crop → Auto-approval triggers:
   - Crop status notification to farmer
   - Favorite crop availability to buyers
6. Update Stock (low quantity) → Triggers low stock alert
7. Check Near Harvest → Triggers harvest reminder notifications
8. Detect Pricing Anomalies → Triggers anomaly alerts to officers
```

#### **Phase 3: Order Lifecycle**
```
9. Create Order → Triggers new order notification to farmer
10. Update to Processing → Triggers processing notification to buyer
11. Update to Confirmed → Triggers confirmation notification to buyer
12. Update to Ready for Pickup → Triggers pickup notification
13. Assign Driver → Triggers driver assignment notification
14. Update to In Transit → Triggers transit notification to buyer
15. Update to Delivered → Triggers delivery notification to buyer
16. Update to Cancelled → Triggers cancellation notification to buyer
```

#### **Phase 4: Educational Content**
```
17. Create Article → Triggers new article notification to all users
18. Create Video → Triggers new video notification to all users
19. Create Tip → Triggers new tip notification to farmers
20. Update Content → Triggers content update notifications
21. Remove Content → Triggers content removal notifications
```

#### **Phase 5: Communication & Support**
```
22. Create Ticket → Triggers new ticket notification to admin
23. Update Ticket Status → Triggers status change notification to user
24. Add Ticket Message → Triggers new message notification
25. Submit Contact Form → Triggers contact form notification to admin
26. Reply to Query → Triggers reply notification to user
27. Create FAQ → Triggers new FAQ notification to users
28. Update FAQ → Triggers FAQ update notification to users
29. Create Review → Triggers new review notification to target user
30. Remove Review → Triggers review removal notification
```

#### **Phase 6: Price Management**
```
31. Update Control Price → Triggers price change notification to farmers
32. Update Crop Price (deviation) → Triggers price deviation notification
```

#### **Phase 7: System Functions**
```
33. Trigger System Checks → Runs automated checks for:
    - Pricing anomalies
    - Near harvest alerts
    - Low stock alerts
```

## 🔍 Notification Verification

### Check Notifications
After each action, verify notifications were created:

```http
GET {{base_url}}/api/notifications
```

### Filter Notifications by Type
```http
GET {{base_url}}/api/notifications?type=new_order
GET {{base_url}}/api/notifications?status=unread
GET {{base_url}}/api/notifications?priority=high
```

### Get Notification Statistics
```http
GET {{base_url}}/api/notifications/stats
```

## 📋 Testing Checklist

### ✅ User Management Notifications (5)
- [ ] Farmer Registration
- [ ] Profile Update
- [ ] Suspicious Login
- [ ] Farmer Approval
- [ ] Farmer Rejection

### ✅ Inventory Management Notifications (8)
- [ ] Crop Auto-Approval
- [ ] Favorite Crop Available
- [ ] Low Stock Alert
- [ ] Near Harvest Reminder
- [ ] Price Deviation
- [ ] Pricing Anomaly
- [ ] Control Price Change

### ✅ Order Lifecycle Notifications (8)
- [ ] New Order
- [ ] Order Processing
- [ ] Order Confirmed
- [ ] Ready for Pickup
- [ ] Driver Assigned
- [ ] In Transit
- [ ] Delivered
- [ ] Cancelled

### ✅ Educational Content Notifications (6)
- [ ] New Article
- [ ] New Video
- [ ] New Tip
- [ ] Content Updated
- [ ] Content Removed

### ✅ Communication Notifications (8)
- [ ] New Ticket
- [ ] Ticket Status Change
- [ ] New Ticket Message
- [ ] New Contact Form
- [ ] Query Reply
- [ ] New FAQ
- [ ] FAQ Updated
- [ ] New Review
- [ ] Review Removed

### ✅ Officer Functions (2)
- [ ] Officer Notifications
- [ ] System Checks

## 🎯 Expected Results

### Successful Notification Creation
```json
{
  "success": true,
  "data": {
    "_id": "notification_id",
    "recipient": "user_id",
    "title": "Notification Title",
    "message": "Notification message",
    "type": "notification_type",
    "status": "unread",
    "priority": "medium",
    "createdAt": "2025-10-15T...",
    "metadata": {...}
  }
}
```

### Notification Stats Response
```json
{
  "success": true,
  "stats": {
    "total": 25,
    "unread": 15,
    "read": 8,
    "dismissed": 2,
    "byType": {
      "new_order": 5,
      "crop_status_change": 3,
      "price_deviation": 2
    },
    "byPriority": {
      "high": 3,
      "medium": 18,
      "low": 4
    }
  }
}
```

## 🔧 Troubleshooting

### Common Issues

1. **Authentication Error**
   - Ensure JWT token is valid and set in environment
   - Check if token has expired

2. **Notification Not Created**
   - Verify the triggering action completed successfully
   - Check server logs for notification service errors

3. **Empty Notification List**
   - Ensure you're authenticated as the correct user
   - Check if notifications expired (auto-deletion)

### Debug Commands
```bash
# Check server logs
npm run dev

# Test notification service directly
# (Add manual test endpoints in development)
```

## 📚 Additional Resources

- **API Documentation**: Check your backend documentation
- **Database**: Monitor the `notifications` collection in MongoDB
- **Logs**: Check console output for notification creation/errors

## 🎉 Success Criteria

✅ **Complete Test**: All 37 notification scenarios working  
✅ **Real-time Updates**: Notifications appear immediately  
✅ **Proper Recipients**: Notifications sent to correct users  
✅ **Correct Types**: All notification types functioning  
✅ **Metadata**: Additional data properly stored  
✅ **Expiration**: Time-sensitive notifications auto-expire  

---

**Happy Testing! 🚀**
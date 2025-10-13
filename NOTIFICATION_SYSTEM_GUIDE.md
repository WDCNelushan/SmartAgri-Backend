# SmartAgri Notification System Documentation

## Overview

The SmartAgri notification system provides a comprehensive solution for managing notifications across all user types (farmers, buyers, drivers, officers, and admins). This system handles various notification categories including user management, inventory, orders, education, communication, and system-wide announcements.

## Architecture

### Components

1. **Model**: `models/notifications.js` - MongoDB schema for notifications
2. **Controller**: `controllers/notificationController.js` - API endpoint handlers
3. **Routes**: `routes/notificationRouter.js` - REST API routes
4. **Service**: `services/notificationService.js` - Business logic for creating notifications

## Database Schema

```javascript
{
  notification_id: String, // Auto-generated unique ID
  recipient_id: String, // User ID of the recipient
  recipient_type: String, // 'farmer', 'buyer', 'driver', 'officer', 'admin'
  sender_id: String, // ID of sender (default: 'system')
  sender_type: String, // Type of sender (default: 'system')
  title: String, // Notification title (max 200 chars)
  message: String, // Notification message (max 1000 chars)
  notification_type: String, // Specific type of notification
  category: String, // 'user_management', 'inventory', 'orders', 'education', 'communication', 'system'
  priority: String, // 'low', 'medium', 'high', 'urgent'
  is_read: Boolean, // Read status (default: false)
  read_at: Date, // When notification was read
  created_at: Date, // When notification was created
  expires_at: Date, // Optional expiration date
  metadata: Object // Additional data specific to notification type
}
```

## API Endpoints

### User Notifications

#### Get All Notifications
```
GET /api/notifications/user/:userId
Query Parameters:
- page: Page number (default: 1)
- limit: Items per page (default: 20)
- category: Filter by category
- priority: Filter by priority
- is_read: Filter by read status (true/false)
- notification_type: Filter by specific type
```

#### Get Unread Count
```
GET /api/notifications/user/:userId/unread-count
```

#### Get Notification Statistics
```
GET /api/notifications/user/:userId/stats
```

#### Get Notifications by Category
```
GET /api/notifications/user/:userId/category/:category
```

### Notification Actions

#### Mark as Read
```
PUT /api/notifications/:notificationId/read
```

#### Mark All as Read
```
PUT /api/notifications/user/:userId/mark-all-read
```

#### Delete Notification
```
DELETE /api/notifications/:notificationId
```

#### Delete Multiple Notifications
```
DELETE /api/notifications/bulk-delete
Body: { "notificationIds": ["id1", "id2", "id3"] }
```

#### Delete All Read Notifications
```
DELETE /api/notifications/user/:userId/read-notifications
```

## Using the Notification Service

### Import the Service
```javascript
import NotificationService from "../services/notificationService.js";
```

### Creating Notifications

#### User Management Notifications

```javascript
// Notify officer about new farmer registration
await NotificationService.notifyFarmerRegistration(officerId, farmerData);

// Notify farmer about account approval
await NotificationService.notifyAccountApproval(farmerId, farmerName);

// Notify farmer about account rejection
await NotificationService.notifyAccountRejection(farmerId, farmerName, reason);

// Notify user about document verification needed
await NotificationService.notifyDocumentVerification(userId, userType, documentType);

// Notify user about account status changes
await NotificationService.notifyAccountBlocked(userId, userType, reason);
await NotificationService.notifyAccountUnblocked(userId, userType);
```

#### Inventory Management Notifications

```javascript
// Crop status notifications
await NotificationService.notifyCropApproved(farmerId, cropName, cropId);
await NotificationService.notifyCropRejected(farmerId, cropName, reason);

// Crop management notifications
await NotificationService.notifyHarvestReminder(farmerId, cropName, harvestDate);
await NotificationService.notifyLowQuantity(farmerId, cropName, currentQuantity);
await NotificationService.notifyFavoriteCropAvailable(buyerId, cropName, farmerId);

// Price notifications
await NotificationService.notifyControlPriceChange(cropType, newPrice, oldPrice);
```

#### Order & Delivery Notifications

```javascript
// Order lifecycle notifications
await NotificationService.notifyOrderPlaced(farmerId, buyerName, orderId, orderValue);
await NotificationService.notifyOrderStatusUpdate(buyerId, orderId, status, farmerName);
await NotificationService.notifyDriverAssignment(driverId, orderId, pickupLocation);
```

#### Educational Content Notifications

```javascript
// Content notifications
await NotificationService.notifyNewArticle(articleTitle, articleId);
await NotificationService.notifyNewVideo(videoTitle, videoId);
await NotificationService.notifyFarmingTip(farmerId, tipTitle, tipId);
```

#### Communication Notifications

```javascript
// Support system notifications
await NotificationService.notifyNewTicket(adminId, ticketId, userName);
await NotificationService.notifyTicketUpdate(userId, userType, ticketId, status);
await NotificationService.notifyNewReview(recipientId, recipientType, reviewerName, rating);
```

#### System-wide Notifications

```javascript
// System notifications
await NotificationService.notifyMaintenance(maintenanceDate, duration);
await NotificationService.notifyNewFeature(featureName, description);
await NotificationService.notifySecurityUpdate(userId, userType);
```

### Advanced Usage

#### Bulk Notifications
```javascript
// Send to multiple users
const userIds = ['user1', 'user2', 'user3'];
const notificationData = {
  recipient_type: 'farmer',
  title: 'Weather Alert',
  message: 'Heavy rain expected in your area.',
  notification_type: 'weather_alert',
  category: 'system',
  priority: 'high'
};

await NotificationService.sendToAllUsers(userIds, notificationData);
```

#### Custom Notifications
```javascript
// Create custom notification
await NotificationService.createNotification({
  recipient_id: 'user123',
  recipient_type: 'farmer',
  title: 'Custom Notification',
  message: 'This is a custom notification message.',
  notification_type: 'custom',
  category: 'system',
  priority: 'medium',
  metadata: {
    custom_data: 'value',
    action_url: '/custom-page'
  }
});
```

## Integration Examples

### In User Controller (Registration)
```javascript
// After successful farmer registration
if (role === 'farmer') {
  try {
    const officers = await Officer.find({ district: district }).select('_id');
    for (const officer of officers) {
      await NotificationService.notifyFarmerRegistration(officer._id, {
        _id: newUser._id,
        name: newUser.name,
        district: newUser.district
      });
    }
  } catch (notificationError) {
    console.warn("Failed to create notification:", notificationError.message);
  }
}
```

### In Order Controller (Order Creation)
```javascript
// After successful order creation
try {
  const buyer = await User.findById(req.user._id).select('name');
  await NotificationService.notifyOrderPlaced(
    farmerId,
    buyer.name,
    orderId,
    orderValue.toFixed(2)
  );
} catch (notificationError) {
  console.warn("Failed to send order notification:", notificationError.message);
}
```

### In Crop Controller (Approval/Rejection)
```javascript
// After crop approval
try {
  await NotificationService.notifyCropApproved(
    crop.farmerId,
    crop.name,
    crop._id
  );
} catch (notificationError) {
  console.warn("Failed to send crop approval notification:", notificationError.message);
}
```

## Frontend Integration

### Fetching Notifications
```javascript
// Get all notifications
const response = await fetch(`/api/notifications/user/${userId}?page=1&limit=20`);
const data = await response.json();

// Get unread count
const countResponse = await fetch(`/api/notifications/user/${userId}/unread-count`);
const countData = await countResponse.json();
```

### Marking as Read
```javascript
// Mark single notification as read
await fetch(`/api/notifications/${notificationId}/read`, {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

// Mark all as read
await fetch(`/api/notifications/user/${userId}/mark-all-read`, {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### Deleting Notifications
```javascript
// Delete single notification
await fetch(`/api/notifications/${notificationId}`, {
  method: 'DELETE',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

// Delete multiple notifications
await fetch('/api/notifications/bulk-delete', {
  method: 'DELETE',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    notificationIds: ['id1', 'id2', 'id3']
  })
});
```

## Best Practices

### 1. Error Handling
Always wrap notification creation in try-catch blocks to prevent failures from affecting main functionality:

```javascript
try {
  await NotificationService.notifyOrderPlaced(farmerId, buyerName, orderId, orderValue);
} catch (notificationError) {
  console.warn("Failed to send notification:", notificationError.message);
  // Don't fail the main operation
}
```

### 2. Performance Considerations
- Use bulk operations for multiple notifications
- Consider pagination for large notification lists
- Implement cleanup jobs for old notifications

### 3. User Experience
- Set appropriate priorities for different notification types
- Use clear, actionable titles and messages
- Include relevant metadata for frontend navigation

### 4. Maintenance
- Regularly clean up old notifications using the cleanup endpoint
- Monitor notification volume and performance
- Consider implementing push notifications for high-priority items

## Notification Types Reference

### User Management
- `farmer_registration` - New farmer needs approval
- `account_approval` - Account approved
- `account_rejection` - Account rejected
- `document_verification` - Documents need verification
- `account_blocked` - Account blocked
- `account_unblocked` - Account unblocked
- `profile_updated` - Profile updated
- `suspicious_login` - Suspicious login detected

### Inventory Management
- `crop_approved` - Crop listing approved
- `crop_rejected` - Crop listing rejected
- `crop_harvest_reminder` - Harvest date approaching
- `crop_low_quantity` - Low stock alert
- `favorite_crop_available` - Favorite crop available
- `control_price_changed` - Control price updated
- `price_above_control` - Price above control price
- `price_below_control` - Price below control price
- `pricing_anomaly` - Pricing anomaly detected

### Orders & Delivery
- `order_placed` - New order placed
- `order_processing` - Order being processed
- `order_confirmed` - Order confirmed
- `order_ready_pickup` - Ready for pickup
- `driver_assigned` - Driver assigned
- `order_in_transit` - Order in transit
- `order_delivered` - Order delivered
- `delivery_completed` - Delivery completed

### Education
- `article_published` - New article published
- `video_uploaded` - New video uploaded
- `farming_tip` - New farming tip
- `content_updated` - Content updated
- `content_removed` - Content removed

### Communication
- `ticket_created` - Support ticket created
- `ticket_status_changed` - Ticket status changed
- `ticket_message` - New ticket message
- `review_received` - New review received
- `review_deleted` - Review deleted
- `contact_form_submitted` - Contact form submitted
- `query_replied` - Query replied
- `faq_added` - New FAQ added
- `faq_updated` - FAQ updated

### System
- `maintenance_notice` - Maintenance scheduled
- `new_feature` - New feature available
- `performance_issue` - Performance issue
- `policy_change` - Policy changed
- `security_update` - Security update
- `compliance_issue` - Compliance issue

## Testing

### Test Notification Creation
```javascript
// Test creating a notification
const testNotification = await NotificationService.createNotification({
  recipient_id: 'test_user_id',
  recipient_type: 'farmer',
  title: 'Test Notification',
  message: 'This is a test notification.',
  notification_type: 'test',
  category: 'system',
  priority: 'low'
});

console.log('Test notification created:', testNotification.notification_id);
```

### Test API Endpoints
Use tools like Postman or write unit tests to verify all endpoints work correctly.

---

This notification system provides a solid foundation for managing all communication within the SmartAgri platform. It's designed to be scalable, maintainable, and user-friendly.
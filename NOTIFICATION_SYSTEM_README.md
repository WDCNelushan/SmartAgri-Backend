# SmartAgri Notification System

## Overview
The SmartAgri notification system provides comprehensive notification management across all aspects of the agricultural platform. It supports real-time notifications for farmers, buyers, drivers, agricultural officers, and administrators.

## Files Structure
```
├── models/
│   └── notifications.js           # Notification data model
├── controllers/
│   └── notificationController.js  # API endpoints for notifications
├── routes/
│   └── notificationRouter.js      # Route definitions
├── services/
│   └── notificationService.js     # Business logic for creating notifications
└── examples/
    └── notificationIntegrationExamples.js  # Integration examples
```

## Key Features

### 🔔 **Notification Types**
- **User Management**: Registration, profile updates, security alerts
- **Inventory Management**: Crop status, harvest reminders, price alerts
- **Order & Delivery**: Complete order lifecycle tracking
- **Awareness Management**: Educational content notifications
- **Communication Management**: Tickets, reviews, FAQs

### 🎯 **Smart Targeting**
- Role-based notifications (farmer, buyer, driver, officer, admin)
- Individual and bulk notifications
- System-generated automated notifications

### ⚡ **Performance Features**
- Pagination for large notification lists
- Auto-expiration for time-sensitive notifications
- Efficient database indexing
- Aggregated statistics and analytics

## API Endpoints

### GET `/api/notifications`
Get paginated notifications for current user
```javascript
// Query parameters:
// page, limit, status, type, priority, sortBy, sortOrder

GET /api/notifications?page=1&limit=10&status=unread&priority=high
```

### GET `/api/notifications/:id`
Get single notification (auto-marks as read)

### PATCH `/api/notifications/:id/read`
Mark notification as read

### PATCH `/api/notifications/read-all`
Mark all notifications as read

### DELETE `/api/notifications/:id`
Delete single notification

### DELETE `/api/notifications`
Delete multiple notifications
```javascript
// Request body:
{
  "notificationIds": ["id1", "id2", "id3"]
}
```

### GET `/api/notifications/stats`
Get notification statistics
```javascript
// Response:
{
  "status": { "unread": 5, "read": 10 },
  "types": [{"_id": "new_order", "count": 3}],
  "priority": { "high": 2, "medium": 8 }
}
```

## Integration Examples

### 1. **User Registration**
```javascript
import NotificationService from '../services/notificationService.js';

// In userController.js
const newUser = await User.create(userData);
if (newUser.role === 'farmer') {
  await NotificationService.notifyFarmerRegistration(newUser);
}
```

### 2. **Order Lifecycle**
```javascript
// New order
await NotificationService.notifyNewOrder(orderData, buyerData);

// Status updates
switch (newStatus) {
  case 'processing':
    await NotificationService.notifyOrderProcessing(order, farmer);
    break;
  case 'delivered':
    await NotificationService.notifyOrderDelivered(order, driver);
    break;
}
```

### 3. **Content Management**
```javascript
// New article
await NotificationService.notifyNewArticle(article, admin);

// New farming tip
await NotificationService.notifyNewTip(tip, admin);
```

## Available Notification Services

### User Management
- `notifyFarmerRegistration(farmerData)`
- `notifyProfileUpdate(userData)`
- `notifySuspiciousActivity(userData, activityDetails)`

### Inventory Management
- `notifyCropStatusChange(cropData, officerData, status)`
- `notifyCropHarvestReminder(cropData)`
- `notifyLowQuantityAlert(cropData)`
- `notifyControlPriceChange(priceData, officerData)`

### Order & Delivery
- `notifyNewOrder(orderData, buyerData)`
- `notifyOrderProcessing(orderData, farmerData)`
- `notifyOrderConfirmed(orderData, farmerData)`
- `notifyReadyForPickup(orderData, farmerData)`
- `notifyDriverAssigned(orderData, driverData)`
- `notifyOrderInTransit(orderData, driverData)`
- `notifyOrderDelivered(orderData, driverData)`

### Content Management
- `notifyNewArticle(articleData, adminData)`
- `notifyNewVideo(videoData, adminData)`
- `notifyNewTip(tipData, adminData)`
- `notifyContentUpdated(contentData, adminData, contentType)`

### Communication
- `notifyNewTicket(ticketData, userData)`
- `notifyTicketStatusChange(ticketData, adminData, newStatus)`
- `notifyNewReview(reviewData, reviewerData, targetData)`
- `notifyNewContactForm(contactData, userData)`

## Automated Notifications

### Scheduled Jobs
The system includes cron jobs for automated notifications:

```javascript
// Daily harvest reminders (8 AM)
cron.schedule('0 8 * * *', async () => {
  // Check crops approaching harvest date
});

// Weekly pricing anomaly detection (Sunday midnight)
cron.schedule('0 0 * * 0', async () => {
  // Detect unusual pricing patterns
});
```

## Notification Model Schema

### Core Fields
- `recipient`: User receiving the notification
- `recipientModel`: 'users' or 'officers'
- `recipientRole`: 'farmer', 'buyer', 'driver', 'agriOfficer', 'admin'
- `title`: Notification title (max 200 chars)
- `message`: Notification content (max 1000 chars)
- `type`: Specific notification type (24 predefined types)

### Metadata
- `priority`: 'low', 'medium', 'high', 'urgent'
- `status`: 'unread', 'read', 'dismissed'
- `expiresAt`: Auto-deletion date for time-sensitive notifications
- `actionUrl`: Deep link for user action
- `metadata`: Additional type-specific data

### Relationships
- `creator`: User who triggered the notification
- `relatedEntity`: Referenced entity type
- `relatedEntityId`: Referenced entity ID

## Security Features

- ✅ **Ownership Validation**: Users can only access their own notifications
- ✅ **Role-Based Access**: Different permissions for different user types
- ✅ **Input Validation**: All inputs validated and sanitized
- ✅ **Model Awareness**: Proper handling of users vs officers
- ✅ **Error Handling**: Comprehensive error messages

## Database Optimization

### Indexes
```javascript
// Performance indexes
{ recipient: 1, status: 1, createdAt: -1 }
{ recipientRole: 1, status: 1 }
{ type: 1, createdAt: -1 }
{ expiresAt: 1 } // Auto-deletion
{ relatedEntity: 1, relatedEntityId: 1 }
```

### Auto-Cleanup
- Expired notifications are automatically deleted
- Optional: Clean up old read notifications periodically

## Future Enhancements

### Real-time Notifications
```javascript
// WebSocket integration example
io.to(`user_${userId}`).emit('newNotification', notificationData);
```

### User Preferences
```javascript
// Allow users to customize notification preferences
const preferences = {
  email: { orderUpdates: true, cropAlerts: false },
  push: { orderUpdates: true, priceChanges: false },
  inApp: { orderUpdates: true, contentUpdates: true }
};
```

### Email/SMS Integration
- Send critical notifications via email
- SMS alerts for urgent notifications
- Digest emails for non-urgent notifications

## Testing

### Test Notification Creation
```javascript
// Create test notification (Admin/Officer only)
POST /api/notifications
{
  "recipient": "userId",
  "recipientModel": "users",
  "recipientRole": "farmer",
  "title": "Test Notification",
  "message": "This is a test notification",
  "type": "new_article",
  "priority": "medium"
}
```

## Error Handling

The system includes comprehensive error handling:
- Invalid ObjectIds
- Missing required fields
- Permission denied scenarios
- Database connection issues
- Validation errors

All errors return structured responses:
```javascript
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error information"
}
```

## Performance Considerations

- Use pagination for large notification lists
- Implement notification preferences to reduce noise
- Regular cleanup of old notifications
- Efficient indexing for fast queries
- Bulk operations for multiple notifications

---

## Quick Start

1. **Import the service**:
   ```javascript
   import NotificationService from '../services/notificationService.js';
   ```

2. **Send a notification**:
   ```javascript
   await NotificationService.notifyNewOrder(orderData, buyerData);
   ```

3. **Get user notifications**:
   ```javascript
   GET /api/notifications?status=unread&limit=10
   ```

The notification system is now fully integrated and ready to enhance user engagement across your SmartAgri platform! 🚀
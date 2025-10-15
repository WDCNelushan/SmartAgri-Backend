/**
 * NOTIFICATION INTEGRATION EXAMPLES
 * 
 * This file shows how to integrate the notification service 
 * into your existing controllers for automatic notifications
 */

import NotificationService from '../services/notificationService.js';

/**
 * EXAMPLE 1: USER CONTROLLER INTEGRATION
 * When a farmer registers, notify agri officers
 */

// In your userController.js - registerUser function
export const registerUser = async (req, res) => {
  try {
    // ... existing user registration logic ...
    const newUser = await User.create(userData);

    // Send notification if user is a farmer
    if (newUser.role === 'farmer') {
      await NotificationService.notifyFarmerRegistration(newUser);
    }

    res.status(201).json({
      success: true,
      data: newUser
    });
  } catch (error) {
    // ... error handling ...
  }
};

// In your userController.js - updateProfile function
export const updateProfile = async (req, res) => {
  try {
    // ... existing update logic ...
    const updatedUser = await User.findByIdAndUpdate(req.user._id, updateData, { new: true });

    // Send profile update notification
    await NotificationService.notifyProfileUpdate(updatedUser);

    res.status(200).json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    // ... error handling ...
  }
};

/**
 * EXAMPLE 2: CROP CONTROLLER INTEGRATION
 * When crop status changes, notify farmers
 */

// In your cropController.js - approveCrop function
export const approveCrop = async (req, res) => {
  try {
    const crop = await Crop.findById(req.params.id);
    crop.status = 'approved';
    await crop.save();

    // Send notification to farmer
    await NotificationService.notifyCropStatusChange(crop, req.user, 'approved');

    // Check if any buyers have this crop in favorites
    const buyersWithFavorite = await User.find({
      role: 'buyer',
      favoriteCrops: crop.cropType
    });
    
    if (buyersWithFavorite.length > 0) {
      const buyerIds = buyersWithFavorite.map(buyer => buyer._id);
      await NotificationService.notifyFavoriteCropAvailable(crop, buyerIds);
    }

    res.status(200).json({
      success: true,
      data: crop
    });
  } catch (error) {
    // ... error handling ...
  }
};

// In your cropController.js - checkLowQuantity (scheduled job)
export const checkLowQuantity = async () => {
  try {
    const lowStockCrops = await Crop.find({
      quantity: { $lt: 10 }, // Less than 10 units
      status: 'approved'
    });

    for (const crop of lowStockCrops) {
      await NotificationService.notifyLowQuantityAlert(crop);
    }
  } catch (error) {
    console.error('Error checking low quantity:', error);
  }
};

/**
 * EXAMPLE 3: ORDER CONTROLLER INTEGRATION
 * Track order lifecycle with notifications
 */

// In your orderController.js - createOrder function
export const createOrder = async (req, res) => {
  try {
    // ... existing order creation logic ...
    const newOrder = await Order.create(orderData);

    // Send notification to farmer
    await NotificationService.notifyNewOrder(newOrder, req.user);

    res.status(201).json({
      success: true,
      data: newOrder
    });
  } catch (error) {
    // ... error handling ...
  }
};

// In your orderController.js - updateOrderStatus function
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findById(req.params.id)
      .populate('buyerId', 'name email role')
      .populate('farmerId', 'name email role');

    order.status = status;
    await order.save();

    // Send appropriate notifications based on status
    switch (status) {
      case 'processing':
        await NotificationService.notifyOrderProcessing(order, req.user);
        break;
      case 'confirmed':
        await NotificationService.notifyOrderConfirmed(order, req.user);
        break;
      case 'ready_for_pickup':
        await NotificationService.notifyReadyForPickup(order, req.user);
        break;
      case 'in_transit':
        await NotificationService.notifyOrderInTransit(order, req.user);
        break;
      case 'delivered':
        await NotificationService.notifyOrderDelivered(order, req.user);
        break;
      case 'completed':
        await NotificationService.notifyOrderCompleted(order, req.user);
        break;
    }

    res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    // ... error handling ...
  }
};

/**
 * EXAMPLE 4: CONTENT MANAGEMENT INTEGRATION
 * When admin creates/updates content
 */

// In your articleController.js - createArticle function
export const createArticle = async (req, res) => {
  try {
    // ... existing article creation logic ...
    const newArticle = await ArticleContent.create(articleData);

    // Notify all users about new article
    await NotificationService.notifyNewArticle(newArticle, req.user);

    res.status(201).json({
      success: true,
      data: newArticle
    });
  } catch (error) {
    // ... error handling ...
  }
};

// In your tipController.js - createTip function
export const createTip = async (req, res) => {
  try {
    // ... existing tip creation logic ...
    const newTip = await Tip.create(tipData);

    // Notify farmers about new tip
    await NotificationService.notifyNewTip(newTip, req.user);

    res.status(201).json({
      success: true,
      data: newTip
    });
  } catch (error) {
    // ... error handling ...
  }
};

/**
 * EXAMPLE 5: CONTROL PRICE INTEGRATION
 * When officers update control prices
 */

// In your ControlPriceController.js - updateControlPrice function
export const updateControlPrice = async (req, res) => {
  try {
    // ... existing control price update logic ...
    const updatedPrice = await ControlPrice.findByIdAndUpdate(
      req.params.id, 
      { ...req.body, previousPrice: existingPrice.controlPrice }, 
      { new: true }
    );

    // Notify all farmers about price change
    await NotificationService.notifyControlPriceChange(updatedPrice, req.user);

    // Check for price deviations in existing crops
    const affectedCrops = await Crop.find({
      cropType: updatedPrice.cropType,
      status: 'approved'
    });

    for (const crop of affectedCrops) {
      const deviation = calculatePriceDeviation(crop.price, updatedPrice.controlPrice);
      if (Math.abs(deviation.percentage) > 20) { // 20% deviation threshold
        await NotificationService.notifyPriceDeviation(crop, deviation);
      }
    }

    res.status(200).json({
      success: true,
      data: updatedPrice
    });
  } catch (error) {
    // ... error handling ...
  }
};

/**
 * EXAMPLE 6: TICKET SYSTEM INTEGRATION
 * Support ticket notifications
 */

// In your ticketController.js - createTicket function
export const createTicket = async (req, res) => {
  try {
    // ... existing ticket creation logic ...
    const newTicket = await Ticket.create(ticketData);

    // Notify admins about new ticket
    await NotificationService.notifyNewTicket(newTicket, req.user);

    res.status(201).json({
      success: true,
      data: newTicket
    });
  } catch (error) {
    // ... error handling ...
  }
};

// In your ticketController.js - updateTicketStatus function
export const updateTicketStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const ticket = await Ticket.findById(req.params.id).populate('userId');
    
    const previousStatus = ticket.status;
    ticket.status = status;
    await ticket.save();

    // Notify ticket creator about status change
    await NotificationService.notifyTicketStatusChange(
      { ...ticket.toObject(), previousStatus }, 
      req.user, 
      status
    );

    res.status(200).json({
      success: true,
      data: ticket
    });
  } catch (error) {
    // ... error handling ...
  }
};

/**
 * EXAMPLE 7: REVIEW SYSTEM INTEGRATION
 * Review notifications
 */

// In your reviewController.js - createReview function
export const createReview = async (req, res) => {
  try {
    // ... existing review creation logic ...
    const newReview = await Review.create(reviewData);
    
    // Find the target user (farmer/driver being reviewed)
    const targetUser = await User.findById(newReview.targetUserId);

    // Notify target user about new review
    await NotificationService.notifyNewReview(newReview, req.user, targetUser);

    res.status(201).json({
      success: true,
      data: newReview
    });
  } catch (error) {
    // ... error handling ...
  }
};

/**
 * EXAMPLE 8: SCHEDULED NOTIFICATIONS
 * Set up cron jobs for automated notifications
 */

import cron from 'node-cron';

// Daily check for harvest reminders (runs at 8 AM every day)
cron.schedule('0 8 * * *', async () => {
  try {
    const upcomingHarvests = await Crop.find({
      harvestDate: {
        $gte: new Date(),
        $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Next 7 days
      },
      status: 'approved',
      harvestReminderSent: { $ne: true }
    });

    for (const crop of upcomingHarvests) {
      await NotificationService.notifyCropHarvestReminder(crop);
      // Mark reminder as sent to avoid duplicates
      crop.harvestReminderSent = true;
      await crop.save();
    }

    console.log(`Sent ${upcomingHarvests.length} harvest reminders`);
  } catch (error) {
    console.error('Error sending harvest reminders:', error);
  }
});

// Weekly pricing anomaly detection (runs every Sunday at midnight)
cron.schedule('0 0 * * 0', async () => {
  try {
    // Implement pricing anomaly detection logic
    const pricingAnomalies = await detectPricingAnomalies();
    
    for (const anomaly of pricingAnomalies) {
      await NotificationService.notifyPricingAnomaly(anomaly);
    }

    console.log(`Detected and reported ${pricingAnomalies.length} pricing anomalies`);
  } catch (error) {
    console.error('Error detecting pricing anomalies:', error);
  }
});

// Helper function for price deviation calculation
function calculatePriceDeviation(cropPrice, controlPrice) {
  const deviation = cropPrice - controlPrice;
  const percentage = (deviation / controlPrice) * 100;
  
  return {
    type: deviation > 0 ? 'above' : 'below',
    percentage: Math.abs(percentage),
    controlPrice
  };
}

// Helper function for pricing anomaly detection
async function detectPricingAnomalies() {
  // Implementation for detecting unusual pricing patterns
  // This is a placeholder - implement based on your business logic
  return [];
}

/**
 * EXAMPLE 9: WEBSOCKET INTEGRATION (Optional)
 * Real-time notification broadcasting
 */

import { io } from '../app.js'; // Assuming you have socket.io set up

// Enhanced notification helper that also broadcasts via websocket
const createNotificationWithBroadcast = async (notificationData) => {
  try {
    const result = await createNotificationHelper(notificationData);
    
    if (result.success) {
      // Broadcast to user's room (if they're online)
      io.to(`user_${notificationData.recipient}`).emit('newNotification', {
        notification: result.notification,
        timestamp: new Date()
      });
      
      // Also broadcast unread count update
      const unreadCount = await Notification.countDocuments({
        recipient: notificationData.recipient,
        status: 'unread'
      });
      
      io.to(`user_${notificationData.recipient}`).emit('unreadCountUpdate', {
        count: unreadCount
      });
    }
    
    return result;
  } catch (error) {
    console.error('Error creating notification with broadcast:', error);
    return { success: false, error: error.message };
  }
};

/**
 * EXAMPLE 10: NOTIFICATION PREFERENCES (Future Enhancement)
 * Allow users to set notification preferences
 */

// Example user preference schema (add to user model)
const notificationPreferences = {
  email: {
    orderUpdates: true,
    cropAlerts: true,
    priceChanges: true,
    contentUpdates: false
  },
  push: {
    orderUpdates: true,
    cropAlerts: true,
    priceChanges: false,
    contentUpdates: false
  },
  inApp: {
    orderUpdates: true,
    cropAlerts: true,
    priceChanges: true,
    contentUpdates: true
  }
};

// Enhanced notification function that respects preferences
const createNotificationWithPreferences = async (notificationData, userId) => {
  try {
    const user = await User.findById(userId);
    const preferences = user.notificationPreferences || {};
    
    // Check if user wants this type of notification
    const notificationCategory = mapNotificationTypeToCategory(notificationData.type);
    
    if (preferences.inApp?.[notificationCategory] !== false) {
      return await createNotificationHelper(notificationData);
    }
    
    return { success: true, message: 'Notification skipped due to user preferences' };
  } catch (error) {
    console.error('Error creating notification with preferences:', error);
    return { success: false, error: error.message };
  }
};

function mapNotificationTypeToCategory(type) {
  const categoryMap = {
    'new_order': 'orderUpdates',
    'order_processing': 'orderUpdates',
    'order_confirmed': 'orderUpdates',
    'crop_status_change': 'cropAlerts',
    'low_quantity_alert': 'cropAlerts',
    'control_price_change': 'priceChanges',
    'price_deviation': 'priceChanges',
    'new_article': 'contentUpdates',
    'new_video': 'contentUpdates',
    // ... add more mappings
  };
  
  return categoryMap[type] || 'general';
}

export {
  createNotificationWithBroadcast,
  createNotificationWithPreferences,
  calculatePriceDeviation,
  detectPricingAnomalies
};
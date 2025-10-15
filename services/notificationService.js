import Notification from '../models/notifications.js';
import User from '../models/users.js';
import Officer from '../models/officers.js';
import mongoose from 'mongoose';

/**
 * Notification Service - Handles all notification creation scenarios
 * This service is called from other controllers when specific events occur
 */

// Helper function to determine recipient model based on role
const getRecipientModel = (role) => {
  return ['admin', 'agriOfficer'].includes(role) ? 'officers' : 'users';
};

// Helper function to ensure recipientRole is in array format
const formatRecipientRoles = (roles) => {
  if (Array.isArray(roles)) {
    return roles;
  }
  return [roles];
};

// Helper function to create notification
const createNotificationHelper = async (notificationData) => {
  try {
    const notification = await Notification.create(notificationData);
    return { success: true, notification };
  } catch (error) {
    console.error('Notification creation error:', error);
    return { success: false, error: error.message };
  }
};

// Helper function to get users by role
const getUsersByRole = async (role) => {
  try {
    if (['admin', 'agriOfficer'].includes(role)) {
      return await Officer.find({ role, isBlocked: false });
    } else {
      return await User.find({ role, isBlocked: false });
    }
  } catch (error) {
    console.error('Error fetching users by role:', error);
    return [];
  }
};

// Helper function to get all users
const getAllUsers = async () => {
  try {
    const users = await User.find({ isBlocked: false });
    const officers = await Officer.find({ isBlocked: false });
    return [...users, ...officers];
  } catch (error) {
    console.error('Error fetching all users:', error);
    return [];
  }
};

/**
 * 1. USER MANAGEMENT NOTIFICATIONS
 */

// New farmer registration notification to agri officers
export const notifyFarmerRegistration = async (farmerData) => {
  try {
    const agriOfficers = await getUsersByRole('agriOfficer');
    
    const notifications = agriOfficers.map(officer => ({
      recipient: officer._id,
      recipientModel: 'officers',
      recipientRole: ['agriOfficer'], // Updated to array format
      title: 'New Farmer Registration',
      message: `A new farmer ${farmerData.name} has registered and is awaiting approval.`,
      type: 'farmer_registration',
      relatedEntity: 'User',
      relatedEntityId: farmerData._id,
      creator: farmerData._id,
      creatorModel: 'users',
      creatorRole: 'farmer',
      priority: 'medium',
      isActionRequired: true,
      actionUrl: `/admin/farmers/${farmerData._id}`,
      metadata: new Map([
        ['farmerName', farmerData.name],
        ['farmerEmail', farmerData.email],
        ['registrationDate', new Date()]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating farmer registration notifications:', error);
    return { success: false, error: error.message };
  }
};

// Profile update notification to user
export const notifyProfileUpdate = async (userData) => {
  try {
    const notificationData = {
      recipient: userData._id,
      recipientModel: getRecipientModel(userData.role),
      recipientRole: [userData.role], // Updated to array format
      title: 'Profile Updated Successfully',
      message: 'Your profile information has been updated successfully.',
      type: 'profile_update',
      relatedEntity: 'User',
      relatedEntityId: userData._id,
      creator: userData._id,
      creatorModel: getRecipientModel(userData.role),
      creatorRole: userData.role,
      priority: 'low'
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating profile update notification:', error);
    return { success: false, error: error.message };
  }
};

// Suspicious activity notification to admins
export const notifySuspiciousActivity = async (userdata, activityDetails) => {
  try {
    const admins = await getUsersByRole('admin');
    
    const notifications = admins.map(admin => ({
      recipient: admin._id,
      recipientModel: 'officers',
      recipientRole: ['admin'],
      title: 'Suspicious Activity Detected',
      message: `Suspicious login activity detected for user ${userdata.name || userdata.email}.`,
      type: 'suspicious_activity',
      relatedEntity: 'User',
      relatedEntityId: userdata._id,
      creator: new mongoose.Types.ObjectId(), // System generated
      creatorModel: 'system',
      creatorRole: 'system',
      priority: 'high',
      isActionRequired: true,
      actionUrl: `/admin/users/${userdata._id}`,
      metadata: new Map([
        ['activityType', activityDetails.type],
        ['ipAddress', activityDetails.ip],
        ['timestamp', new Date()]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating suspicious activity notifications:', error);
    return { success: false, error: error.message };
  }
};

/**
 * 2. INVENTORY MANAGEMENT NOTIFICATIONS
 */

// Crop status change notification to farmer
export const notifyCropStatusChange = async (cropData, officerData, status) => {
  try {
    const statusMessages = {
      approved: 'Your crop listing has been approved and is now available for buyers.',
      rejected: 'Your crop listing has been rejected. Please check the details and resubmit.',
      pending: 'Your crop listing is under review.',
      suspended: 'Your crop listing has been temporarily suspended.'
    };

    const notificationData = {
      recipient: cropData.farmerId,
      recipientModel: 'users',
      recipientRole: ['farmer'],
      title: `Crop Status: ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: statusMessages[status] || `Your crop status has been updated to ${status}.`,
      type: 'crop_status_change',
      relatedEntity: 'Crop',
      relatedEntityId: cropData._id,
      creator: officerData._id,
      creatorModel: 'officers',
      creatorRole: officerData.role,
      priority: status === 'rejected' ? 'high' : 'medium',
      isActionRequired: status === 'rejected',
      actionUrl: `/farmer/crops/${cropData._id}`,
      metadata: new Map([
        ['cropName', cropData.cropType],
        ['previousStatus', cropData.previousStatus],
        ['newStatus', status]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating crop status change notification:', error);
    return { success: false, error: error.message };
  }
};

// Crop harvest reminder notification
export const notifyCropHarvestReminder = async (cropData) => {
  try {
    const notificationData = {
      recipient: cropData.farmerId,
      recipientModel: 'users',
      recipientRole: ['farmer'],
      title: 'Harvest Reminder',
      message: `Your ${cropData.cropType} crop is approaching harvest date. Expected harvest: ${new Date(cropData.harvestDate).toLocaleDateString()}.`,
      type: 'crop_harvest_reminder',
      relatedEntity: 'Crop',
      relatedEntityId: cropData._id,
      creator: new mongoose.Types.ObjectId(), // System generated
      creatorModel: 'system',
      creatorRole: 'system',
      priority: 'medium',
      isActionRequired: true,
      actionUrl: `/farmer/crops/${cropData._id}`,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      metadata: new Map([
        ['cropName', cropData.cropType],
        ['harvestDate', cropData.harvestDate],
        ['daysUntilHarvest', Math.ceil((new Date(cropData.harvestDate) - new Date()) / (1000 * 60 * 60 * 24))]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating harvest reminder notification:', error);
    return { success: false, error: error.message };
  }
};

// Low quantity alert notification
export const notifyLowQuantityAlert = async (cropData) => {
  try {
    const notificationData = {
      recipient: cropData.farmerId,
      recipientModel: 'users',
      recipientRole: ['farmer'],
      title: 'Low Stock Alert',
      message: `Your ${cropData.cropType} stock is running low. Current stock: ${cropData.quantity}${cropData.unit}.`,
      type: 'low_quantity_alert',
      relatedEntity: 'Crop',
      relatedEntityId: cropData._id,
      creator: new mongoose.Types.ObjectId(), // System generated
      creatorModel: 'system',
      creatorRole: 'system',
      priority: 'high',
      isActionRequired: true,
      actionUrl: `/farmer/crops/${cropData._id}`,
      expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days
      metadata: new Map([
        ['cropName', cropData.cropType],
        ['currentQuantity', cropData.quantity],
        ['unit', cropData.unit],
        ['minimumThreshold', cropData.minimumThreshold || 10]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating low quantity alert notification:', error);
    return { success: false, error: error.message };
  }
};

// Favorite crop available notification to buyers
export const notifyFavoriteCropAvailable = async (cropData, buyerIds) => {
  try {
    const notifications = buyerIds.map(buyerId => ({
      recipient: buyerId,
      recipientModel: 'users',
      recipientRole: ['buyer'],
      title: 'Favorite Crop Available',
      message: `Your favorite crop ${cropData.cropType} is now available from ${cropData.farmerName}.`,
      type: 'favorite_crop_available',
      relatedEntity: 'Crop',
      relatedEntityId: cropData._id,
      creator: cropData.farmerId,
      creatorModel: 'users',
      creatorRole: 'farmer',
      priority: 'medium',
      actionUrl: `/buyer/crops/${cropData._id}`,
      expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days
      metadata: new Map([
        ['cropName', cropData.cropType],
        ['farmerName', cropData.farmerName],
        ['price', cropData.price],
        ['quantity', cropData.quantity]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating favorite crop available notifications:', error);
    return { success: false, error: error.message };
  }
};

// Control price change notification to farmers
export const notifyControlPriceChange = async (controlPriceData, officerData) => {
  try {
    const farmers = await getUsersByRole('farmer');
    
    const notifications = farmers.map(farmer => ({
      recipient: farmer._id,
      recipientModel: 'users',
      recipientRole: ['farmer'],
      title: 'Control Price Updated',
      message: `Control price for ${controlPriceData.cropType} has been updated to LKR ${controlPriceData.controlPrice}/${controlPriceData.unit}.`,
      type: 'control_price_change',
      relatedEntity: 'ControlPrice',
      relatedEntityId: controlPriceData._id,
      creator: officerData._id,
      creatorModel: 'officers',
      creatorRole: officerData.role,
      priority: 'medium',
      actionUrl: `/farmer/pricing/${controlPriceData.cropType}`,
      metadata: new Map([
        ['cropType', controlPriceData.cropType],
        ['newPrice', controlPriceData.controlPrice],
        ['previousPrice', controlPriceData.previousPrice],
        ['unit', controlPriceData.unit]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating control price change notifications:', error);
    return { success: false, error: error.message };
  }
};

// Price deviation notification to farmer
export const notifyPriceDeviation = async (cropData, deviationDetails) => {
  try {
    const notificationData = {
      recipient: cropData.farmerId,
      recipientModel: 'users',
      recipientRole: ['farmer'],
      title: 'Price Deviation Alert',
      message: `Your ${cropData.cropType} price (LKR ${cropData.price}) is ${deviationDetails.type} the control price by ${deviationDetails.percentage}%.`,
      type: 'price_deviation',
      relatedEntity: 'Crop',
      relatedEntityId: cropData._id,
      creator: cropData.farmerId,
      creatorModel: 'users',
      creatorRole: 'farmer',
      priority: 'medium',
      actionUrl: `/farmer/crops/${cropData._id}`,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day
      metadata: new Map([
        ['cropName', cropData.cropType],
        ['yourPrice', cropData.price],
        ['controlPrice', deviationDetails.controlPrice],
        ['deviationType', deviationDetails.type],
        ['deviationPercentage', deviationDetails.percentage]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating price deviation notification:', error);
    return { success: false, error: error.message };
  }
};

// Pricing anomaly notification to agri officers
export const notifyPricingAnomaly = async (anomalyData) => {
  try {
    const agriOfficers = await getUsersByRole('agriOfficer');
    
    const notifications = agriOfficers.map(officer => ({
      recipient: officer._id,
      recipientModel: 'officers',
      recipientRole: ['agriOfficer'],
      title: 'Pricing Anomaly Detected',
      message: `Unusual pricing pattern detected for ${anomalyData.cropType}. Average deviation: ${anomalyData.averageDeviation}%.`,
      type: 'pricing_anomaly',
      relatedEntity: 'ControlPrice',
      relatedEntityId: anomalyData.controlPriceId,
      creator: new mongoose.Types.ObjectId(), // System generated
      creatorModel: 'system',
      creatorRole: 'system',
      priority: 'high',
      isActionRequired: true,
      actionUrl: `/admin/pricing-analysis/${anomalyData.cropType}`,
      metadata: new Map([
        ['cropType', anomalyData.cropType],
        ['averageDeviation', anomalyData.averageDeviation],
        ['affectedFarmers', anomalyData.affectedFarmers],
        ['detectionDate', new Date()]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating pricing anomaly notifications:', error);
    return { success: false, error: error.message };
  }
};

/**
 * 3. ORDER & DELIVERY NOTIFICATIONS
 */

// New order notification to farmer
export const notifyNewOrder = async (orderData, buyerData) => {
  try {
    const notificationData = {
      recipient: orderData.farmerId,
      recipientModel: 'users',
      recipientRole: ['farmer'],
      title: 'New Order Received',
      message: `You have received a new order from ${buyerData.name} for ${orderData.quantity}${orderData.unit} of ${orderData.cropType}.`,
      type: 'new_order',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: buyerData._id,
      creatorModel: 'users',
      creatorRole: 'buyer',
      priority: 'high',
      isActionRequired: true,
      actionUrl: `/farmer/orders/${orderData._id}`,
      metadata: new Map([
        ['buyerName', buyerData.name],
        ['cropType', orderData.cropType],
        ['quantity', orderData.quantity],
        ['totalAmount', orderData.totalAmount],
        ['orderDate', orderData.createdAt]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating new order notification:', error);
    return { success: false, error: error.message };
  }
};

// Order processing notification to buyer
export const notifyOrderProcessing = async (orderData, farmerData) => {
  try {
    const notificationData = {
      recipient: orderData.buyerId,
      recipientModel: 'users',
      recipientRole: ['buyer'],
      title: 'Order Being Processed',
      message: `Your order #${orderData.orderId} is now being processed by ${farmerData.name}.`,
      type: 'order_processing',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: farmerData._id,
      creatorModel: 'users',
      creatorRole: 'farmer',
      priority: 'medium',
      actionUrl: `/buyer/orders/${orderData._id}`,
      expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['farmerName', farmerData.name],
        ['cropType', orderData.cropType],
        ['estimatedCompletion', orderData.estimatedCompletion]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating order processing notification:', error);
    return { success: false, error: error.message };
  }
};

// Order confirmed notification to buyer
export const notifyOrderConfirmed = async (orderData, farmerData) => {
  try {
    const notificationData = {
      recipient: orderData.buyerId,
      recipientModel: 'users',
      recipientRole: ['buyer'],
      title: 'Order Confirmed',
      message: `Your order #${orderData.orderId} has been confirmed by ${farmerData.name}.`,
      type: 'order_confirmed',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: farmerData._id,
      creatorModel: 'users',
      creatorRole: 'farmer',
      priority: 'medium',
      actionUrl: `/buyer/orders/${orderData._id}`,
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['farmerName', farmerData.name],
        ['confirmationDate', new Date()]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating order confirmed notification:', error);
    return { success: false, error: error.message };
  }
};

// Ready for pickup notification to buyer
export const notifyReadyForPickup = async (orderData, farmerData) => {
  try {
    const notifications = [];
    
    // Debug logging
    console.log('🔍 notifyReadyForPickup called with:');
    console.log('   orderData.driverId:', orderData.driverId);
    console.log('   orderData.driverId type:', typeof orderData.driverId);
    console.log('   orderData.orderId:', orderData.orderId);
    console.log('   Has driverId?', !!orderData.driverId);
    
    // Notification for buyer
    const buyerNotificationData = {
      recipient: orderData.buyerId,
      recipientModel: 'users',
      recipientRole: ['buyer'],
      title: 'Order Ready for Pickup',
      message: `Your order #${orderData.orderId} is ready for pickup at ${farmerData.farmLocation || orderData.pickupLocation || orderData.address}.`,
      type: 'ready_for_pickup',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: farmerData._id,
      creatorModel: 'users',
      creatorRole: 'farmer',
      priority: 'high',
      isActionRequired: true,
      actionUrl: `/buyer/orders/${orderData._id}`,
      expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000), // 6 hours
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['farmerName', farmerData.name],
        ['pickupLocation', farmerData.farmLocation || orderData.pickupLocation || orderData.address],
        ['readyTime', new Date()]
      ])
    };

    // Add buyer notification
    notifications.push(buyerNotificationData);

    // If there's an assigned driver, notify them too
    if (orderData.driverId) {
      const driverNotificationData = {
        recipient: orderData.driverId,
        recipientModel: 'users',
        recipientRole: ['driver'],
        title: 'Order Ready for Pickup',
        message: `Order #${orderData.orderId} is ready for pickup. Pickup location: ${farmerData.farmLocation || orderData.pickupLocation || orderData.address}.`,
        type: 'ready_for_pickup',
        relatedEntity: 'Order',
        relatedEntityId: orderData._id,
        creator: farmerData._id,
        creatorModel: 'users',
        creatorRole: 'farmer',
        priority: 'high',
        isActionRequired: true,
        actionUrl: `/driver/orders/${orderData._id}`,
        expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000), // 6 hours
        metadata: new Map([
          ['orderId', orderData.orderId],
          ['farmerName', farmerData.name],
          ['pickupLocation', farmerData.farmLocation || orderData.pickupLocation || orderData.address],
          ['readyTime', new Date()]
        ])
      };

      // Add driver notification
      notifications.push(driverNotificationData);
    }

    // Send all notifications
    const results = await Promise.all(notifications.map(createNotificationHelper));
    const successfulNotifications = results.filter(result => result.success);

    return { 
      success: true, 
      notifications: successfulNotifications,
      notificationCount: successfulNotifications.length,
      totalRecipients: notifications.length,
      buyerNotified: true,
      driverNotified: !!orderData.driverId
    };

  } catch (error) {
    console.error('Error creating ready for pickup notification:', error);
    return { success: false, error: error.message };
  }
};

// Ready for driver notification - notify available drivers about pickup readiness
export const notifyReadyForDriver = async (orderData, farmerData) => {
  try {
    const notificationData = {
      recipient: null, // Will be set for each driver in the loop
      recipientModel: 'users',
      recipientRole: ['driver'],
      title: 'Pickup Ready',
      message: `Order #${orderData.orderId} is ready for pickup. Farmer: ${farmerData.name}. Location: ${orderData.pickupLocation || orderData.address}.`,
      type: 'ready_for_driver',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: farmerData._id,
      creatorModel: 'users',
      creatorRole: 'farmer',
      priority: 'high',
      isActionRequired: true,
      actionUrl: `/driver/orders/${orderData._id}`,
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['farmerName', farmerData.name],
        ['pickupLocation', orderData.pickupLocation || orderData.address],
        ['deliveryLocation', orderData.deliveryLocation || orderData.address],
        ['readyTime', new Date()]
      ])
    };

    // Get all available drivers
    const User = (await import('../models/users.js')).default;
    const availableDrivers = await User.find({ 
      role: 'driver', 
      isBlocked: false,
      'driverDetails.isAvailable': true 
    });

    // Send notification to each available driver
    const notifications = availableDrivers.map(driver => ({
      ...notificationData,
      recipient: driver._id
    }));

    if (notifications.length === 0) {
      return { 
        success: true, 
        message: 'No available drivers found',
        notificationCount: 0 
      };
    }

    const results = await Promise.all(notifications.map(createNotificationHelper));
    const successfulNotifications = results.filter(result => result.success);

    return { 
      success: true, 
      notifications: successfulNotifications,
      notificationCount: successfulNotifications.length,
      totalDrivers: availableDrivers.length
    };
  } catch (error) {
    console.error('Error creating ready for driver notification:', error);
    return { success: false, error: error.message };
  }
};

// Driver assigned notification
export const notifyDriverAssigned = async (orderData, driverData) => {
  try {
    const notificationData = {
      recipient: driverData._id,
      recipientModel: 'users',
      recipientRole: ['driver'],
      title: 'New Delivery Assignment',
      message: `You have been assigned to deliver order #${orderData.orderId}.`,
      type: 'driver_assigned',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: new mongoose.Types.ObjectId(), // System generated
      creatorModel: 'system',
      creatorRole: 'system',
      priority: 'high',
      isActionRequired: true,
      actionUrl: `/driver/orders/${orderData._id}`,
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['pickupLocation', orderData.pickupLocation],
        ['deliveryLocation', orderData.deliveryLocation],
        ['assignmentTime', new Date()]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating driver assigned notification:', error);
    return { success: false, error: error.message };
  }
};

// New order with driver assignment notification to driver
export const notifyDriverNewOrderAssignment = async (orderData, driverData) => {
  try {
    const notificationData = {
      recipient: driverData._id,
      recipientModel: 'users',
      recipientRole: ['driver'],
      title: 'New Order Assignment',
      message: `You have been assigned to a new order #${orderData.orderId}. Items: ${orderData.cropTypes || 'Mixed items'}. Pickup from: ${orderData.pickupLocation}.`,
      type: 'driver_assigned',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: new mongoose.Types.ObjectId(), // System generated
      creatorModel: 'system',
      creatorRole: 'system',
      priority: 'high',
      isActionRequired: true,
      actionUrl: `/driver/orders/${orderData._id}`,
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['pickupLocation', orderData.pickupLocation],
        ['deliveryLocation', orderData.deliveryLocation],
        ['totalQuantity', orderData.totalQuantity],
        ['cropTypes', orderData.cropTypes],
        ['customerPhone', orderData.customerPhone],
        ['customerEmail', orderData.customerEmail],
        ['assignmentTime', new Date()],
        ['orderType', 'new_order'] // Distinguish from reassignment
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating driver new order assignment notification:', error);
    return { success: false, error: error.message };
  }
};

// Order in transit notification to buyer
export const notifyOrderInTransit = async (orderData, driverData) => {
  try {
    const notificationData = {
      recipient: orderData.buyerId,
      recipientModel: 'users',
      recipientRole: ['buyer'],
      title: 'Order In Transit',
      message: `Your order #${orderData.orderId} is now in transit. Driver: ${driverData.name}.`,
      type: 'order_in_transit',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: driverData._id,
      creatorModel: 'users',
      creatorRole: 'driver',
      priority: 'medium',
      actionUrl: `/buyer/orders/${orderData._id}/track`,
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['driverName', driverData.name],
        ['driverPhone', driverData.phone],
        ['estimatedDelivery', orderData.estimatedDelivery]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating order in transit notification:', error);
    return { success: false, error: error.message };
  }
};

// Order delivered notification to buyer
export const notifyOrderDelivered = async (orderData, driverData) => {
  try {
    const notificationData = {
      recipient: orderData.buyerId,
      recipientModel: 'users',
      recipientRole: ['buyer'],
      title: 'Order Delivered',
      message: `Your order #${orderData.orderId} has been delivered successfully.`,
      type: 'order_delivered',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: driverData._id,
      creatorModel: 'users',
      creatorRole: 'driver',
      priority: 'medium',
      actionUrl: `/buyer/orders/${orderData._id}`,
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['driverName', driverData.name],
        ['deliveryTime', new Date()],
        ['deliveryLocation', orderData.deliveryLocation]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating order delivered notification:', error);
    return { success: false, error: error.message };
  }
};

// Order completed notification to buyer
export const notifyOrderCompleted = async (orderData, driverData) => {
  try {
    const notificationData = {
      recipient: orderData.buyerId,
      recipientModel: 'users',
      recipientRole: ['buyer'],
      title: 'Order Completed',
      message: `Your order #${orderData.orderId} has been completed. Thank you for your purchase!`,
      type: 'order_completed',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: driverData._id,
      creatorModel: 'users',
      creatorRole: 'driver',
      priority: 'low',
      actionUrl: `/buyer/orders/${orderData._id}/review`,
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['completionTime', new Date()],
        ['reviewRequest', true]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating order completed notification:', error);
    return { success: false, error: error.message };
  }
};

// Order cancelled notification to buyer
export const notifyOrderCancelled = async (orderData, cancellerData) => {
  try {
    const notificationData = {
      recipient: orderData.buyerId,
      recipientModel: 'users',
      recipientRole: ['buyer'],
      title: 'Order Cancelled',
      message: `Your order #${orderData.orderId} has been cancelled. Please contact support if you have any questions.`,
      type: 'order_cancelled',
      relatedEntity: 'Order',
      relatedEntityId: orderData._id,
      creator: cancellerData._id,
      creatorModel: getRecipientModel(cancellerData.role),
      creatorRole: cancellerData.role,
      priority: 'high',
      actionUrl: `/buyer/orders/${orderData._id}`,
      metadata: new Map([
        ['orderId', orderData.orderId],
        ['cancellationTime', new Date()],
        ['cancelledBy', cancellerData.role]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating order cancelled notification:', error);
    return { success: false, error: error.message };
  }
};

/**
 * 4. AWARENESS MANAGEMENT NOTIFICATIONS
 */

// New article notification to all users
export const notifyNewArticle = async (articleData, adminData) => {
  try {
    const allUsers = await getAllUsers();
    
    const notifications = allUsers.map(user => ({
      recipient: user._id,
      recipientModel: getRecipientModel(user.role),
      recipientRole: formatRecipientRoles(user.role),
      title: 'New Article Published',
      message: `New article available: "${articleData.title}". Check it out for the latest farming insights.`,
      type: 'new_article',
      relatedEntity: 'ArticleContent',
      relatedEntityId: articleData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: 'low',
      actionUrl: `/articles/${articleData._id}`,
      metadata: new Map([
        ['articleTitle', articleData.title],
        ['category', articleData.category],
        ['publishDate', new Date()]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating new article notifications:', error);
    return { success: false, error: error.message };
  }
};

// New video notification to all users
export const notifyNewVideo = async (videoData, adminData) => {
  try {
    const allUsers = await getAllUsers();
    
    const notifications = allUsers.map(user => ({
      recipient: user._id,
      recipientModel: getRecipientModel(user.role),
      recipientRole: formatRecipientRoles(user.role),
      title: 'New Video Available',
      message: `New video uploaded: "${videoData.title}". Watch now for visual farming guidance.`,
      type: 'new_video',
      relatedEntity: 'VideoContent',
      relatedEntityId: videoData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: 'low',
      actionUrl: `/videos/${videoData._id}`,
      metadata: new Map([
        ['videoTitle', videoData.title],
        ['duration', videoData.duration],
        ['category', videoData.category]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating new video notifications:', error);
    return { success: false, error: error.message };
  }
};

// New tip notification to farmers
export const notifyNewTip = async (tipData, adminData) => {
  try {
    const farmers = await getUsersByRole('farmer');
    
    const notifications = farmers.map(farmer => ({
      recipient: farmer._id,
      recipientModel: 'users',
      recipientRole: ['farmer'],
      title: 'New Farming Tip',
      message: `New farming tip: "${tipData.title}". Improve your farming practices with expert advice.`,
      type: 'new_tip',
      relatedEntity: 'Tip',
      relatedEntityId: tipData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: 'medium',
      actionUrl: `/tips/${tipData._id}`,
      metadata: new Map([
        ['tipTitle', tipData.title],
        ['category', tipData.category],
        ['difficulty', tipData.difficulty]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating new tip notifications:', error);
    return { success: false, error: error.message };
  }
};

// Content updated notification
export const notifyContentUpdated = async (contentData, adminData, contentType) => {
  try {
    const allUsers = await getAllUsers();
    
    const notifications = allUsers.map(user => ({
      recipient: user._id,
      recipientModel: getRecipientModel(user.role),
      recipientRole: formatRecipientRoles(user.role),
      title: `${contentType} Updated`,
      message: `The ${contentType.toLowerCase()} "${contentData.title}" has been updated with new information.`,
      type: 'content_updated',
      relatedEntity: contentType === 'Article' ? 'ArticleContent' : contentType === 'Video' ? 'VideoContent' : 'Tip',
      relatedEntityId: contentData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: 'low',
      actionUrl: `/${contentType.toLowerCase()}s/${contentData._id}`,
      metadata: new Map([
        ['contentTitle', contentData.title],
        ['contentType', contentType],
        ['updateDate', new Date()]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating content updated notifications:', error);
    return { success: false, error: error.message };
  }
};

// Content removed notification
export const notifyContentRemoved = async (contentData, adminData, contentType, affectedUserIds = []) => {
  try {
    const targetUsers = affectedUserIds.length > 0 
      ? await User.find({ _id: { $in: affectedUserIds }, isBlocked: false })
      : await getAllUsers();
    
    const notifications = targetUsers.map(user => ({
      recipient: user._id,
      recipientModel: getRecipientModel(user.role),
      recipientRole: formatRecipientRoles(user.role),
      title: `${contentType} Removed`,
      message: `The ${contentType.toLowerCase()} "${contentData.title}" has been removed.`,
      type: 'content_removed',
      relatedEntity: contentType === 'Article' ? 'ArticleContent' : contentType === 'Video' ? 'VideoContent' : 'Tip',
      relatedEntityId: contentData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: 'low',
      metadata: new Map([
        ['contentTitle', contentData.title],
        ['contentType', contentType],
        ['removalDate', new Date()],
        ['reason', contentData.removalReason || 'Not specified']
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating content removed notifications:', error);
    return { success: false, error: error.message };
  }
};

/**
 * 5. COMMUNICATION MANAGEMENT NOTIFICATIONS
 */

// New ticket notification to admins
export const notifyNewTicket = async (ticketData, userData) => {
  try {
    const admins = await getUsersByRole('admin');
    
    const notifications = admins.map(admin => ({
      recipient: admin._id,
      recipientModel: 'officers',
      recipientRole: ['admin'],
      title: 'New Support Ticket',
      message: `New support ticket #${ticketData.ticketId} created by ${userData.name}: "${ticketData.subject}".`,
      type: 'new_ticket',
      relatedEntity: 'Ticket',
      relatedEntityId: ticketData._id,
      creator: userData._id,
      creatorModel: getRecipientModel(userData.role),
      creatorRole: userData.role,
      priority: ticketData.priority || 'medium',
      isActionRequired: true,
      actionUrl: `/admin/tickets/${ticketData._id}`,
      metadata: new Map([
        ['ticketId', ticketData.ticketId],
        ['subject', ticketData.subject],
        ['userRole', userData.role],
        ['userName', userData.name]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating new ticket notifications:', error);
    return { success: false, error: error.message };
  }
};

// Ticket status change notification to user
export const notifyTicketStatusChange = async (ticketData, adminData, newStatus) => {
  try {
    const statusMessages = {
      'in_progress': 'Your support ticket is now being reviewed by our team.',
      'resolved': 'Your support ticket has been resolved. Please check the response.',
      'closed': 'Your support ticket has been closed.',
      'reopened': 'Your support ticket has been reopened for further assistance.'
    };

    const notificationData = {
      recipient: ticketData.userId,
      recipientModel: getRecipientModel(ticketData.userRole),
      recipientRole: ticketData.userRole,
      title: `Ticket Status: ${newStatus.replace('_', ' ').toUpperCase()}`,
      message: statusMessages[newStatus] || `Your ticket status has been updated to ${newStatus}.`,
      type: 'ticket_status_change',
      relatedEntity: 'Ticket',
      relatedEntityId: ticketData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: newStatus === 'resolved' ? 'high' : 'medium',
      actionUrl: `/tickets/${ticketData._id}`,
      metadata: new Map([
        ['ticketId', ticketData.ticketId],
        ['previousStatus', ticketData.previousStatus],
        ['newStatus', newStatus],
        ['updateDate', new Date()]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating ticket status change notification:', error);
    return { success: false, error: error.message };
  }
};

// New ticket message notification
export const notifyNewTicketMessage = async (ticketData, senderData, recipientData) => {
  try {
    const notificationData = {
      recipient: recipientData._id,
      recipientModel: getRecipientModel(recipientData.role),
      recipientRole: formatRecipientRoles(recipientData.role),
      title: 'New Ticket Message',
      message: `New message on ticket #${ticketData.ticketId} from ${senderData.name}.`,
      type: 'new_ticket_message',
      relatedEntity: 'Ticket',
      relatedEntityId: ticketData._id,
      creator: senderData._id,
      creatorModel: getRecipientModel(senderData.role),
      creatorRole: senderData.role,
      priority: 'medium',
      isActionRequired: true,
      actionUrl: `/tickets/${ticketData._id}`,
      metadata: new Map([
        ['ticketId', ticketData.ticketId],
        ['senderName', senderData.name],
        ['senderRole', senderData.role],
        ['messageTime', new Date()]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating new ticket message notification:', error);
    return { success: false, error: error.message };
  }
};

// New review notification
export const notifyNewReview = async (reviewData, reviewerData, targetData) => {
  try {
    const notificationData = {
      recipient: targetData._id,
      recipientModel: getRecipientModel(targetData.role),
      recipientRole: formatRecipientRoles(targetData.role),
      title: 'New Review Received',
      message: `You have received a ${reviewData.rating}-star review from ${reviewerData.name}.`,
      type: 'new_review',
      relatedEntity: 'Review',
      relatedEntityId: reviewData._id,
      creator: reviewerData._id,
      creatorModel: getRecipientModel(reviewerData.role),
      creatorRole: reviewerData.role,
      priority: reviewData.rating <= 2 ? 'high' : 'medium',
      actionUrl: `/reviews/${reviewData._id}`,
      metadata: new Map([
        ['rating', reviewData.rating],
        ['reviewerName', reviewerData.name],
        ['reviewType', reviewData.reviewType], // farmer review, driver review, etc.
        ['reviewDate', new Date()]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating new review notification:', error);
    return { success: false, error: error.message };
  }
};

// Review removed notification
export const notifyReviewRemoved = async (reviewData, adminData, reviewOwnerData) => {
  try {
    const notificationData = {
      recipient: reviewOwnerData._id,
      recipientModel: getRecipientModel(reviewOwnerData.role),
      recipientRole: formatRecipientRoles(reviewOwnerData.role),
      title: 'Review Removed',
      message: `Your review has been removed due to policy violation. Reason: ${reviewData.removalReason}.`,
      type: 'review_removed',
      relatedEntity: 'Review',
      relatedEntityId: reviewData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: 'medium',
      metadata: new Map([
        ['reviewId', reviewData._id],
        ['removalReason', reviewData.removalReason],
        ['removalDate', new Date()]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating review removed notification:', error);
    return { success: false, error: error.message };
  }
};

// New contact form notification to admins
export const notifyNewContactForm = async (contactData, userData) => {
  try {
    const admins = await getUsersByRole('admin');
    
    const notifications = admins.map(admin => ({
      recipient: admin._id,
      recipientModel: 'officers',
      recipientRole: ['admin'],
      title: 'New Contact Form Submission',
      message: `New contact form submitted by ${userData.name}: "${contactData.subject}".`,
      type: 'new_contact_form',
      relatedEntity: 'Contact',
      relatedEntityId: contactData._id,
      creator: userData._id,
      creatorModel: getRecipientModel(userData.role),
      creatorRole: userData.role,
      priority: 'medium',
      isActionRequired: true,
      actionUrl: `/admin/contacts/${contactData._id}`,
      metadata: new Map([
        ['contactId', contactData._id],
        ['subject', contactData.subject],
        ['senderName', userData.name],
        ['senderEmail', userData.email],
        ['senderRole', userData.role]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating new contact form notifications:', error);
    return { success: false, error: error.message };
  }
};

// Query replied notification to user
export const notifyQueryReplied = async (contactData, adminData, userData) => {
  try {
    const notificationData = {
      recipient: userData._id,
      recipientModel: getRecipientModel(userData.role),
      recipientRole: formatRecipientRoles(userData.role),
      title: 'Query Replied',
      message: `Your query "${contactData.subject}" has been answered by our support team.`,
      type: 'query_replied',
      relatedEntity: 'Contact',
      relatedEntityId: contactData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: 'medium',
      actionUrl: `/contacts/${contactData._id}`,
      metadata: new Map([
        ['querySubject', contactData.subject],
        ['responseDate', new Date()],
        ['respondedBy', adminData.name]
      ])
    };

    return await createNotificationHelper(notificationData);
  } catch (error) {
    console.error('Error creating query replied notification:', error);
    return { success: false, error: error.message };
  }
};

// New FAQ notification to users
export const notifyNewFAQ = async (faqData, adminData) => {
  try {
    const allUsers = await getAllUsers();
    
    const notifications = allUsers.map(user => ({
      recipient: user._id,
      recipientModel: getRecipientModel(user.role),
      recipientRole: formatRecipientRoles(user.role),
      title: 'New FAQ Added',
      message: `New FAQ added: "${faqData.question}". Check out frequently asked questions for quick answers.`,
      type: 'new_faq',
      relatedEntity: 'FAQ',
      relatedEntityId: faqData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: 'low',
      actionUrl: `/faqs#${faqData._id}`,
      metadata: new Map([
        ['faqQuestion', faqData.question],
        ['category', faqData.category],
        ['addedDate', new Date()]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating new FAQ notifications:', error);
    return { success: false, error: error.message };
  }
};

// FAQ updated notification to users
export const notifyFAQUpdated = async (faqData, adminData) => {
  try {
    const allUsers = await getAllUsers();
    
    const notifications = allUsers.map(user => ({
      recipient: user._id,
      recipientModel: getRecipientModel(user.role),
      recipientRole: formatRecipientRoles(user.role),
      title: 'FAQ Updated',
      message: `FAQ updated: "${faqData.question}". The answer has been improved with latest information.`,
      type: 'faq_updated',
      relatedEntity: 'FAQ',
      relatedEntityId: faqData._id,
      creator: adminData._id,
      creatorModel: 'officers',
      creatorRole: 'admin',
      priority: 'low',
      actionUrl: `/faqs#${faqData._id}`,
      metadata: new Map([
        ['faqQuestion', faqData.question],
        ['category', faqData.category],
        ['updateDate', new Date()]
      ])
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating FAQ updated notifications:', error);
    return { success: false, error: error.message };
  }
};

/**
 * BULK NOTIFICATION FUNCTIONS
 */

// Send notification to specific users by IDs
export const notifySpecificUsers = async (userIds, notificationData, creatorData) => {
  try {
    const users = await User.find({ _id: { $in: userIds }, isBlocked: false });
    const officers = await Officer.find({ _id: { $in: userIds }, isBlocked: false });
    const allUsers = [...users, ...officers];

    const notifications = allUsers.map(user => ({
      ...notificationData,
      recipient: user._id,
      recipientModel: getRecipientModel(user.role),
      recipientRole: formatRecipientRoles(user.role),
      creator: creatorData._id,
      creatorModel: getRecipientModel(creatorData.role),
      creatorRole: creatorData.role
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating specific user notifications:', error);
    return { success: false, error: error.message };
  }
};

// Send notification to all users of specific role
export const notifyUsersByRole = async (role, notificationData, creatorData) => {
  try {
    const users = await getUsersByRole(role);
    
    const notifications = users.map(user => ({
      ...notificationData,
      recipient: user._id,
      recipientModel: getRecipientModel(role),
      recipientRole: formatRecipientRoles(role),
      creator: creatorData._id,
      creatorModel: getRecipientModel(creatorData.role),
      creatorRole: creatorData.role
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating role-based notifications:', error);
    return { success: false, error: error.message };
  }
};

// System-wide announcement
export const notifySystemAnnouncement = async (announcementData) => {
  try {
    const allUsers = await getAllUsers();
    
    const notifications = allUsers.map(user => ({
      ...announcementData,
      recipient: user._id,
      recipientModel: getRecipientModel(user.role),
      recipientRole: formatRecipientRoles(user.role),
      creator: new mongoose.Types.ObjectId(), // System generated
      creatorModel: 'system',
      creatorRole: 'system',
      type: 'system_announcement',
      priority: 'high'
    }));

    const results = await Promise.all(notifications.map(createNotificationHelper));
    return results;
  } catch (error) {
    console.error('Error creating system announcement notifications:', error);
    return { success: false, error: error.message };
  }
};

export default {
  // User Management
  notifyFarmerRegistration,
  notifyProfileUpdate,
  notifySuspiciousActivity,

  // Inventory Management
  notifyCropStatusChange,
  notifyCropHarvestReminder,
  notifyLowQuantityAlert,
  notifyFavoriteCropAvailable,
  notifyControlPriceChange,
  notifyPriceDeviation,
  notifyPricingAnomaly,

  // Order & Delivery
  notifyNewOrder,
  notifyOrderProcessing,
  notifyOrderConfirmed,
  notifyReadyForPickup,
  notifyReadyForDriver,
  notifyDriverAssigned,
  notifyDriverNewOrderAssignment, // New function for new order driver assignments
  notifyOrderInTransit,
  notifyOrderDelivered,
  notifyOrderCompleted,
  notifyOrderCancelled,

  // Awareness Management
  notifyNewArticle,
  notifyNewVideo,
  notifyNewTip,
  notifyContentUpdated,
  notifyContentRemoved,

  // Communication Management
  notifyNewTicket,
  notifyTicketStatusChange,
  notifyNewTicketMessage,
  notifyNewReview,
  notifyReviewRemoved,
  notifyNewContactForm,
  notifyQueryReplied,
  notifyNewFAQ,
  notifyFAQUpdated,

  // Bulk Notifications
  notifySpecificUsers,
  notifyUsersByRole,
  notifySystemAnnouncement
};
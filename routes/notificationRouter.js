import express from 'express';
import {
  getNotifications,
  getNotification,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteMultipleNotifications,
  clearReadNotifications,
  getNotificationStats,
  createNotification,
  dismissNotification
} from '../controllers/notificationController.js';
import { authenticateUser } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected
router.use(authenticateUser);

router.route('/')
  .get(getNotifications)
  .post(createNotification)
  .delete(deleteMultipleNotifications);

router.get('/stats', getNotificationStats);

router.route('/read-all')
  .patch(markAllAsRead);

router.route('/clear-read')
  .delete(clearReadNotifications);

router.route('/:id')
  .get(getNotification)
  .delete(deleteNotification);

router.route('/:id/read')
  .patch(markAsRead);

router.route('/:id/dismiss')
  .patch(dismissNotification);

export default router;
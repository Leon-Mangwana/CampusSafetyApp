const express = require('express');
const router = express.Router();
const { authenticateUser, requireRole } = require('../middleware/auth');
const { readLimiter, writeLimiter, broadcastLimiter } = require('../middleware/rateLimiter');
const {
  broadcast,
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
} = require('../controllers/notificationController');

router.get('/', authenticateUser, readLimiter, getUserNotifications);
router.get('/unread-count', authenticateUser, readLimiter, getUnreadCount);
router.post('/broadcast', authenticateUser, requireRole('security', 'admin'), broadcastLimiter, broadcast);
router.put('/read-all', authenticateUser, writeLimiter, markAllAsRead);
router.put('/:id/read', authenticateUser, writeLimiter, markAsRead);

module.exports = router;

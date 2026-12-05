const express = require('express');
const router = express.Router();
const { authenticateUser, requireRole } = require('../middleware/auth');
const { registerLimiter, readLimiter, writeLimiter } = require('../middleware/rateLimiter');
const {
  register,
  deleteAccount,
  getProfile,
  updateProfile,
  updatePushToken,
  updateLocation,
  clearLocation,
  updateUserRole,
  listUsers,
} = require('../controllers/authController');

router.post('/register', registerLimiter, register);
router.get('/profile', authenticateUser, readLimiter, getProfile);
router.put('/profile', authenticateUser, writeLimiter, updateProfile);
router.put('/push-token', authenticateUser, writeLimiter, updatePushToken);
router.put('/fcm-token', authenticateUser, writeLimiter, updatePushToken); // legacy alias
router.put('/location', authenticateUser, writeLimiter, updateLocation);
router.delete('/location', authenticateUser, writeLimiter, clearLocation);
router.delete('/account', authenticateUser, writeLimiter, deleteAccount);
router.get('/users', authenticateUser, requireRole('admin'), readLimiter, listUsers);
router.put('/users/:uid/role', authenticateUser, requireRole('admin'), writeLimiter, updateUserRole);

module.exports = router;

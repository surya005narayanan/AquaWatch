const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getCurrentUser,
  getMaintenanceUsers,
} = require('../controllers/authController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/me', verifyToken, getCurrentUser);
router.get('/workers', verifyToken, requireRole('ADMINISTRATOR', 'MAINTENANCE'), getMaintenanceUsers);

module.exports = router;

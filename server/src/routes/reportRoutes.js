const express = require('express');
const router = express.Router();
const {
  createReport,
  getReports,
  getReportById,
  updateReportStatus,
  assignReport,
  resolveDuplicateFlag,
  getPublicMapReports,
} = require('../controllers/reportController');
const { verifyToken, optionalToken, requireRole } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// Public endpoints
router.get('/public-map', getPublicMapReports);

// Create report: Citizens or Guests can report leaks (optionalToken attaches user if authenticated)
router.post('/', optionalToken, upload.single('image'), createReport);

// Query reports: Requires authentication (citizens see own, admin/maintenance see filtered)
router.get('/', verifyToken, getReports);

// Get single report
router.get('/:id', optionalToken, getReportById);

// Status transition (Admin and Maintenance)
router.patch(
  '/:id/status',
  verifyToken,
  requireRole('ADMINISTRATOR', 'MAINTENANCE'),
  updateReportStatus
);

// Assign report to maintenance worker (Admin only)
router.patch(
  '/:id/assign',
  verifyToken,
  requireRole('ADMINISTRATOR'),
  assignReport
);

// Review suspected duplicate report flag (Admin only)
router.post(
  '/duplicate-flags/:flagId/resolve',
  verifyToken,
  requireRole('ADMINISTRATOR'),
  resolveDuplicateFlag
);

module.exports = router;

const prisma = require('../config/db');
const { saveBase64Image } = require('../middleware/upload');
const { detectDuplicateReports } = require('../services/duplicateDetection');

const VALID_CATEGORIES = [
  'Pipe Leakage',
  'Overflowing Tap',
  'Damaged Public Water Line',
  'Water Tank Overflow',
  'Unknown Source',
  'Other',
];

/**
 * Create or synchronize a report with idempotency protection
 */
async function createReport(req, res) {
  try {
    const {
      clientReportId,
      category,
      description,
      latitude,
      longitude,
      manualLocation,
      observedAt,
      photoData,
    } = req.body;

    if (!clientReportId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required clientReportId for idempotency and offline tracking.',
      });
    }

    if (!category || !description) {
      return res.status(400).json({
        success: false,
        error: 'Leak category and description are required.',
      });
    }

    // 1. IDEMPOTENCY CHECK: Has this report already been processed?
    const existingReport = await prisma.report.findUnique({
      where: { clientReportId },
      include: {
        history: {
          orderBy: { timestamp: 'desc' },
          take: 5,
        },
        primaryFlags: true,
      },
    });

    if (existingReport) {
      // Record telemetry in SyncLog that an idempotent replay was received
      await prisma.syncLog.create({
        data: {
          clientReportId,
          status: 'IDEMPOTENT_IGNORED',
          message: 'Repeated sync request safely acknowledged without duplicating data.',
          ipAddress: req.ip,
        },
      });

      return res.status(200).json({
        success: true,
        message: 'Report was already synchronized (idempotent request).',
        isDuplicateSubmission: true,
        report: existingReport,
      });
    }

    // 2. Process image (multipart file or base64 data)
    let imageUrl = null;
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    } else if (photoData) {
      imageUrl = saveBase64Image(photoData);
    }

    // Parse coordinates safely
    let parsedLat = null;
    let parsedLng = null;
    if (latitude !== undefined && latitude !== null && latitude !== '') {
      parsedLat = parseFloat(latitude);
      if (isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) parsedLat = null;
    }
    if (longitude !== undefined && longitude !== null && longitude !== '') {
      parsedLng = parseFloat(longitude);
      if (isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) parsedLng = null;
    }

    // Parse observation timestamp
    let parsedObservedAt = new Date();
    if (observedAt) {
      const dt = new Date(observedAt);
      if (!isNaN(dt.getTime())) {
        parsedObservedAt = dt;
      }
    }

    // Normalize category
    const cleanCategory = VALID_CATEGORIES.includes(category) ? category : 'Other';

    // 3. Create Report in PostgreSQL
    const newReport = await prisma.report.create({
      data: {
        clientReportId,
        userId: req.user ? req.user.id : null,
        category: cleanCategory,
        description: description.trim(),
        imageUrl,
        latitude: parsedLat,
        longitude: parsedLng,
        manualLocation: manualLocation ? manualLocation.trim() : null,
        observedAt: parsedObservedAt,
        status: 'SUBMITTED',
        history: {
          create: {
            previousStatus: 'PENDING_SYNC',
            newStatus: 'SUBMITTED',
            remarks: req.user
              ? `Report submitted by ${req.user.name} (${req.user.role})`
              : 'Report submitted by citizen (guest/unauthenticated)',
            updatedById: req.user ? req.user.id : null,
          },
        },
      },
      include: {
        history: true,
      },
    });

    // 4. Run Duplicate Detection Service (Intelligent Assistance)
    let duplicateFlags = [];
    try {
      duplicateFlags = await detectDuplicateReports(newReport);
    } catch (err) {
      console.error('Error during duplicate detection:', err);
    }

    // 5. Log successful synchronization
    await prisma.syncLog.create({
      data: {
        clientReportId,
        status: 'SUCCESS',
        message: 'Report successfully created and synchronized.',
        ipAddress: req.ip,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Report created and synchronized successfully.',
      isDuplicateSubmission: false,
      report: newReport,
      duplicateFlagsCount: duplicateFlags.length,
    });
  } catch (error) {
    console.error('Create report error:', error);
    if (req.body.clientReportId) {
      try {
        await prisma.syncLog.create({
          data: {
            clientReportId: req.body.clientReportId,
            status: 'ERROR',
            message: error.message || 'Database error during report creation',
            ipAddress: req.ip,
          },
        });
      } catch (logErr) {}
    }
    return res.status(500).json({
      success: false,
      error: 'An internal error occurred while saving the report.',
    });
  }
}

/**
 * Get reports with role-based filtering, category/status filters, and search
 */
async function getReports(req, res) {
  try {
    const { category, status, search, assignedToId, startDate, endDate, limit, offset } = req.query;

    const where = {};

    // Citizens can only view their own reports on this endpoint
    if (req.user && req.user.role === 'CITIZEN') {
      where.userId = req.user.id;
    } else if (req.user && req.user.role === 'MAINTENANCE') {
      // Maintenance can view reports assigned to them or unassigned reports
      if (assignedToId) {
        where.assignedToId = assignedToId;
      } else {
        where.OR = [
          { assignedToId: req.user.id },
          { assignedToId: null },
        ];
      }
    } else if (assignedToId) {
      where.assignedToId = assignedToId;
    }

    if (category) {
      where.category = category;
    }

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    if (search) {
      const q = search.trim();
      where.OR = [
        { clientReportId: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { manualLocation: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
      ];
    }

    const take = limit ? parseInt(limit, 10) : 100;
    const skip = offset ? parseInt(offset, 10) : 0;

    const [reports, totalCount] = await Promise.all([
      prisma.report.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
          assignedTo: {
            select: { id: true, name: true, email: true },
          },
          primaryFlags: {
            where: { reviewStatus: 'PENDING' },
          },
        },
        orderBy: { createdAt: 'desc' },
        take,
        skip,
      }),
      prisma.report.count({ where }),
    ]);

    return res.json({
      success: true,
      reports,
      totalCount,
      limit: take,
      offset: skip,
    });
  } catch (error) {
    console.error('Get reports error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve reports.',
    });
  }
}

/**
 * Get single report details including full audit history and duplicate flags
 */
async function getReportById(req, res) {
  try {
    const { id } = req.params;

    const report = await prisma.report.findFirst({
      where: {
        OR: [{ id }, { clientReportId: id }],
      },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
        assignedTo: {
          select: { id: true, name: true, email: true, phone: true },
        },
        history: {
          include: {
            updatedBy: {
              select: { id: true, name: true, role: true },
            },
          },
          orderBy: { timestamp: 'asc' },
        },
        primaryFlags: {
          include: {
            possibleDuplicateReport: {
              select: {
                id: true,
                clientReportId: true,
                category: true,
                description: true,
                imageUrl: true,
                latitude: true,
                longitude: true,
                manualLocation: true,
                status: true,
                createdAt: true,
              },
            },
            reviewedBy: {
              select: { id: true, name: true },
            },
          },
        },
        duplicateFlags: {
          include: {
            report: {
              select: {
                id: true,
                clientReportId: true,
                category: true,
                description: true,
                imageUrl: true,
                latitude: true,
                longitude: true,
                manualLocation: true,
                status: true,
                createdAt: true,
              },
            },
            reviewedBy: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Report not found.',
      });
    }

    // Role-based privacy: Citizens can only see their own reports
    if (req.user && req.user.role === 'CITIZEN' && report.userId && report.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied to this report.',
      });
    }

    return res.json({
      success: true,
      report,
    });
  } catch (error) {
    console.error('Get report by ID error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve report details.',
    });
  }
}

/**
 * Update report status (Maintenance workflow transition)
 * Workflow: SUBMITTED -> UNDER_REVIEW -> VERIFIED -> ASSIGNED -> IN_PROGRESS -> RESOLVED / REJECTED
 */
async function updateReportStatus(req, res) {
  try {
    const { id } = req.params;
    const { newStatus, remarks } = req.body;

    const VALID_STATUSES = [
      'SUBMITTED',
      'UNDER_REVIEW',
      'VERIFIED',
      'ASSIGNED',
      'IN_PROGRESS',
      'RESOLVED',
      'REJECTED',
      'NEEDS_ATTENTION',
    ];

    if (!VALID_STATUSES.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Valid values: ${VALID_STATUSES.join(', ')}`,
      });
    }

    if (newStatus === 'REJECTED' && (!remarks || remarks.trim().length === 0)) {
      return res.status(400).json({
        success: false,
        error: 'A specific reason/remark is mandatory when rejecting a report.',
      });
    }

    const currentReport = await prisma.report.findUnique({
      where: { id },
    });

    if (!currentReport) {
      return res.status(404).json({
        success: false,
        error: 'Report not found.',
      });
    }

    const previousStatus = currentReport.status;

    // Update report and record history entry in a single atomic transaction
    const [updatedReport] = await prisma.$transaction([
      prisma.report.update({
        where: { id },
        data: { status: newStatus },
      }),
      prisma.reportHistory.create({
        data: {
          reportId: id,
          previousStatus,
          newStatus,
          remarks: remarks ? remarks.trim() : null,
          updatedById: req.user ? req.user.id : null,
        },
      }),
    ]);

    return res.json({
      success: true,
      message: `Report status updated from ${previousStatus} to ${newStatus}.`,
      report: updatedReport,
    });
  } catch (error) {
    console.error('Update status error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update report status.',
    });
  }
}

/**
 * Assign report to maintenance personnel
 */
async function assignReport(req, res) {
  try {
    const { id } = req.params;
    const { assignedToId, remarks } = req.body;

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report) {
      return res.status(404).json({ success: false, error: 'Report not found.' });
    }

    let assignedWorker = null;
    if (assignedToId) {
      assignedWorker = await prisma.user.findUnique({
        where: { id: assignedToId },
      });
      if (!assignedWorker) {
        return res.status(404).json({ success: false, error: 'Maintenance worker not found.' });
      }
    }

    const previousStatus = report.status;
    const newStatus = assignedToId ? 'ASSIGNED' : report.status;

    const [updatedReport] = await prisma.$transaction([
      prisma.report.update({
        where: { id },
        data: {
          assignedToId: assignedToId || null,
          status: newStatus,
        },
      }),
      prisma.reportHistory.create({
        data: {
          reportId: id,
          previousStatus,
          newStatus,
          remarks: remarks
            ? remarks.trim()
            : assignedWorker
            ? `Assigned to ${assignedWorker.name} (${assignedWorker.role})`
            : 'Unassigned',
          updatedById: req.user.id,
        },
      }),
    ]);

    return res.json({
      success: true,
      message: 'Report assigned successfully.',
      report: updatedReport,
    });
  } catch (error) {
    console.error('Assign report error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to assign report.',
    });
  }
}

/**
 * Human-in-the-loop decision for duplicate report flags
 */
async function resolveDuplicateFlag(req, res) {
  try {
    const { flagId } = req.params;
    const { reviewStatus, adminRemarks } = req.body;

    if (!['CONFIRMED_DUPLICATE', 'SEPARATE_ISSUE'].includes(reviewStatus)) {
      return res.status(400).json({
        success: false,
        error: 'reviewStatus must be either CONFIRMED_DUPLICATE or SEPARATE_ISSUE.',
      });
    }

    const flag = await prisma.duplicateFlag.findUnique({
      where: { id: flagId },
      include: { report: true, possibleDuplicateReport: true },
    });

    if (!flag) {
      return res.status(404).json({ success: false, error: 'Duplicate flag record not found.' });
    }

    const updatedFlag = await prisma.duplicateFlag.update({
      where: { id: flagId },
      data: {
        reviewStatus,
        adminRemarks: adminRemarks ? adminRemarks.trim() : null,
        reviewedById: req.user.id,
        reviewedAt: new Date(),
      },
    });

    // If confirmed duplicate, optionally record a history remark on the report
    if (reviewStatus === 'CONFIRMED_DUPLICATE') {
      await prisma.reportHistory.create({
        data: {
          reportId: flag.reportId,
          previousStatus: flag.report.status,
          newStatus: flag.report.status,
          remarks: `Administrator reviewed duplicate flag: Confirmed duplicate of Report #${flag.possibleDuplicateReport.clientReportId.slice(
            0,
            8
          )}. ${adminRemarks || ''}`,
          updatedById: req.user.id,
        },
      });
    }

    return res.json({
      success: true,
      message: `Duplicate flag marked as ${reviewStatus}.`,
      flag: updatedFlag,
    });
  } catch (error) {
    console.error('Resolve duplicate flag error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update duplicate flag.',
    });
  }
}

/**
 * Public community map endpoint - provides sanitized coordinates & status
 * without exposing reporter identities or private details.
 */
async function getPublicMapReports(req, res) {
  try {
    const reports = await prisma.report.findMany({
      where: {
        latitude: { not: null },
        longitude: { not: null },
        status: { notIn: ['REJECTED'] },
      },
      select: {
        id: true,
        clientReportId: true,
        category: true,
        description: true,
        latitude: true,
        longitude: true,
        manualLocation: true,
        status: true,
        imageUrl: true,
        observedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    return res.json({
      success: true,
      reports,
    });
  } catch (error) {
    console.error('Public map error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to load map data.',
    });
  }
}

module.exports = {
  createReport,
  getReports,
  getReportById,
  updateReportStatus,
  assignReport,
  resolveDuplicateFlag,
  getPublicMapReports,
};

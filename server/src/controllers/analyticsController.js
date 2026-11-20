const prisma = require('../config/db');

/**
 * Calculates genuine metrics and telemetry from the database
 */
async function getAnalytics(req, res) {
  try {
    // 1. Overall report counts
    const totalReports = await prisma.report.count();

    // 2. Count by Status
    const statusCountsRaw = await prisma.report.groupBy({
      by: ['status'],
      _count: { status: true },
    });

    const statusCounts = {
      SUBMITTED: 0,
      UNDER_REVIEW: 0,
      VERIFIED: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      REJECTED: 0,
      NEEDS_ATTENTION: 0,
    };
    statusCountsRaw.forEach((sc) => {
      statusCounts[sc.status] = sc._count.status;
    });

    // 3. Count by Category
    const categoryCountsRaw = await prisma.report.groupBy({
      by: ['category'],
      _count: { category: true },
    });

    const categoryCounts = {};
    categoryCountsRaw.forEach((cc) => {
      categoryCounts[cc.category] = cc._count.category;
    });

    // 4. Calculate Average Time to Resolution (hours)
    // Find reports that reached RESOLVED and compare observedAt/createdAt with history timestamp
    const resolvedHistories = await prisma.reportHistory.findMany({
      where: { newStatus: 'RESOLVED' },
      include: {
        report: {
          select: { createdAt: true },
        },
      },
    });

    let totalResolutionHours = 0;
    let resolvedCount = resolvedHistories.length;

    resolvedHistories.forEach((h) => {
      const diffMs = new Date(h.timestamp) - new Date(h.report.createdAt);
      const hours = Math.max(0, diffMs / (1000 * 60 * 60));
      totalResolutionHours += hours;
    });

    const avgResolutionHours =
      resolvedCount > 0 ? Math.round((totalResolutionHours / resolvedCount) * 10) / 10 : 0;

    // 5. Duplicate Flags telemetry
    const totalDuplicateFlags = await prisma.duplicateFlag.count();
    const pendingDuplicateFlags = await prisma.duplicateFlag.count({
      where: { reviewStatus: 'PENDING' },
    });
    const confirmedDuplicateFlags = await prisma.duplicateFlag.count({
      where: { reviewStatus: 'CONFIRMED_DUPLICATE' },
    });
    const separateIssueFlags = await prisma.duplicateFlag.count({
      where: { reviewStatus: 'SEPARATE_ISSUE' },
    });

    // 6. Synchronization Logs
    const syncLogsRaw = await prisma.syncLog.groupBy({
      by: ['status'],
      _count: { status: true },
    });

    const syncTelemetry = {
      SUCCESS: 0,
      IDEMPOTENT_IGNORED: 0,
      ERROR: 0,
    };
    syncLogsRaw.forEach((sl) => {
      syncTelemetry[sl.status] = sl._count.status;
    });

    // 7. Recent sync activity
    const recentSyncLogs = await prisma.syncLog.findMany({
      orderBy: { timestamp: 'desc' },
      take: 10,
    });

    return res.json({
      success: true,
      analytics: {
        totalReports,
        statusCounts,
        categoryCounts,
        avgResolutionHours,
        resolvedWithTimeCount: resolvedCount,
        duplicateFlags: {
          total: totalDuplicateFlags,
          pending: pendingDuplicateFlags,
          confirmed: confirmedDuplicateFlags,
          separate: separateIssueFlags,
        },
        syncTelemetry,
        recentSyncLogs,
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to compute analytics.',
    });
  }
}

module.exports = {
  getAnalytics,
};

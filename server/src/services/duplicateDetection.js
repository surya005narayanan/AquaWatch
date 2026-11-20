const prisma = require('../config/db');
const { calculateHaversineDistance } = require('../utils/distance');
const { calculateTextSimilarity } = require('../utils/textSimilarity');

const DISTANCE_THRESHOLD = parseFloat(process.env.DUPLICATE_DISTANCE_THRESHOLD_METERS) || 100;
const SIMILARITY_THRESHOLD = parseFloat(process.env.DUPLICATE_SIMILARITY_THRESHOLD) || 0.35;

/**
 * Evaluates a newly created report against existing active reports to identify
 * potential duplicate leak reports.
 *
 * NOTE: This is an ASSISTANCE mechanism for human administrators and does NOT
 * delete or auto-reject any report.
 *
 * @param {object} newReport
 * @returns {Promise<Array>} List of generated duplicate flags
 */
async function detectDuplicateReports(newReport) {
  if (!newReport.latitude || !newReport.longitude) {
    return [];
  }

  // Find other reports created within the last 30 days that are not already resolved or rejected
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const candidateReports = await prisma.report.findMany({
    where: {
      id: { not: newReport.id },
      latitude: { not: null },
      longitude: { not: null },
      status: {
        notIn: ['REJECTED', 'RESOLVED'],
      },
      createdAt: {
        gte: thirtyDaysAgo,
      },
    },
    select: {
      id: true,
      category: true,
      description: true,
      latitude: true,
      longitude: true,
      manualLocation: true,
      status: true,
      createdAt: true,
    },
  });

  const flagsToCreate = [];

  for (const candidate of candidateReports) {
    const distanceMeters = calculateHaversineDistance(
      newReport.latitude,
      newReport.longitude,
      candidate.latitude,
      candidate.longitude
    );

    // If within geographic radius (default 100 meters)
    if (distanceMeters <= DISTANCE_THRESHOLD) {
      const isSameCategory =
        newReport.category.trim().toLowerCase() === candidate.category.trim().toLowerCase();

      const textScore = calculateTextSimilarity(
        `${newReport.category} ${newReport.description} ${newReport.manualLocation || ''}`,
        `${candidate.category} ${candidate.description} ${candidate.manualLocation || ''}`
      );

      // Distance score: closer = higher score (0m -> 1.0, 100m -> 0.0)
      const distanceScore = Math.max(0, 1 - distanceMeters / DISTANCE_THRESHOLD);

      // Composite similarity: 40% distance proximity, 35% text semantics, 25% category match
      const compositeScore = Math.round(
        (distanceScore * 0.40 + textScore * 0.35 + (isSameCategory ? 0.25 : 0.05)) * 100
      ) / 100;

      // Flag if geographically close AND either same category or strong text similarity
      if (isSameCategory || textScore >= SIMILARITY_THRESHOLD || compositeScore >= 0.50) {
        flagsToCreate.push({
          reportId: newReport.id,
          possibleDuplicateReportId: candidate.id,
          distanceMeters,
          similarityScore: compositeScore,
          reviewStatus: 'PENDING',
        });
      }
    }
  }

  const createdFlags = [];
  for (const flagData of flagsToCreate) {
    // Avoid creating duplicate duplicate-flags if one already exists for this pair
    const existing = await prisma.duplicateFlag.findFirst({
      where: {
        OR: [
          { reportId: flagData.reportId, possibleDuplicateReportId: flagData.possibleDuplicateReportId },
          { reportId: flagData.possibleDuplicateReportId, possibleDuplicateReportId: flagData.reportId },
        ],
      },
    });

    if (!existing) {
      const created = await prisma.duplicateFlag.create({
        data: flagData,
      });
      createdFlags.push(created);
    }
  }

  return createdFlags;
}

module.exports = {
  detectDuplicateReports,
};

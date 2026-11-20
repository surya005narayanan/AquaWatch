const express = require('express');
const router = express.Router();
const prisma = require('../config/db');

/**
 * Health check endpoint used by the client PWA connectivity monitor
 * to distinguish between true internet access vs active backend reachability.
 */
router.get('/', async (req, res) => {
  const startTime = Date.now();
  let dbStatus = 'healthy';
  let dbLatencyMs = 0;

  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Date.now() - dbStart;
  } catch (err) {
    dbStatus = 'unreachable';
  }

  const responseTimeMs = Date.now() - startTime;

  return res.json({
    status: dbStatus === 'healthy' ? 'online' : 'degraded',
    service: 'AquaWatch API Server',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: {
      status: dbStatus,
      latencyMs: dbLatencyMs,
    },
    responseTimeMs,
  });
});

module.exports = router;

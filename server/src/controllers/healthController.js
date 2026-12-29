import mongoose from 'mongoose';
import env from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /api/health
 * Reports API uptime and live MongoDB ping status.
 */
export const getHealth = asyncHandler(async (_req, res) => {
  const database = getDatabaseStatus();
  let pingOk = false;

  if (database.state === 'connected' && mongoose.connection.db) {
    try {
      await mongoose.connection.db.admin().ping();
      pingOk = true;
    } catch {
      pingOk = false;
    }
  }

  const isHealthy = database.state === 'connected' && pingOk;

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    service: 'bluemoon-tapes-api',
    environment: env.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database: {
      ...database,
      ping: pingOk
    }
  });
});

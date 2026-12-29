import mongoose from 'mongoose';
import app from './src/app.js';
import env from './src/config/env.js';
import { connectDatabase } from './src/config/db.js';

let server;

function validateStartupEnv() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  if (env.jwtSecret.length < 32) {
    if (env.nodeEnv === 'production') {
      throw new Error('JWT_SECRET must be at least 32 characters in production');
    }
    console.warn('[Security Warning] JWT_SECRET should be at least 32 characters long');
  }
}

async function startServer() {
  try {
    validateStartupEnv();
    await connectDatabase(env.mongoUri);
    console.log(`[DB] Connected to MongoDB (${mongoose.connection.name})`);

    server = app.listen(env.port, () => {
      console.log(`[API] Bluemoon Tapes server listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('[Startup Error]', error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`[Shutdown] Received ${signal}. Closing server...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.close();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection]', reason instanceof Error ? reason.message : reason);
});
process.on('uncaughtException', (error) => {
  console.error('[Uncaught Exception]', error.message);
  shutdown('uncaughtException').catch(() => process.exit(1));
});

startServer();

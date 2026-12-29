import mongoose from 'mongoose';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

let listenersAttached = false;

/**
 * Connect to MongoDB using Mongoose and attach connection recovery listeners.
 * @param {string} mongoUri
 */
export async function connectDatabase(mongoUri) {
  mongoose.set('strictQuery', true);

  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on('error', (err) => {
      console.error('[DB Error]', err.message);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('[DB] MongoDB disconnected. Waiting for automatic reconnect...');
    });
    mongoose.connection.on('reconnected', () => {
      console.log('[DB] Reconnected to MongoDB');
    });
  }

  const connection = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000
  });
  return connection;
}

/**
 * Return current Mongoose connection metadata for health checks.
 */
export function getDatabaseStatus() {
  const { readyState, name, host } = mongoose.connection;
  return {
    state: READY_STATES[readyState] || 'unknown',
    name: name || null,
    host: host || null
  };
}

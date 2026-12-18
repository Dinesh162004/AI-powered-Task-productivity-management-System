import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

/**
 * Connects to MongoDB using Mongoose.
 * Uses MONGO_URI by default, or an ephemeral MongoMemoryServer when USE_IN_MEMORY_DB=true.
 */
export async function connectDB() {
  let uri = env.mongoUri;

  if (env.useInMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('[DB] Started ephemeral in-memory MongoDB instance');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`[DB] Connected to MongoDB (${env.useInMemoryDb ? 'in-memory' : 'configured URI'})`);
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}


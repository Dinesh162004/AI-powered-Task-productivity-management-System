import dns from 'node:dns';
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
  } else if (uri.startsWith('mongodb+srv://')) {
    // Work around Windows/c-ares defaulting dns.getServers() to loopback (127.0.0.1), which breaks SRV lookups.
    const servers = dns.getServers();
    if (servers.length === 0 || servers.every((s) => s === '127.0.0.1' || s === '::1')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }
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


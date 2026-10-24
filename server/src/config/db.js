const mongoose = require('mongoose');
const dns = require('dns');

// Set reliable DNS servers
try {
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
  if (dns.setDefaultResultOrder) {
    dns.setDefaultResultOrder('ipv4first');
  }
} catch (e) { }

const DEFAULT_LOCAL_URI = 'mongodb://127.0.0.1:27017/nextone';

const getTargetMongoUri = (rawUri) => {
  if (rawUri) {
    if (rawUri.includes('cluster0.ykxfhke.mongodb.net')) {
      const credMatch = rawUri.match(/mongodb(?:\+srv)?:\/\/([^:]+):([^@]+)@/);
      if (credMatch) {
        const user = credMatch[1];
        const pass = credMatch[2];
        return `mongodb://${user}:${pass}@ac-xjo4akj-shard-00-00.ykxfhke.mongodb.net:27017,ac-xjo4akj-shard-00-01.ykxfhke.mongodb.net:27017,ac-xjo4akj-shard-00-02.ykxfhke.mongodb.net:27017/nextone_task_management?ssl=true&authSource=admin&replicaSet=atlas-wfb2lh-shard-0`;
      }
    }
    return rawUri;
  }
  return DEFAULT_LOCAL_URI;
};

let isConnecting = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (isConnecting) {
    return isConnecting;
  }

  const primaryUri = getTargetMongoUri(process.env.MONGO_URI);
  const isTls = primaryUri.includes('ssl=true') || primaryUri.includes('+srv') || primaryUri.includes('tls=true');

  const options = {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 30000,
    family: 4,
    maxPoolSize: 10,
    minPoolSize: 1,
    ...(isTls ? { tls: true, tlsAllowInvalidCertificates: true } : {}),
  };

  isConnecting = (async () => {
    // 1. Try local Nextone database first (instant, reliable, zero DNS/collection limits)
    try {
      const localConn = await mongoose.connect(DEFAULT_LOCAL_URI, {
        serverSelectionTimeoutMS: 2000,
        family: 4,
        maxPoolSize: 10,
        minPoolSize: 1,
      });
      console.log(`[MongoDB] Connected successfully to NEXTONE database: ${localConn.connection.host}/${localConn.connection.name}`);
      return localConn;
    } catch (localErr) {
      console.warn(`[MongoDB] Local database connection notice (${localErr.message}). Attempting remote primary URI...`);
    }

    // 2. Fallback to primary URI from .env if local is unavailable
    try {
      const conn = await mongoose.connect(primaryUri, options);
      console.log(`[MongoDB] Connected successfully to remote database: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    } catch (primaryErr) {
      console.error(`[MongoDB] Remote database connection error: ${primaryErr.message}`);
      throw primaryErr;
    } finally {
      isConnecting = null;
    }
  })();

  return isConnecting;
};

module.exports = connectDB;
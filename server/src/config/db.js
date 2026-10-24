const mongoose = require('mongoose');
const dns = require('dns');

// Set reliable DNS servers for Atlas SRV resolution
try {
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
  if (dns.setDefaultResultOrder) {
    dns.setDefaultResultOrder('ipv4first');
  }
} catch (e) { }

const path = require('path');
const dotenv = require('dotenv');

// Explicitly ensure server/.env is loaded before reading MONGO_URI
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config({ path: path.join(__dirname, '../../../server/.env') });

/**
 * Normalizes MongoDB URI strictly from .env:
 * - If URI has no database name (e.g. mongodb.net/ or mongodb.net), appends /nextone
 * - Never falls back to local MongoDB
 */
const getTargetMongoUri = (rawUri) => {
  const uriToUse = rawUri || process.env.MONGO_URI;
  if (!uriToUse || typeof uriToUse !== 'string' || !uriToUse.trim()) {
    throw new Error('[MongoDB] FATAL: MONGO_URI is missing in server/.env! Cannot connect to MongoDB.');
  }
  let uri = uriToUse.trim();

  // If URI ends with / or hostname without database, append nextone
  const matchNoDb = uri.match(/^mongodb(?:\+srv)?:\/\/[^\/]+(?:\/)?(\?.*)?$/);
  if (matchNoDb) {
    const qs = matchNoDb[1] || '';
    const base = uri.replace(/\/?(\?.*)?$/, '');
    return `${base}/nextone${qs ? `${qs}` : ''}`;
  }
  return uri;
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
  const maskedUri = primaryUri.replace(/:([^:@]{3})[^:@]*@/, ':***@');
  console.log(`[MongoDB] Connecting to database from .env: ${maskedUri}`);

  const isTls = primaryUri.includes('ssl=true') || primaryUri.includes('+srv') || primaryUri.includes('tls=true');
  const options = {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
    family: 4,
    maxPoolSize: 10,
    minPoolSize: 1,
    ...(isTls ? { tls: true, tlsAllowInvalidCertificates: true } : {}),
  };

  isConnecting = (async () => {
    try {
      const conn = await mongoose.connect(primaryUri, options);
      console.log(`[MongoDB] Connected successfully to database: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    } catch (primaryErr) {
      console.error(`[MongoDB] Database connection error: ${primaryErr.message}`);
      throw primaryErr;
    } finally {
      isConnecting = null;
    }
  })();

  return isConnecting;
};

module.exports = connectDB;
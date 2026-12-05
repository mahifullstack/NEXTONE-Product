const mongoose = require('mongoose');
const dns = require('dns');

// 1. Configure reliable public DNS servers for Atlas SRV resolution (local/Windows only; serverless Linux handles DNS natively)
if (!process.env.VERCEL) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
    if (dns.setDefaultResultOrder) {
      dns.setDefaultResultOrder('ipv4first');
    }
  } catch (e) { }

  // 2. Hook dns.lookup to resolve mongodb.net hostnames using 8.8.8.8 (bypasses Windows OS getaddrinfo failures)
  const originalLookup = dns.lookup;
  const atlasResolver = new dns.Resolver();
  try {
    atlasResolver.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
  } catch (e) { }

  dns.lookup = function (hostname, options, callback) {
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }
    if (hostname && typeof hostname === 'string' && (hostname.includes('mongodb.net') || hostname.includes('cwpvxt8'))) {
      atlasResolver.resolve4(hostname, (err, addresses) => {
        if (!err && addresses && addresses.length > 0) {
          if (options && options.all) {
            return callback(null, addresses.map((a) => ({ address: a, family: 4 })));
          }
          return callback(null, addresses[0], 4);
        }
        return originalLookup.call(dns, hostname, options, callback);
      });
    } else {
      return originalLookup.call(dns, hostname, options, callback);
    }
  };
}

const path = require('path');
const dotenv = require('dotenv');

// Explicitly ensure server/.env is loaded before reading MONGO_URI
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config({ path: path.join(__dirname, '../../../server/.env') });

const getTargetMongoUri = (rawUri) => {
  const uriToUse = rawUri || process.env.MONGO_URI;
  if (!uriToUse || typeof uriToUse !== 'string' || !uriToUse.trim()) {
    throw new Error('[MongoDB] FATAL: MONGO_URI is missing in server/.env! Cannot connect to MongoDB.');
  }
  let uri = uriToUse.trim();
  const matchNoDb = uri.match(/^mongodb(?:\+srv)?:\/\/[^\/]+(?:\/)?(\?.*)?$/);
  if (matchNoDb) {
    const qs = matchNoDb[1] || '';
    const base = uri.replace(/\/?(\?.*)?$/, '');
    return `${base}/nextone${qs ? `${qs}` : ''}`;
  }
  return uri;
};

// Direct standard non-SRV connection fallback for Atlas cluster0
const getStandardReplicaUri = (srvUri) => {
  try {
    const match = srvUri.match(/mongodb\+srv:\/\/([^:]+):([^@]+)@cluster0\.cwpvxt8\.mongodb\.net\/?([^?]*)(\?.*)?/);
    if (match) {
      const user = match[1];
      const pass = match[2];
      const db = match[3] || 'nextone';
      const hosts = 'ac-4yfeccw-shard-00-00.cwpvxt8.mongodb.net:27017,ac-4yfeccw-shard-00-01.cwpvxt8.mongodb.net:27017,ac-4yfeccw-shard-00-02.cwpvxt8.mongodb.net:27017';
      return `mongodb://${user}:${pass}@${hosts}/${db}?ssl=true&replicaSet=atlas-krcrmm-shard-0&authSource=admin`;
    }
  } catch (e) { }
  return null;
};

let isConnecting = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (isConnecting) {
    return isConnecting;
  }

  if (!process.env.MONGO_URI || typeof process.env.MONGO_URI !== 'string' || !process.env.MONGO_URI.trim()) {
    console.error('[MongoDB] MONGO_URI environment variable is missing. Database connection skipped.');
    return null;
  }

  const primaryUri = getTargetMongoUri(process.env.MONGO_URI);
  const maskedUri = primaryUri.replace(/:([^:@]{3})[^:@]*@/, ':***@');
  console.log(`[MongoDB] Connecting to database from .env: ${maskedUri}`);

  const isTls = primaryUri.includes('ssl=true') || primaryUri.includes('+srv') || primaryUri.includes('tls=true');
  const options = {
    serverSelectionTimeoutMS: process.env.VERCEL ? 8000 : 15000,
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
      console.warn(`[MongoDB] Primary SRV connection failed (${primaryErr.message}). Trying standard replica URI fallback...`);
      const fallbackUri = getStandardReplicaUri(primaryUri);
      if (fallbackUri) {
        try {
          const conn = await mongoose.connect(fallbackUri, options);
          console.log(`[MongoDB] Connected successfully via standard replica fallback: ${conn.connection.name}`);
          return conn;
        } catch (fallbackErr) {
          console.error(`[MongoDB] Replica fallback failed: ${fallbackErr.message}`);
        }
      }
      console.error(`[MongoDB] Database connection error: ${primaryErr.message}`);
      // Retry in background only in persistent server mode (not Vercel serverless)
      if (!process.env.VERCEL) {
        setTimeout(() => {
          isConnecting = null;
          connectDB().catch(() => {});
        }, 5000);
      }
      return null;
    } finally {
      isConnecting = null;
    }
  })();

  return isConnecting;
};

module.exports = connectDB;
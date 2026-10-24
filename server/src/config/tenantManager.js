const mongoose = require('mongoose');
const { AsyncLocalStorage } = require('async_hooks');

const tenantStorage = new AsyncLocalStorage();

// Cache of active tenant connections: uri -> Connection
const connectionCache = new Map();

// Registry of schemas to compile on every new tenant connection
const registeredSchemas = new Map();

/**
 * Register a schema for multi-tenant compilation
 */
const registerSchema = (modelName, schema) => {
  if (!registeredSchemas.has(modelName)) {
    registeredSchemas.set(modelName, schema);
  }
};

/**
 * Compile all registered tenant schemas on a new tenant connection
 */
const compileTenantSchemas = (conn) => {
  for (const [modelName, schema] of registeredSchemas.entries()) {
    if (!conn.models[modelName]) {
      conn.model(modelName, schema);
    }
  }
};

/**
 * Get or establish a cached Mongoose Connection for a tenant MongoDB URI
 */
const getTenantConnection = async (rawUri) => {
  if (!rawUri || typeof rawUri !== 'string' || !rawUri.trim()) {
    return null;
  }
  const uri = rawUri.trim();

  if (connectionCache.has(uri)) {
    const cached = connectionCache.get(uri);
    // 1 = connected, 2 = connecting
    if (cached.readyState === 1 || cached.readyState === 2) {
      return cached;
    }
    connectionCache.delete(uri);
  }

  const isTls = uri.includes('ssl=true') || uri.includes('+srv') || uri.includes('tls=true');
  const options = {
    serverSelectionTimeoutMS: 8000,
    socketTimeoutMS: 45000,
    family: 4,
    maxPoolSize: 10,
    minPoolSize: 1,
    ...(isTls ? { tls: true, tlsAllowInvalidCertificates: true } : {}),
  };

  const conn = mongoose.createConnection(uri, options);
  connectionCache.set(uri, conn);

  // Compile all schemas onto this tenant connection immediately
  compileTenantSchemas(conn);

  try {
    await conn.asPromise();
    console.log(`[TenantManager] Connected successfully to tenant database: ${conn.host}/${conn.name}`);
    return conn;
  } catch (err) {
    connectionCache.delete(uri);
    console.error(`[TenantManager] Failed connecting to tenant DB (${uri}):`, err.message);
    throw err;
  }
};

/**
 * Test a MongoDB URI connection
 */
const testMongoConnection = async (rawUri) => {
  if (!rawUri || typeof rawUri !== 'string' || !rawUri.trim()) {
    return { success: false, message: 'Please provide a valid MongoDB connection URL' };
  }
  const uri = rawUri.trim();
  const isTls = uri.includes('ssl=true') || uri.includes('+srv') || uri.includes('tls=true');

  const testConn = mongoose.createConnection(uri, {
    serverSelectionTimeoutMS: 6000,
    socketTimeoutMS: 10000,
    family: 4,
    ...(isTls ? { tls: true, tlsAllowInvalidCertificates: true } : {}),
  });

  try {
    await testConn.asPromise();
    const dbName = testConn.name || 'connected';
    const host = testConn.host || 'remote cluster';
    await testConn.close();
    return {
      success: true,
      message: `Connected successfully to database "${dbName}" (${host})`,
      dbName,
    };
  } catch (err) {
    try {
      await testConn.close();
    } catch (e) { }
    return {
      success: false,
      message: `Connection failed: ${err.message}`,
    };
  }
};

/**
 * Creates a Model Proxy that dynamically resolves to tenant database connection
 * when executing inside tenantStorage, or to master database connection otherwise.
 */
const createTenantModel = (modelName, schema, extraProps = {}) => {
  registerSchema(modelName, schema);

  const masterModel = mongoose.models[modelName] || mongoose.model(modelName, schema);

  const modelProxy = new Proxy(masterModel, {
    get(target, prop, receiver) {
      const store = tenantStorage.getStore();
      if (store && store.tenantConnection) {
        const tenantModel =
          store.tenantConnection.models[modelName] ||
          store.tenantConnection.model(modelName, schema);

        const val = tenantModel[prop];
        if (typeof val === 'function') {
          return val.bind(tenantModel);
        }
        return val !== undefined ? val : Reflect.get(target, prop, receiver);
      }

      const val = Reflect.get(target, prop, receiver);
      if (typeof val === 'function') {
        return val.bind(target);
      }
      return val;
    },
    construct(target, args) {
      const store = tenantStorage.getStore();
      if (store && store.tenantConnection) {
        const tenantModel =
          store.tenantConnection.models[modelName] ||
          store.tenantConnection.model(modelName, schema);
        return new tenantModel(...args);
      }
      return new target(...args);
    },
    apply(target, thisArg, args) {
      const store = tenantStorage.getStore();
      if (store && store.tenantConnection) {
        const tenantModel =
          store.tenantConnection.models[modelName] ||
          store.tenantConnection.model(modelName, schema);
        return tenantModel.apply(thisArg, args);
      }
      return Reflect.apply(target, thisArg, args);
    },
  });

  // Attach extra exported properties
  if (extraProps && typeof extraProps === 'object') {
    Object.assign(modelProxy, extraProps);
  }

  return modelProxy;
};

/**
 * Execute a callback inside a specific tenant's context
 */
const withTenantContext = async (companyOrUri, callback) => {
  let uri = '';
  let companyId = null;

  if (typeof companyOrUri === 'string') {
    uri = companyOrUri;
  } else if (companyOrUri && typeof companyOrUri === 'object') {
    uri = companyOrUri.mongoDbUri || '';
    companyId = companyOrUri._id || null;
  }

  if (!uri || !uri.trim()) {
    return await callback();
  }

  const tenantConnection = await getTenantConnection(uri);
  return await tenantStorage.run({ tenantConnection, companyId, company: companyOrUri }, callback);
};

module.exports = {
  tenantStorage,
  getTenantConnection,
  testMongoConnection,
  createTenantModel,
  withTenantContext,
  registerSchema,
};

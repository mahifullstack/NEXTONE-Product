const mongoose = require('mongoose');
const { AsyncLocalStorage } = require('async_hooks');

const tenantStorage = new AsyncLocalStorage();

// Cache of active tenant connections: uri -> Connection
const connectionCache = new Map();
// Cache of failed URIs to avoid repeatedly blocking on dead/unreachable DBs
const failedUriCache = new Map();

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

  // If this URI failed recently (within 60 seconds), avoid blocking server on network selection
  const lastFailed = failedUriCache.get(uri);
  if (lastFailed && Date.now() - lastFailed < 60000) {
    return null;
  }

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
    serverSelectionTimeoutMS: 3000,
    socketTimeoutMS: 15000,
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
    failedUriCache.delete(uri);
    return conn;
  } catch (err) {
    connectionCache.delete(uri);
    failedUriCache.set(uri, Date.now());
    console.warn(`[TenantManager] Failed connecting to tenant DB (${uri}): ${err.message}. Falling back to master DB.`);
    return null;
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

  try {
    const tenantConnection = await getTenantConnection(uri);
    if (!tenantConnection) {
      // Graceful fallback to master DB when tenant DB is unreachable
      return await callback();
    }
    return await tenantStorage.run({ tenantConnection, companyId, company: companyOrUri }, callback);
  } catch (err) {
    console.warn(`[TenantManager] withTenantContext error for ${uri}: ${err.message}. Running on master DB.`);
    return await callback();
  }
};

/**
 * Synchronize a Company document into its tenant database
 */
const syncCompanyToTenantDb = async (companyDoc, rawPassword = null, customUri = null) => {
  try {
    const uri = customUri || companyDoc.mongoDbUri;
    if (!uri || typeof uri !== 'string' || !uri.trim()) return null;

    const tenantConn = await getTenantConnection(uri);
    if (!tenantConn) return null;

    const Company = require('../models/Company');
    const companySchema = registeredSchemas.get('Company') || Company.schema;
    const TenantCompany = tenantConn.models['Company'] || tenantConn.model('Company', companySchema);

    let pwd = rawPassword || companyDoc.password;
    if (rawPassword) {
      const bcrypt = require('bcryptjs');
      const salt = await bcrypt.genSalt(10);
      pwd = await bcrypt.hash(rawPassword, salt);
    }

    const compData = {
      _id: companyDoc._id,
      name: companyDoc.name,
      email: (companyDoc.email || '').toLowerCase().trim(),
      mobile: companyDoc.mobile,
      addressLine1: companyDoc.addressLine1 || '',
      addressLine2: companyDoc.addressLine2 || '',
      city: companyDoc.city || '',
      state: companyDoc.state || '',
      country: companyDoc.country || 'India',
      postalCode: companyDoc.postalCode || '',
      startDate: companyDoc.startDate,
      endDate: companyDoc.endDate,
      isActive: companyDoc.isActive !== false,
      mongoDbIdentifier: companyDoc.mongoDbIdentifier || '',
      mongoDbUri: companyDoc.mongoDbUri || '',
      cloudinaryCloudName: companyDoc.cloudinaryCloudName || '',
      cloudinaryApiKey: companyDoc.cloudinaryApiKey || '',
      allowCompanyUserCreation: Boolean(companyDoc.allowCompanyUserCreation),
      allowCompanyDepartmentCreation: Boolean(companyDoc.allowCompanyDepartmentCreation),
      userLimit: companyDoc.userLimit || 5,
      userSubscriptionStartDate: companyDoc.userSubscriptionStartDate || null,
      userSubscriptionEndDate: companyDoc.userSubscriptionEndDate || null,
      renewalHistory: Array.isArray(companyDoc.renewalHistory) ? companyDoc.renewalHistory : [],
      adminUser: companyDoc.adminUser,
    };
    if (pwd) compData.password = pwd;

    await TenantCompany.updateOne({ _id: companyDoc._id }, { $set: compData }, { upsert: true });
    console.log(`[TenantManager] Synced company "${companyDoc.name}" into tenant database: ${tenantConn.name}`);
    return true;
  } catch (err) {
    console.error(`[TenantManager] Failed to sync company to tenant DB:`, err.message);
    return false;
  }
};

/**
 * Synchronize a User document into the company's tenant database
 */
const syncUserToTenantDb = async (userDoc, rawPassword = null, companyOrUri = null) => {
  try {
    let uri = '';
    if (typeof companyOrUri === 'string') {
      uri = companyOrUri;
    } else if (companyOrUri && typeof companyOrUri === 'object') {
      uri = companyOrUri.mongoDbUri || '';
    } else if (userDoc.company) {
      if (typeof userDoc.company === 'object' && userDoc.company.mongoDbUri) {
        uri = userDoc.company.mongoDbUri;
      } else {
        const Company = require('../models/Company');
        const comp = await Company.findById(userDoc.company).select('mongoDbUri');
        if (comp?.mongoDbUri) uri = comp.mongoDbUri;
      }
    }

    if (!uri || typeof uri !== 'string' || !uri.trim()) return null;

    const tenantConn = await getTenantConnection(uri);
    if (!tenantConn) return null;

    const User = require('../models/User');
    const userSchema = registeredSchemas.get('User') || User.schema;
    const TenantUser = tenantConn.models['User'] || tenantConn.model('User', userSchema);

    const existing = await TenantUser.findById(userDoc._id);

    const userData = {
      _id: userDoc._id,
      name: userDoc.name,
      email: (userDoc.email || '').toLowerCase().trim(),
      mobile: userDoc.mobile || null,
      role: userDoc.role,
      company: userDoc.company?._id || userDoc.company,
      permissions: Array.isArray(userDoc.permissions) ? userDoc.permissions : [],
      isActive: userDoc.isActive !== false,
      approvalStatus: userDoc.approvalStatus || 'Approved',
      isCompanyAccount: Boolean(userDoc.isCompanyAccount),
      department: userDoc.department?._id || userDoc.department || null,
      departmentIds: Array.isArray(userDoc.departmentIds)
        ? userDoc.departmentIds.map((d) => d?._id || d)
        : userDoc.department
        ? [userDoc.department?._id || userDoc.department]
        : [],
      isHod: Boolean(userDoc.isHod),
      designation: userDoc.designation?._id || userDoc.designation || null,
      roleRef: userDoc.roleRef?._id || userDoc.roleRef || null,
      reportingManager: userDoc.reportingManager?._id || userDoc.reportingManager || null,
      validUntil: userDoc.validUntil || null,
      validFrom: userDoc.validFrom || null,
    };

    if (rawPassword) {
      const bcrypt = require('bcryptjs');
      const salt = await bcrypt.genSalt(10);
      userData.password = await bcrypt.hash(rawPassword, salt);
    } else if (userDoc.password) {
      userData.password = userDoc.password;
    }

    if (existing) {
      await TenantUser.updateOne({ _id: userDoc._id }, { $set: userData });
      console.log(`[TenantManager] Updated user "${userDoc.email}" in tenant database: ${tenantConn.name}`);
    } else {
      if (!userData.password) {
        const bcrypt = require('bcryptjs');
        const salt = await bcrypt.genSalt(10);
        userData.password = await bcrypt.hash('Nexton@123', salt);
      }
      await TenantUser.create(userData);
      console.log(`[TenantManager] Created user "${userDoc.email}" in tenant database: ${tenantConn.name}`);
    }
    return true;
  } catch (err) {
    console.error(`[TenantManager] Failed to sync user to tenant DB:`, err.message);
    return false;
  }
};

/**
 * Remove a user from the tenant database
 */
const deleteUserFromTenantDb = async (userId, companyOrUri, userEmail = null) => {
  try {
    let uri = '';
    if (typeof companyOrUri === 'string') {
      uri = companyOrUri;
    } else if (companyOrUri && typeof companyOrUri === 'object') {
      uri = companyOrUri.mongoDbUri || '';
    }
    if (!uri || !uri.trim()) return null;

    const tenantConn = await getTenantConnection(uri);
    if (!tenantConn) return null;

    const User = require('../models/User');
    const userSchema = registeredSchemas.get('User') || User.schema;
    const TenantUser = tenantConn.models['User'] || tenantConn.model('User', userSchema);

    const deleteQuery = userEmail
      ? { $or: [{ _id: userId }, { email: userEmail.toLowerCase().trim() }] }
      : { _id: userId };
    await TenantUser.deleteMany(deleteQuery);
    console.log(`[TenantManager] Deleted user ${userId} (${userEmail || 'no-email'}) from tenant database: ${tenantConn.name}`);
    return true;
  } catch (err) {
    console.error(`[TenantManager] Failed to delete user from tenant DB:`, err.message);
    return false;
  }
};

/**
 * Synchronize a Department document into the company's tenant database
 */
const syncDepartmentToTenantDb = async (deptDoc, companyOrUri = null) => {
  try {
    let uri = '';
    if (typeof companyOrUri === 'string') {
      uri = companyOrUri;
    } else if (companyOrUri && typeof companyOrUri === 'object') {
      uri = companyOrUri.mongoDbUri || '';
    } else if (deptDoc.company || deptDoc.companyId) {
      const Company = require('../models/Company');
      const comp = await Company.findById(deptDoc.company || deptDoc.companyId).select('mongoDbUri');
      if (comp?.mongoDbUri) uri = comp.mongoDbUri;
    }

    if (!uri || typeof uri !== 'string' || !uri.trim()) return null;

    const tenantConn = await getTenantConnection(uri);
    if (!tenantConn) return null;

    const Department = require('../models/Department');
    const deptSchema = registeredSchemas.get('Department') || Department.schema;
    const TenantDept = tenantConn.models['Department'] || tenantConn.model('Department', deptSchema);

    const deptData = {
      _id: deptDoc._id,
      departmentName: deptDoc.departmentName || deptDoc.name,
      name: deptDoc.name || deptDoc.departmentName,
      departmentCode: deptDoc.departmentCode,
      company: deptDoc.company || deptDoc.companyId,
      companyId: deptDoc.companyId || deptDoc.company,
      hodId: deptDoc.hodId || deptDoc.hod || null,
      hod: deptDoc.hod || deptDoc.hodId || null,
      users: Array.isArray(deptDoc.users) ? deptDoc.users.map((u) => u?._id || u) : [],
      description: deptDoc.description || '',
      isActive: deptDoc.isActive !== false,
    };

    await TenantDept.updateOne({ _id: deptDoc._id }, { $set: deptData }, { upsert: true });
    console.log(`[TenantManager] Synced department "${deptData.departmentName}" to tenant database: ${tenantConn.name}`);
    return true;
  } catch (err) {
    console.error(`[TenantManager] Failed to sync department to tenant DB:`, err.message);
    return false;
  }
};

/**
 * Remove a department from the tenant database
 */
const deleteDepartmentFromTenantDb = async (deptId, companyOrUri) => {
  try {
    let uri = '';
    if (typeof companyOrUri === 'string') {
      uri = companyOrUri;
    } else if (companyOrUri && typeof companyOrUri === 'object') {
      uri = companyOrUri.mongoDbUri || '';
    }
    if (!uri || !uri.trim()) return null;

    const tenantConn = await getTenantConnection(uri);
    if (!tenantConn) return null;

    const Department = require('../models/Department');
    const deptSchema = registeredSchemas.get('Department') || Department.schema;
    const TenantDept = tenantConn.models['Department'] || tenantConn.model('Department', deptSchema);

    await TenantDept.deleteOne({ _id: deptId });
    console.log(`[TenantManager] Deleted department ${deptId} from tenant database: ${tenantConn.name}`);
    return true;
  } catch (err) {
    console.error(`[TenantManager] Failed to delete department from tenant DB:`, err.message);
    return false;
  }
};

/**
 * Synchronize a Task document created/updated in a tenant DB into the Master database
 */
const syncTaskToMasterDb = async (taskDoc, explicitCompanyId = null) => {
  try {
    if (!taskDoc) return null;
    const MasterTask = mongoose.models['Task'];
    if (!MasterTask) return null;

    const companyId = explicitCompanyId || taskDoc.company?._id || taskDoc.company || null;
    const taskObj = typeof taskDoc.toObject === 'function' ? taskDoc.toObject() : { ...taskDoc };

    const taskData = {
      ...taskObj,
      company: companyId,
    };
    delete taskData.__v;

    const saved = await MasterTask.findByIdAndUpdate(
      taskDoc._id,
      { $set: taskData },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return saved;
  } catch (err) {
    console.error('[TenantManager] Failed to sync task to master DB:', err.message);
    return null;
  }
};

/**
 * Scan all companies with dedicated tenant databases and replicate their tasks into the Master DB
 */
const syncAllTenantTasksToMasterDb = async () => {
  try {
    const Company = require('../models/Company');
    const MasterTask = mongoose.models['Task'];
    if (!MasterTask) return;

    const tenantCompanies = await Company.find({
      mongoDbUri: { $exists: true, $ne: '' },
    }).select('_id name mongoDbUri').lean();

    for (const comp of tenantCompanies) {
      try {
        const tenantConn = await getTenantConnection(comp.mongoDbUri);
        if (!tenantConn) continue;
        const taskSchema = registeredSchemas.get('Task');
        const TenantTask = tenantConn.models['Task'] || tenantConn.model('Task', taskSchema);

        const tenantTasks = await TenantTask.find({}).lean();
        for (const t of tenantTasks) {
          const tData = {
            ...t,
            company: comp._id,
          };
          delete tData.__v;
          await MasterTask.findByIdAndUpdate(t._id, { $set: tData }, { upsert: true });
        }
        if (tenantTasks.length > 0) {
          console.log(`[TenantManager] Synced ${tenantTasks.length} tasks from ${comp.name} into Master DB.`);
        }
      } catch (cErr) {
        console.error(`[TenantManager] Error syncing tasks for ${comp.name}:`, cErr.message);
      }
    }
  } catch (err) {
    console.error('[TenantManager] Failed running syncAllTenantTasksToMasterDb:', err.message);
  }
};

module.exports = {
  tenantStorage,
  getTenantConnection,
  testMongoConnection,
  createTenantModel,
  withTenantContext,
  registerSchema,
  syncCompanyToTenantDb,
  syncUserToTenantDb,
  deleteUserFromTenantDb,
  syncDepartmentToTenantDb,
  deleteDepartmentFromTenantDb,
  syncTaskToMasterDb,
  syncAllTenantTasksToMasterDb,
};

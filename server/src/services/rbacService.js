const mongoose = require('mongoose');
const User = require('../models/User');
const Department = require('../models/Department');

/**
 * Determine the user role category:
 * 1. 'super_admin'
 * 2. 'company_owner'
 * 3. 'company_admin'
 * 4. 'hod'
 * 5. 'employee'
 */
const getUserRoleType = (user) => {
  if (!user) return 'employee';
  const role = (user.role || '').toLowerCase();
  const companyRole = (user.companyRole || '').toLowerCase();
  if (role === 'super_admin') return 'super_admin';

  if (
    user.isCompanyAccount === true ||
    user.isCompanyOwner === true ||
    role === 'owner' ||
    companyRole === 'owner'
  ) return 'company_owner';

  // Check if company adminUser or matching company email
  const companyAdminUser = user.company?.adminUser;
  if (
    companyAdminUser &&
    (companyAdminUser.toString() === user._id.toString() ||
      (companyAdminUser._id && companyAdminUser._id.toString() === user._id.toString()))
  ) {
    return 'company_owner';
  }

  if (user.company?.email && user.email && user.company.email.toLowerCase() === user.email.toLowerCase()) {
    return 'company_owner';
  }

  // Company Administrator check: full company authority precedes HOD designation
  if (
    role === 'admin' ||
    role === 'company_admin' ||
    role === 'company admin' ||
    companyRole === 'admin' ||
    companyRole === 'company_admin' ||
    user.isCompanyAdmin === true
  ) return 'company_admin';

  if (user.isHod === true) return 'hod';

  return 'employee';
};

/**
 * Asynchronously determines role type, checking Department model for HOD assignment if needed
 */
const getUserRoleTypeAsync = async (user) => {
  if (!user) return 'employee';
  const role = (user.role || '').toLowerCase();
  const companyRole = (user.companyRole || '').toLowerCase();
  if (role === 'super_admin') return 'super_admin';

  if (
    user.isCompanyAccount === true ||
    user.isCompanyOwner === true ||
    role === 'owner' ||
    companyRole === 'owner'
  ) return 'company_owner';

  const companyAdminUser = user.company?.adminUser;
  if (
    companyAdminUser &&
    (companyAdminUser.toString() === user._id.toString() ||
      (companyAdminUser._id && companyAdminUser._id.toString() === user._id.toString()))
  ) {
    return 'company_owner';
  }

  if (user.company?.email && user.email && user.company.email.toLowerCase() === user.email.toLowerCase()) {
    return 'company_owner';
  }

  // Company Administrator check: full company authority precedes HOD designation
  if (
    role === 'admin' ||
    role === 'company_admin' ||
    role === 'company admin' ||
    companyRole === 'admin' ||
    companyRole === 'company_admin' ||
    user.isCompanyAdmin === true
  ) return 'company_admin';

  if (user.isHod === true) return 'hod';

  try {
    const Department = require('../models/Department');
    const deptCount = await Department.countDocuments({
      $or: [{ hodId: user._id }, { hod: user._id }],
    });
    if (deptCount > 0) return 'hod';
  } catch (e) {
    console.warn('[rbacService] isUserHod lookup error:', e.message);
  }

  return 'employee';
};

/**
 * Gather all department ObjectIds managed by or assigned to an HOD
 * Supports users belonging to multiple departments.
 */
const getManagedDepartmentIds = async (user) => {
  if (!user) return [];
  const deptIdSet = new Set();

  // 1. user.departmentIds array
  if (Array.isArray(user.departmentIds)) {
    user.departmentIds.forEach((d) => {
      const idStr = d?._id ? d._id.toString() : d ? d.toString() : null;
      if (idStr && mongoose.Types.ObjectId.isValid(idStr)) deptIdSet.add(idStr);
    });
  }

  // 2. user.department single ref
  const singleDept = user.department?._id
    ? user.department._id.toString()
    : user.department
    ? user.department.toString()
    : null;
  if (singleDept && mongoose.Types.ObjectId.isValid(singleDept)) {
    deptIdSet.add(singleDept);
  }

  // 3. Departments where user is explicitly set as hodId or hod
  try {
    const managedDepts = await Department.find({
      $or: [{ hodId: user._id }, { hod: user._id }],
    }).select('_id');
    managedDepts.forEach((d) => deptIdSet.add(d._id.toString()));
  } catch (e) {
    console.warn('[rbacService] getManagedDepartmentIds error:', e.message);
  }

  return Array.from(deptIdSet).map((id) => new mongoose.Types.ObjectId(id));
};

/**
 * Collect all user IDs an HOD is authorized to view in their company:
 * - Employees of their managed department(s)
 * - Other HODs in the company
 * - Themselves
 */
const getAuthorizedUserIdsForHod = async (user, companyId) => {
  const managedDeptIds = await getManagedDepartmentIds(user);
  const userIdSet = new Set([user._id.toString()]);

  try {
    const compFilter = companyId ? { company: companyId } : {};

    // 1. Find all employees in managed departments
    if (managedDeptIds.length > 0) {
      const deptMembers = await User.find({
        ...compFilter,
        $or: [
          { department: { $in: managedDeptIds } },
          { departmentIds: { $in: managedDeptIds } },
        ],
      }).select('_id');
      deptMembers.forEach((u) => userIdSet.add(u._id.toString()));
    }

    // 2. Find other HODs in the company
    const otherHods = await User.find({
      ...compFilter,
      isHod: true,
    }).select('_id');
    otherHods.forEach((u) => userIdSet.add(u._id.toString()));
  } catch (e) {
    console.warn('[rbacService] getAuthorizedUserIdsForHod error:', e.message);
  }

  return Array.from(userIdSet).map((id) => new mongoose.Types.ObjectId(id));
};

/**
 * Collect user IDs belonging strictly to an HOD's managed department(s) + self
 * (Used for task management and operational data visibility)
 */
const getDepartmentMemberUserIds = async (user, companyId) => {
  const managedDeptIds = await getManagedDepartmentIds(user);
  const userIdSet = new Set([user._id.toString()]);

  try {
    const compFilter = companyId
      ? { $or: [{ company: companyId }, { companyId: companyId }] }
      : {};

    if (managedDeptIds.length > 0) {
      // 1. Fetch members explicitly assigned in Department.users array
      const Department = require('../models/Department');
      const depts = await Department.find({ _id: { $in: managedDeptIds } }).select('users');
      depts.forEach((d) => {
        if (Array.isArray(d.users)) {
          d.users.forEach((uid) => {
            const strUid = (uid?._id || uid)?.toString();
            if (strUid && mongoose.Types.ObjectId.isValid(strUid)) {
              userIdSet.add(strUid);
            }
          });
        }
      });

      // 2. Fetch users matching department, departmentIds, or explicitly in userIdSet
      // Use $and so compFilter is never overwritten
      const queryConds = [
        {
          $or: [
            { department: { $in: managedDeptIds } },
            { departmentIds: { $in: managedDeptIds } },
            { _id: { $in: Array.from(userIdSet).map((id) => new mongoose.Types.ObjectId(id)) } },
          ],
        },
      ];
      if (companyId) {
        queryConds.unshift(compFilter);
      }

      const deptMembers = await User.find({ $and: queryConds }).select('_id');
      deptMembers.forEach((u) => userIdSet.add(u._id.toString()));
    }
  } catch (e) {
    console.warn('[rbacService] getDepartmentMemberUserIds error:', e.message);
  }

  return Array.from(userIdSet).map((id) => new mongoose.Types.ObjectId(id));
};

/**
 * Build MongoDB Query Filter for GET /api/users
 *
 * 1. Company Owner: Can view all users belonging to their own company (Company Admins, HODs, Managers, Employees).
 * 2. Company Admin: Can view all HODs, Managers, Admins and Employees of their own company.
 * 3. HOD: Can view employees belonging to their assigned department(s) and other HODs. Must NOT access unrelated departments' employee data.
 * 4. Employee (EMP): Can view ONLY their own profile. Cannot view other employees', HODs' or Admins' private data.
 */
const getAuthorizedUserFilter = async (user, requestedCompanyId = null) => {
  if (!user) return { _id: null };

  const roleType = await getUserRoleTypeAsync(user);

  // Super Admin: Platform wide or scoped to tenant if provided
  if (roleType === 'super_admin') {
    const targetComp =
      requestedCompanyId && mongoose.Types.ObjectId.isValid(requestedCompanyId)
        ? new mongoose.Types.ObjectId(requestedCompanyId)
        : null;
    return targetComp ? { company: targetComp } : {};
  }

  // Derive company strictly from session/token
  const rawCompId = user.company?._id || user.company;
  if (!rawCompId || !mongoose.Types.ObjectId.isValid(rawCompId)) {
    return { _id: null };
  }
  const companyObjectId = new mongoose.Types.ObjectId(rawCompId);

  // 1. Company Owner
  if (roleType === 'company_owner') {
    return { $or: [{ company: companyObjectId }, { companyId: companyObjectId }] };
  }

  // 2. Company Admin
  if (roleType === 'company_admin') {
    return { $or: [{ company: companyObjectId }, { companyId: companyObjectId }] };
  }

  // 3. HOD
  if (roleType === 'hod') {
    const authorizedUserIds = await getAuthorizedUserIdsForHod(user, companyObjectId);
    return {
      $and: [
        { $or: [{ company: companyObjectId }, { companyId: companyObjectId }] },
        { _id: { $in: authorizedUserIds } },
      ],
    };
  }

  // 4. Employee (EMP)
  return {
    company: companyObjectId,
    _id: user._id,
  };
};

/**
 * Build MongoDB Query Filter for Tasks (used by getTasks, getTaskDashboard, reports)
 *
 * 1. Company Owner & 2. Company Admin: Full company-level task visibility.
 * 3. HOD: Tasks assigned to department employees, or tasks created by self.
 * 4. Employee: ONLY tasks assigned to them or created by them.
 */
const getAuthorizedTaskFilter = async (user, requestedCompanyId = null) => {
  if (!user) return { _id: null };

  const roleType = await getUserRoleTypeAsync(user);

  // Super Admin
  if (roleType === 'super_admin') {
    const targetComp =
      requestedCompanyId && mongoose.Types.ObjectId.isValid(requestedCompanyId)
        ? new mongoose.Types.ObjectId(requestedCompanyId)
        : null;
    return targetComp ? { company: targetComp } : {};
  }

  const rawCompId = user.company?._id || user.company;
  if (!rawCompId || !mongoose.Types.ObjectId.isValid(rawCompId)) {
    return { _id: null };
  }
  const companyObjectId = new mongoose.Types.ObjectId(rawCompId);

  // 1. Company Owner & 2. Company Admin
  if (roleType === 'company_owner' || roleType === 'company_admin') {
    return { $or: [{ company: companyObjectId }, { companyId: companyObjectId }] };
  }

  // 3. HOD: tasks of their department members, tasks assigned to them, or tasks created by them
  if (roleType === 'hod') {
    const deptMemberIds = await getDepartmentMemberUserIds(user, companyObjectId);
    return {
      $and: [
        { $or: [{ company: companyObjectId }, { companyId: companyObjectId }] },
        {
          $or: [
            { assignedTo: user._id },
            { assignedTo: { $in: deptMemberIds } },
            { assignedBy: user._id },
          ],
        },
      ],
    };
  }

  // 4. Employee (EMP)
  return {
    company: companyObjectId,
    $or: [{ assignedTo: user._id }, { assignedBy: user._id }],
  };
};

/**
 * Check if requester has permission to view a specific user's details
 */
const canAccessUser = async (requester, targetUserOrId) => {
  if (!requester || !targetUserOrId) return false;
  const roleType = await getUserRoleTypeAsync(requester);
  if (roleType === 'super_admin') return true;

  const requesterCompId = (requester.company?._id || requester.company || '').toString();
  if (!requesterCompId) return false;

  let targetUser = targetUserOrId;
  if (!targetUser.email || !targetUser.company) {
    targetUser = await User.findById(targetUserOrId);
    if (!targetUser) return false;
  }

  const targetCompId = (targetUser.company?._id || targetUser.company || '').toString();
  // Prevent cross-company data access
  if (requesterCompId !== targetCompId) return false;

  // Company Owner & Company Admin: Can view all users in their company
  if (roleType === 'company_owner' || roleType === 'company_admin') return true;

  // HOD: Can view self, other HODs, or employees in their department(s)
  if (roleType === 'hod') {
    if (targetUser._id.toString() === requester._id.toString()) return true;
    if (targetUser.isHod === true) return true;

    const managedDeptIds = (await getManagedDepartmentIds(requester)).map((d) => d.toString());
    const targetDeptIds = [];
    if (targetUser.department) {
      targetDeptIds.push((targetUser.department._id || targetUser.department).toString());
    }
    if (Array.isArray(targetUser.departmentIds)) {
      targetUser.departmentIds.forEach((d) => targetDeptIds.push((d._id || d).toString()));
    }
    if (targetDeptIds.some((id) => managedDeptIds.includes(id))) return true;

    // Check if targetUser is in Department.users
    const Department = require('../models/Department');
    const inDept = await Department.countDocuments({
      _id: { $in: managedDeptIds.map(id => new mongoose.Types.ObjectId(id)) },
      users: targetUser._id,
    });
    return inDept > 0;
  }

  // Employee: Can view ONLY their own profile
  return targetUser._id.toString() === requester._id.toString();
};

/**
 * Check if requester has permission to edit / delete a user
 */
const canModifyUser = async (requester, targetUserOrId) => {
  if (!requester || !targetUserOrId) return false;
  const roleType = await getUserRoleTypeAsync(requester);
  if (roleType === 'super_admin') return true;

  const requesterCompId = (requester.company?._id || requester.company || '').toString();
  let targetUser = targetUserOrId;
  if (!targetUser.email || !targetUser.company) {
    targetUser = await User.findById(targetUserOrId);
    if (!targetUser) return false;
  }
  const targetCompId = (targetUser.company?._id || targetUser.company || '').toString();
  if (requesterCompId !== targetCompId) return false;

  if (roleType === 'company_owner') {
    return targetUser.role !== 'super_admin';
  }

  if (roleType === 'company_admin') {
    const targetRoleType = await getUserRoleTypeAsync(targetUser);
    if (targetRoleType === 'company_owner' || targetRoleType === 'super_admin') {
      return false;
    }
    return true;
  }

  // HOD and Employee cannot modify other users
  return false;
};

/**
 * Check if requester has permission to view a specific task
 */
const canAccessTask = async (requester, taskOrId) => {
  if (!requester || !taskOrId) return false;
  const roleType = await getUserRoleTypeAsync(requester);
  if (roleType === 'super_admin') return true;

  const requesterCompId = (requester.company?._id || requester.company || '').toString();
  let task = taskOrId;
  if (!task.title || !task.company) {
    const Task = require('../models/Task');
    task = await Task.findById(taskOrId);
    if (!task) return false;
  }

  const taskCompId = (task.company?._id || task.company || '').toString();
  if (taskCompId && requesterCompId && taskCompId !== requesterCompId) return false;

  if (roleType === 'company_owner' || roleType === 'company_admin') return true;

  if (roleType === 'hod') {
    const deptMemberIds = (
      await getDepartmentMemberUserIds(requester, requesterCompId)
    ).map((id) => id.toString());
    const assignedToId = (task.assignedTo?._id || task.assignedTo || '').toString();
    const assignedById = (task.assignedBy?._id || task.assignedBy || '').toString();
    return deptMemberIds.includes(assignedToId) || assignedById === requester._id.toString();
  }

  // Employee: ONLY if assigned to them or created by them
  const assignedToId = (task.assignedTo?._id || task.assignedTo || '').toString();
  const assignedById = (task.assignedBy?._id || task.assignedBy || '').toString();
  const requesterId = requester._id.toString();
  return assignedToId === requesterId || assignedById === requesterId;
};

/**
 * Check if requester has permission to modify (edit/delete) a task
 */
const canModifyTask = async (requester, taskOrId) => {
  if (!requester || !taskOrId) return false;
  const roleType = await getUserRoleTypeAsync(requester);
  if (roleType === 'super_admin') {
    return true;
  }

  let task = taskOrId;
  if (!task.title || !task.company) {
    const Task = require('../models/Task');
    task = await Task.findById(taskOrId);
    if (!task) return false;
  }

  // Cross-company check: Must belong to same company
  const requesterCompany = (requester.company?._id || requester.company || '').toString();
  const taskCompany = (task.company?._id || task.company || '').toString();
  if (requesterCompany && taskCompany && requesterCompany !== taskCompany) {
    return false;
  }

  if (roleType === 'company_owner' || roleType === 'company_admin' || roleType === 'manager' || requester.role === 'sales_manager') {
    return true;
  }

  const requesterId = (requester._id || requester.id || '').toString();
  const assignedById = (task.assignedBy?._id || task.assignedBy || '').toString();
  const assignedToId = (task.assignedTo?._id || task.assignedTo || '').toString();

  if (roleType === 'hod') {
    const deptMemberIds = (
      await getDepartmentMemberUserIds(requester, requester.company)
    ).map((id) => id.toString());
    return (
      deptMemberIds.includes(assignedToId) ||
      deptMemberIds.includes(assignedById) ||
      assignedById === requesterId ||
      assignedToId === requesterId
    );
  }

  // Employee: can modify/delete if created by them OR assigned to them
  return assignedById === requesterId || assignedToId === requesterId;
};

module.exports = {
  getUserRoleType,
  getUserRoleTypeAsync,
  getManagedDepartmentIds,
  getAuthorizedUserIdsForHod,
  getDepartmentMemberUserIds,
  getAuthorizedUserFilter,
  getAuthorizedTaskFilter,
  canAccessUser,
  canModifyUser,
  canAccessTask,
  canModifyTask,
};

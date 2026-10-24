// Users and Organizational Hierarchy (PDF & Master Specification)
// Strict JavaScript only - No TypeScript

export const USERS = [
  {
    id: 1,
    name: 'Rajesh Mehta',
    email: 'admin@niltone.com',
    password: 'adminPassword123',
    role: 'admin',
    backendRole: 'admin',
    roleLabel: 'Admin',
    designation: 'Managing Director & Global Admin',
    department: 'Executive Management',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    permissions: {
      hasTaskAccess: true,
      hasCrmAccess: true,
      canViewAllTasks: true,
      canViewTeamTasks: true,
      canManageSettings: true,
      canManageHolidays: true,
      canAssignToEveryone: true
    }
  },
  {
    id: 2,
    name: 'Priya Sharma',
    email: 'manager@niltone.com',
    aliasEmail: 'salesmanager@niltone.com',
    password: 'managerPassword123',
    role: 'manager',
    backendRole: 'sales_manager',
    roleLabel: 'Sales Manager',
    designation: 'Regional Sales & Operations Manager',
    department: 'Sales & Operations',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    subordinates: [3, 4, 5],
    permissions: {
      hasTaskAccess: true,
      hasCrmAccess: true,
      canViewAllTasks: false,
      canViewTeamTasks: true,
      canManageSettings: false,
      canManageHolidays: false,
      canAssignToTeam: true
    }
  },
  {
    id: 3,
    name: 'Rahul Sharma',
    email: 'executive@niltone.com',
    aliasEmail: 'salesexecutive@niltone.com',
    password: 'executivePassword123',
    role: 'user',
    backendRole: 'sales_executive',
    roleLabel: 'Sales Executive',
    designation: 'Senior Sales Executive',
    department: 'Sales Operations',
    managerId: 2,
    managerName: 'Priya Sharma',
    weeklyOff: ['Saturday'],
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    permissions: {
      hasTaskAccess: true,
      hasCrmAccess: false,
      canAccessCRM: false,
      canViewAllTasks: false,
      canViewTeamTasks: false,
      canManageSettings: false,
      canManageHolidays: false,
      canAssignToSelf: true
    }
  },
  {
    id: 4,
    name: 'Priya Patel',
    email: 'priya.patel@niltone.com',
    role: 'user',
    roleLabel: 'Procurement Specialist',
    designation: 'Procurement & Inventory Officer',
    department: 'Procurement',
    managerId: 2,
    managerName: 'Priya Sharma',
    weeklyOff: ['Sunday'],
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    permissions: {
      hasTaskAccess: true,
      hasCrmAccess: false,
      canViewAllTasks: false,
      canViewTeamTasks: false,
      canManageSettings: false,
      canManageHolidays: false,
      canAssignToSelf: true
    }
  },
  {
    id: 5,
    name: 'Amit Verma',
    email: 'amit.verma@niltone.com',
    role: 'user',
    roleLabel: 'Safety & Quality Inspector',
    designation: 'Field Inspection Engineer',
    department: 'Quality Assurance',
    managerId: 2,
    managerName: 'Priya Sharma',
    weeklyOff: ['Saturday', 'Sunday'],
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    permissions: {
      hasTaskAccess: true,
      hasCrmAccess: false,
      canViewAllTasks: false,
      canViewTeamTasks: false,
      canManageSettings: false,
      canManageHolidays: false,
      canAssignToSelf: true
    }
  }
];

export const DEFAULT_CURRENT_USER = USERS[2]; // Rahul (Normal User) by default, or easily switchable

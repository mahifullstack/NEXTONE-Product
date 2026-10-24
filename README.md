# NEXTONE - Task Management & Workflow System

A high-performance, enterprise-grade Task Management, Tracking, and Workflow Automation system replicated from the NILTONE architecture into NEXTONE-PRODUCT.

---

## Architecture Overview

```
Nextone-product/
├── package.json              # Fullstack orchestrator (Vite + Express concurrently)
├── vite.config.js            # Frontend build and proxy configuration
├── index.html                # Entry SPA HTML
├── src/                      # Frontend Application (React 19, React Router 7)
│   ├── components/           # Layout, Common, Score, Views
│   ├── context/              # TaskContext (Global State & Workflow Engine)
│   ├── pages/taskManagement/ # All Task Management Views
│   │   ├── TaskDashboard.jsx # Analytics, Quick Stats, Overdue Tracking
│   │   ├── MyTasks.jsx       # Personal task list & status transitions
│   │   ├── TeamTasks.jsx     # Manager/Admin team delegation & review
│   │   ├── AllTasks.jsx      # System-wide task grid with multi-filter
│   │   ├── CreateTask.jsx    # Task creation with recurring frequencies
│   │   ├── TaskDetails.jsx   # Detailed task inspector, proof upload & remarks
│   │   ├── TaskCalendar.jsx  # Calendar schedule view
│   │   ├── Performance.jsx   # Team & Individual performance metrics
│   │   ├── ScoreHistory.jsx  # Doer score history and penalty log
│   │   ├── Holidays.jsx      # Holiday & Weekly Off calendar
│   │   ├── Reports.jsx       # Exportable performance & task reports
│   │   └── RoleMaster.jsx    # Dynamic Role, Department & Designation RBAC
│   ├── styles/               # taskManagement.css, auth.css, index.css
│   └── utils/                # api.js, permissions.js, score.js, dataMappers.js
└── server/                   # Backend Application (Node.js, Express, MongoDB, Mongoose)
    ├── server.js             # Express API Server & Swagger integration
    ├── package.json          # Server dependencies & test scripts
    ├── .env.example          # Environment variables template
    ├── test/                 # Automated test suite (test_task_management.js)
    └── src/
        ├── models/           # Task, User, Role, Department, Holiday, etc.
        ├── controllers/      # Task, Frequency, Score, Report, Role controllers
        ├── routes/           # REST API endpoints
        ├── middlewares/      # JWT Authentication, RBAC Scoping, Uploads
        ├── utils/            # Email alerts, Doer Score calculation, Date helpers
        └── jobs/             # Recurring task generation & Overdue auto-scanner
```

---

## Key Features & Workflows

1. **Role-Based Access Control (RBAC)**:
   - **Admin**: Full access to all tasks, users, settings, role permissions, departments, designations, holiday schedules, and frequency automation.
   - **Sales Manager / Manager**: Can create tasks, assign tasks to subordinates, review team tasks, monitor team performance, and view scoped reports.
   - **Sales Executive / Employee**: Can view assigned tasks (`/tasks/my-tasks`), start progress, submit completion remarks, and attach mandatory/optional proofs. Cannot create, delete, or reassign tasks.

2. **Task Lifecycle Management**:
   - Statuses: `Pending` ➔ `In Progress` ➔ `Completed` / `Delayed` / `Cancelled`.
   - Proof validation: If `attachmentRule === 'compulsory'`, tasks cannot be marked complete without file or camera proof.
   - On-Time tracking: Automatically calculates `isOnTime` flag based on completion timestamp versus due date.

3. **Doer Score Engine**:
   - Tracks timely task completions (+ points) and delays/cancellations (- penalties).
   - Generates doer score metrics and leaderboard rankings.

4. **Recurring Task Automation**:
   - Frequencies: Daily, Weekly, Monthly, Quarterly, Yearly, Alternate Days, etc.
   - Automated handling for weekly offs and company holidays (shift to next working day).

5. **Notification & Email Scanner**:
   - Automated cron jobs scan for overdue tasks and flag them as `Delayed`.
   - Dispatches 24-hour reminder email alerts to assignees.

---

## Getting Started

### 1. Backend Setup
```bash
cd server
cp .env.example .env
# Edit .env to set your MONGO_URI and JWT_SECRET
npm install
npm run seed     # (Optional) Populates default admin, manager, employee roles & demo tasks
npm run dev      # Starts Express API server on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd ..
npm install
npm run dev:client # Starts Vite dev server on http://localhost:5173
```

### 3. Fullstack Unified Run
```bash
npm run dev       # Concurrently starts both server and client
```

### 4. Running Automated Tests
```bash
cd server
npm test          # Executes test_task_management.js verifying all endpoints and RBAC
```

---

## API Endpoints Summary

| Endpoint | Method | Role | Description |
| :--- | :---: | :---: | :--- |
| `/api/auth/login` | POST | Public | User authentication & JWT issuance |
| `/api/auth/me` | GET | All | Logged-in user profile & role verification |
| `/api/tasks` | GET | All (Scoped) | Retrieve tasks scoped by user role |
| `/api/tasks` | POST | Manager/Admin | Create new task |
| `/api/tasks/:id` | GET | All | Retrieve task details by ID |
| `/api/tasks/:id/status` | PUT | All | Update task status |
| `/api/tasks/:id/complete`| PUT | Assignee/Admin | Complete task with proof validation |
| `/api/tasks/:id/remarks` | POST | All | Add timestamped remark to task |
| `/api/tasks/:id/attachments`| POST | All | Upload document/photo proof |
| `/api/tasks/dashboard` | GET | All | Dashboard analytics & metrics |
| `/api/task-frequency/config` | POST | Admin | Configure recurring task automation |
| `/api/holidays` | GET/POST | All/Admin | Company holiday calendar |
| `/api/doer-score` | GET | All | Doer score calculations & history |
| `/api/reports/task-list` | GET | Manager/Admin | Exportable task summary reports |
| `/api/docs` | GET | Public | Interactive Swagger API documentation |

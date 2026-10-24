// Score Configuration (Master Prompt Section 26)
// Strict JavaScript only - Single source of truth for score calculation formula

export const SCORE_CONFIG = {
  onTime: 10,
  late: -5,
  delayed: -10,
  missed: -15
};

export const INITIAL_SCORE_HISTORY = [
  {
    id: 'sc-01',
    date: '2026-09-06 17:30',
    task: 'Air Compressor Pressure Sensor Calibration',
    taskId: 'TASK-101',
    userId: 3,
    userName: 'Rahul Sharma',
    action: 'Completed On Time',
    previousScore: -35,
    scoreChange: 10,
    newScore: -25,
    reason: 'Finished work with signed calibration certificate before SLA due time.'
  },
  {
    id: 'sc-02',
    date: '2026-09-04 19:15',
    task: 'Daily End-of-Day Production Log',
    taskId: 'TASK-104',
    userId: 3,
    userName: 'Rahul Sharma',
    action: 'Completed Late',
    previousScore: -30,
    scoreChange: -5,
    newScore: -35,
    reason: 'Submitted 2 hours past deadline due to shift handover delay.'
  },
  {
    id: 'sc-03',
    date: '2026-09-02 09:00',
    task: 'Forklift Hydraulic Seal Replacement',
    taskId: 'TASK-106',
    userId: 3,
    userName: 'Rahul Sharma',
    action: 'Delayed SLA Breach',
    previousScore: -20,
    scoreChange: -10,
    newScore: -30,
    reason: 'Task exceeded scheduled due date without completion submission.'
  },
  {
    id: 'sc-04',
    date: '2026-08-30 16:00',
    task: 'Weekly Fire Extinguisher Pressure Inspection',
    taskId: 'TASK-098',
    userId: 3,
    userName: 'Rahul Sharma',
    action: 'Completed On Time',
    previousScore: -30,
    scoreChange: 10,
    newScore: -20,
    reason: 'Checklist and gauge inspection photos submitted on time.'
  }
];

export const loadXlsxLib = () => {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-xlsx-lib="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.XLSX));
      existing.addEventListener('error', () => reject(new Error('Failed to load Excel library')));
      return;
    }
    const script = document.createElement('script');
    script.src = '/xlsx.full.min.js';
    script.async = true;
    script.dataset.xlsxLib = 'true';
    script.onload = () => resolve(window.XLSX);
    script.onerror = () => reject(new Error('Failed to load Excel library'));
    document.head.appendChild(script);
  });
};

const toYyyyMmDd = (val) => {
  if (!val) return '';
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) return val.slice(0, 10);
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const toHhMm = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const exportTasksToExcel = async (tasks = [], users = [], filePrefix = 'Nexton_Tasks_Export') => {
  const XLSX = await loadXlsxLib();

  const userById = new Map();
  (Array.isArray(users) ? users : []).forEach((u) => {
    const id = u?._id || u?.id;
    if (id) userById.set(String(id), u);
  });

  const headers = [
    'Task ID',
    'Title *',
    'Description',
    'Assigned To (Name)',
    'Assigned To (Email) *',
    'Due Date (YYYY-MM-DD) *',
    'Due Time (HH:MM)',
    'Priority',
    'Frequency',
    'Attachment Rule',
    'Status',
    'Created Date',
  ];

  const rows = (Array.isArray(tasks) ? tasks : []).map((t) => {
    const uid = t.doerId || t.assignedTo?._id || t.assignedTo;
    const matchedUser = uid ? userById.get(String(uid)) : null;
    const assigneeName = t.doerName || t.assignedTo?.name || matchedUser?.name || '';
    const assigneeEmail = t.assignedTo?.email || t.doerEmail || matchedUser?.email || '';
    const dueTime = t.dueTime || toHhMm(t.dueDateRaw || t.dueDate);

    return [
      t.taskCode || t.id || t._id || '',
      t.title || '',
      t.description || '',
      assigneeName,
      assigneeEmail,
      toYyyyMmDd(t.dueDate),
      dueTime,
      String(t.priority || 'medium').toLowerCase(),
      String(t.frequency || 'one_time').toLowerCase().replace(/\s+/g, '_'),
      String(t.attachmentRule || 'optional').toLowerCase().replace(/\s+/g, '_'),
      t.status || 'Pending',
      toYyyyMmDd(t.createdAt || t.createdDate),
    ];
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 14 },
    { wch: 30 },
    { wch: 40 },
    { wch: 22 },
    { wch: 32 },
    { wch: 22 },
    { wch: 18 },
    { wch: 12 },
    { wch: 15 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Tasks Export');

  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filePrefix}_${today}.xlsx`);
  return rows.length;
};


import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  X, Upload, Download, FileSpreadsheet, CheckCircle2, AlertTriangle, Trash2, Users
} from 'lucide-react';
import { useTaskContext } from '../../context/TaskContext.jsx';
import { loadXlsxLib } from '../../utils/excelHelper.js';

const BRAND = '#2E6FA0';

const normalizeHeader = (h) =>
  String(h || '')
    .toLowerCase()
    .replace(/\*/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]/g, '');

const formatExcelDate = (val) => {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof val === 'number' && window.XLSX?.SSF) {
    const parsed = window.XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const ddmmyyyy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (ddmmyyyy) {
    return `${ddmmyyyy[3]}-${ddmmyyyy[2].padStart(2, '0')}-${ddmmyyyy[1].padStart(2, '0')}`;
  }
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    return d.toISOString().slice(0, 10);
  }
  return str;
};

const formatExcelTime = (val) => {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return `${String(val.getHours()).padStart(2, '0')}:${String(val.getMinutes()).padStart(2, '0')}`;
  }
  if (typeof val === 'number' && val >= 0 && val < 1) {
    const totalMins = Math.round(val * 24 * 60);
    const hh = Math.floor(totalMins / 60) % 24;
    const mm = totalMins % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  return String(val).trim();
};

export const ImportTasksModal = ({ isOpen, onClose }) => {
  const { users = [], importTasksFromExcel, addToast } = useTaskContext();
  const fileInputRef = useRef(null);

  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState([]);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadXlsxLib().catch(() => {});
    }
  }, [isOpen]);

  const activeUsers = useMemo(
    () => (Array.isArray(users) ? users.filter((u) => u && u.isActive !== false) : []),
    [users]
  );

  const userByEmail = useMemo(() => {
    const map = new Map();
    activeUsers.forEach((u) => {
      if (u.email) map.set(u.email.toLowerCase().trim(), u);
    });
    return map;
  }, [activeUsers]);

  if (!isOpen) return null;

  const validateRow = (r) => {
    const errs = [];
    if (!r.title || !r.title.trim()) errs.push('Title is required');
    if (!r.assignedTo) errs.push(r.assignedToEmail ? `User not found: ${r.assignedToEmail}` : 'Assigned To (Email) is required');
    if (!r.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(r.dueDate)) errs.push('Valid Due Date (YYYY-MM-DD) is required');
    return errs;
  };

  const handleDownloadTemplate = async () => {
    const XLSX = await loadXlsxLib();
    const sampleEmail1 = activeUsers[0]?.email || 'employee@company.com';
    const sampleEmail2 = activeUsers[1]?.email || sampleEmail1;

    const templateData = [
      [
        'Title *',
        'Description',
        'Assigned To (Email) *',
        'Due Date (YYYY-MM-DD) *',
        'Due Time (HH:MM)',
        'Priority',
        'Frequency',
        'Attachment Rule',
      ],
      [
        'Monthly Compliance Review',
        'Verify monthly checklist and upload summary report.',
        sampleEmail1,
        new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
        '18:00',
        'high',
        'monthly',
        'compulsory',
      ],
      [
        'Daily Operations Update',
        'Submit end-of-day status update.',
        sampleEmail2,
        new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        '17:30',
        'medium',
        'daily',
        'optional',
      ],
    ];

    const usersSheetData = [
      ['Name', 'Email', 'Role', 'Department'],
      ...activeUsers.map((u) => [
        u.name || '',
        u.email || '',
        u.role || '',
        u.department?.departmentName || u.department?.name || (typeof u.department === 'string' ? u.department : ''),
      ]),
    ];

    const guidelinesData = [
      ['Column Name', 'Required?', 'Allowed Values / Format', 'Notes'],
      ['Title *', 'Yes', 'Plain text', 'Task title cannot be empty.'],
      ['Description', 'No', 'Plain text', 'Optional task instructions.'],
      ['Assigned To (Email) *', 'Yes', 'Registered user email', 'Check "Company Users List" tab for valid emails.'],
      ['Due Date (YYYY-MM-DD) *', 'Yes', 'YYYY-MM-DD', 'e.g. 2026-11-30'],
      ['Due Time (HH:MM)', 'No', '24-hour HH:MM', 'Optional (default: 23:59).'],
      ['Priority', 'No', 'low | medium | high | urgent', 'Default: medium'],
      ['Frequency', 'No', 'one_time | daily | weekly | fortnightly | monthly | quarterly | yearly', 'Default: one_time'],
      ['Attachment Rule', 'No', 'compulsory | optional | not_required', 'Default: optional'],
    ];

    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.aoa_to_sheet(templateData);
    ws1['!cols'] = [{ wch: 28 }, { wch: 40 }, { wch: 32 }, { wch: 22 }, { wch: 18 }, { wch: 14 }, { wch: 16 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Task Import Template');

    const ws2 = XLSX.utils.aoa_to_sheet(usersSheetData);
    ws2['!cols'] = [{ wch: 24 }, { wch: 34 }, { wch: 16 }, { wch: 24 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'Company Users List');

    const ws3 = XLSX.utils.aoa_to_sheet(guidelinesData);
    ws3['!cols'] = [{ wch: 26 }, { wch: 12 }, { wch: 48 }, { wch: 42 }];
    XLSX.utils.book_append_sheet(wb, ws3, 'Field Guidelines');

    XLSX.writeFile(wb, 'Nexton_Task_Import_Template.xlsx');
    addToast?.('Sample Excel template downloaded!', 'success');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const XLSX = await loadXlsxLib();
        const data = new Uint8Array(evt.target.result);
        const wb = XLSX.read(data, { type: 'array', cellDates: true });
        const firstSheet = wb.SheetNames[0];
        const sheet = wb.Sheets[firstSheet];
        const rawJson = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        if (!Array.isArray(rawJson) || rawJson.length === 0) {
          addToast?.('Excel sheet is empty.', 'warning');
          setRows([]);
          return;
        }

        const parsedRows = rawJson.map((obj, idx) => {
          const mapped = {};
          Object.keys(obj).forEach((k) => {
            const nk = normalizeHeader(k);
            if (nk === 'title' || nk === 'tasktitle') mapped.title = String(obj[k] || '').trim();
            else if (nk === 'description' || nk === 'desc') mapped.description = String(obj[k] || '').trim();
            else if (nk === 'assignedto' || nk === 'assignedtoemail' || nk === 'email' || nk === 'doeremail') {
              mapped.assignedToEmail = String(obj[k] || '').trim().toLowerCase();
            } else if (nk === 'duedate' || nk === 'date') {
              mapped.dueDate = formatExcelDate(obj[k]);
            } else if (nk === 'duetime' || nk === 'time') {
              mapped.dueTime = formatExcelTime(obj[k]);
            } else if (nk === 'priority') {
              mapped.priority = String(obj[k] || 'medium').trim().toLowerCase();
            } else if (nk === 'frequency') {
              mapped.frequency = String(obj[k] || 'one_time').trim().toLowerCase().replace(/\s+/g, '_');
            } else if (nk === 'attachmentrule' || nk === 'attachment') {
              mapped.attachmentRule = String(obj[k] || 'optional').trim().toLowerCase().replace(/\s+/g, '_');
            }
          });

          const matchedUser = mapped.assignedToEmail ? userByEmail.get(mapped.assignedToEmail) : null;
          const rowObj = {
            _id: `${idx}-${Date.now()}`,
            _rowNumber: idx + 2,
            title: mapped.title || '',
            description: mapped.description || '',
            assignedToEmail: mapped.assignedToEmail || '',
            assignedTo: matchedUser?._id || matchedUser?.id || '',
            assignedToName: matchedUser?.name || '',
            dueDate: mapped.dueDate || '',
            dueTime: mapped.dueTime || '',
            priority: ['low', 'medium', 'high', 'urgent'].includes(mapped.priority) ? mapped.priority : 'medium',
            frequency: mapped.frequency || 'one_time',
            attachmentRule: ['compulsory', 'optional', 'not_required'].includes(mapped.attachmentRule) ? mapped.attachmentRule : 'optional',
          };
          rowObj.errors = validateRow(rowObj);
          return rowObj;
        });

        setRows(parsedRows);
      } catch (err) {
        addToast?.('Failed to parse Excel file. Please use the sample template.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleAssignUserOverride = (rowId, userId) => {
    const user = activeUsers.find((u) => String(u._id || u.id) === String(userId));
    setRows((prev) =>
      prev.map((r) => {
        if (r._id !== rowId) return r;
        const updated = {
          ...r,
          assignedTo: user ? (user._id || user.id) : '',
          assignedToEmail: user ? user.email : r.assignedToEmail,
          assignedToName: user ? user.name : '',
        };
        updated.errors = validateRow(updated);
        return updated;
      })
    );
  };

  const handleRemoveRow = (rowId) => {
    setRows((prev) => prev.filter((r) => r._id !== rowId));
  };

  const validRows = rows.filter((r) => r.errors.length === 0);
  const invalidCount = rows.length - validRows.length;

  const handleConfirmImport = async () => {
    if (validRows.length === 0) {
      addToast?.('No valid rows to import. Please fix highlighted errors first.', 'warning');
      return;
    }
    setIsImporting(true);
    try {
      const payload = validRows.map((r) => ({
        _rowNumber: r._rowNumber,
        title: r.title,
        description: r.description,
        assignedTo: r.assignedTo,
        assignedToEmail: r.assignedToEmail,
        dueDate: r.dueDate,
        dueTime: r.dueTime,
        priority: r.priority,
        frequency: r.frequency,
        attachmentRule: r.attachmentRule,
      }));
      const res = await importTasksFromExcel(payload);
      if (res?.success) {
        setImportResult(res.data);
        addToast?.(res.message || `Imported ${res.data?.importedCount || validRows.length} task(s) successfully!`, 'success');
        if ((res.data?.failedCount || 0) === 0) {
          setTimeout(() => {
            setRows([]);
            setFileName('');
            setImportResult(null);
            onClose();
          }, 900);
        }
      } else {
        addToast?.(res?.message || 'Failed to import tasks', 'error');
      }
    } catch (err) {
      addToast?.(err?.message || 'Error importing tasks', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  const handleResetAndClose = () => {
    setRows([]);
    setFileName('');
    setImportResult(null);
    onClose();
  };

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: 16, width: '100%', maxWidth: 1080, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 24px 48px rgba(15,23,42,0.2)' }}>
        {/* Header */}
        <div style={{ padding: '18px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: `${BRAND}18`, color: BRAND, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>Import Tasks from Excel</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>Download template, upload .xlsx / .csv, preview & validate before importing</p>
            </div>
          </div>
          <button type="button" onClick={handleResetAndClose} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: 24, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Step 1 & Step 2 Action Bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 12, background: '#f1f5f9', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Users size={16} color={BRAND} />
              <span style={{ fontSize: 12.5, color: '#334155', fontWeight: 600 }}>
                Template includes all <strong>{activeUsers.length}</strong> active company user emails
              </span>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                style={{ padding: '8px 14px', borderRadius: 8, border: `1.5px solid ${BRAND}`, background: '#ffffff', color: BRAND, fontWeight: 700, fontSize: 12.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Download size={14} />
                <span>Download Sample Template</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: BRAND, color: '#ffffff', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Upload size={14} />
                <span>{fileName ? 'Choose Another File' : 'Upload Excel / CSV'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
            </div>
          </div>

          {importResult && (
            <div style={{ padding: '12px 16px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', fontSize: 13, fontWeight: 600 }}>
              Import Complete: {importResult.importedCount} imported, {importResult.failedCount} failed.
            </div>
          )}

          {/* Preview Table */}
          {rows.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{ border: '2px dashed #cbd5e1', borderRadius: 14, padding: '44px 20px', textAlign: 'center', cursor: 'pointer', background: '#fafbfc' }}
            >
              <FileSpreadsheet size={36} color="#94a3b8" style={{ marginBottom: 10 }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: '#334155' }}>Click to select your Excel (.xlsx / .xls / .csv) file</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                Required columns: Title, Assigned To (Email), Due Date (YYYY-MM-DD)
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 99, background: '#f1f5f9', color: '#334155' }}>
                  File: {fileName} ({rows.length} rows)
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 99, background: '#dcfce7', color: '#15803d', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <CheckCircle2 size={13} /> {validRows.length} Valid
                </span>
                {invalidCount > 0 && (
                  <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 99, background: '#fee2e2', color: '#b91c1c', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <AlertTriangle size={13} /> {invalidCount} Need Fix
                  </span>
                )}
              </div>

              <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                      <th style={{ padding: '10px 12px' }}>Row</th>
                      <th style={{ padding: '10px 12px' }}>Title</th>
                      <th style={{ padding: '10px 12px' }}>Description</th>
                      <th style={{ padding: '10px 12px' }}>Assigned To</th>
                      <th style={{ padding: '10px 12px' }}>Due Date</th>
                      <th style={{ padding: '10px 12px' }}>Priority</th>
                      <th style={{ padding: '10px 12px' }}>Frequency</th>
                      <th style={{ padding: '10px 12px' }}>Attachment</th>
                      <th style={{ padding: '10px 12px' }}>Status</th>
                      <th style={{ padding: '10px 12px', textAlign: 'center' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const isValid = r.errors.length === 0;
                      return (
                        <tr key={r._id} style={{ borderBottom: '1px solid #f1f5f9', background: isValid ? '#ffffff' : '#fef2f2' }}>
                          <td style={{ padding: '9px 12px', color: '#64748b', fontWeight: 600 }}>#{r._rowNumber}</td>
                          <td style={{ padding: '9px 12px', fontWeight: 700, color: '#0f172a', minWidth: 160 }}>{r.title || '—'}</td>
                          <td style={{ padding: '9px 12px', color: '#475569', minWidth: 200, maxWidth: 260, fontSize: 12 }}>
                            {r.description || <span style={{ color: '#94a3b8' }}>—</span>}
                          </td>
                          <td style={{ padding: '9px 12px', minWidth: 200 }}>
                            {r.assignedTo ? (
                              <div>
                                <div style={{ fontWeight: 600, color: '#0f172a' }}>{r.assignedToName}</div>
                                <div style={{ fontSize: 11, color: '#64748b' }}>{r.assignedToEmail}</div>
                              </div>
                            ) : (
                              <select
                                value=""
                                onChange={(e) => handleAssignUserOverride(r._id, e.target.value)}
                                style={{ width: '100%', padding: '5px 8px', borderRadius: 6, border: '1px solid #fca5a5', fontSize: 12, background: '#fff' }}
                              >
                                <option value="">Select user ({r.assignedToEmail || 'missing'})...</option>
                                {activeUsers.map((u) => (
                                  <option key={u._id || u.id} value={u._id || u.id}>
                                    {u.name} ({u.email})
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                          <td style={{ padding: '9px 12px', color: '#334155', whiteSpace: 'nowrap' }}>
                            {r.dueDate || '—'} {r.dueTime ? `(${r.dueTime})` : ''}
                          </td>
                          <td style={{ padding: '9px 12px', textTransform: 'capitalize' }}>{r.priority}</td>
                          <td style={{ padding: '9px 12px', textTransform: 'capitalize' }}>{r.frequency.replace(/_/g, ' ')}</td>
                          <td style={{ padding: '9px 12px', textTransform: 'capitalize' }}>{r.attachmentRule.replace(/_/g, ' ')}</td>
                          <td style={{ padding: '9px 12px' }}>
                            {isValid ? (
                              <span style={{ color: '#15803d', fontWeight: 700, fontSize: 11.5 }}>Ready</span>
                            ) : (
                              <span style={{ color: '#b91c1c', fontWeight: 600, fontSize: 11.5 }}>{r.errors.join(', ')}</span>
                            )}
                          </td>
                          <td style={{ padding: '9px 12px', textAlign: 'center' }}>
                            <button type="button" onClick={() => handleRemoveRow(r._id)} title="Remove row" style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: 10, background: '#f8fafc' }}>
          <button type="button" onClick={handleResetAndClose} disabled={isImporting} style={{ padding: '8px 18px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmImport}
            disabled={isImporting || validRows.length === 0}
            style={{
              padding: '8px 20px',
              borderRadius: 8,
              border: 'none',
              background: validRows.length === 0 ? '#94a3b8' : '#16a34a',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: 13,
              cursor: isImporting || validRows.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {isImporting ? 'Importing...' : `Import ${validRows.length} Valid Task${validRows.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
};


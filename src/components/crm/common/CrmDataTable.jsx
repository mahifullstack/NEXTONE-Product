import React, { useState, useMemo } from 'react';
import { Search, ChevronLeft, ChevronRight, ArrowUpDown, Filter, Download } from 'lucide-react';

export const CrmDataTable = ({
  columns = [],
  data = [],
  searchPlaceholder = 'Search records...',
  showSearch = true,
  filterSlot = null,
  actionSlot = null,
  emptyMessage = 'No records found.',
  onExport = null,
  showExport = true,
  pageSize = 10,
  isLoading = false,
  onRowClick = null
}) => {
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortKey, setSortKey] = useState(null);
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' | 'desc'

  // Filtered and sorted data
  const processedData = useMemo(() => {
    let list = [...data];

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter(row => {
        return Object.values(row).some(val => {
          if (val === null || val === undefined) return false;
          return String(val).toLowerCase().includes(q);
        });
      });
    }

    // Sorting
    if (sortKey) {
      list.sort((a, b) => {
        let valA = a[sortKey];
        let valB = b[sortKey];
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();

        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return list;
  }, [data, search, sortKey, sortOrder]);

  // Pagination slice
  const totalPages = Math.max(1, Math.ceil(processedData.length / pageSize));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return processedData.slice(start, start + pageSize);
  }, [processedData, currentPage, pageSize]);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const handleExportCSV = () => {
    if (onExport) {
      onExport();
      return;
    }
    // Default CSV exporter
    if (!processedData.length) return;
    const keys = columns.map(c => c.key || c.accessor);
    const headers = columns.map(c => c.label || c.header);
    const rows = processedData.map(row => keys.map(k => `"${(row[k] || '').toString().replace(/"/g, '""')}"`).join(','));
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `crm_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const hasTopToolbar = showSearch || Boolean(filterSlot) || Boolean(actionSlot) || showExport;

  return (
    <div
      className="crm-data-table-container"
      style={{
        backgroundColor: '#ffffff',
        borderRadius: 12,
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        maxWidth: '100%',
        boxSizing: 'border-box',
        overflow: 'visible'
      }}
    >
      <style>{`
        .crm-table-scroll-wrapper {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          width: 100%;
        }
        @media (max-width: 640px) {
          .crm-table-toolbar {
            flex-direction: column !important;
            align-items: stretch !important;
            padding: 10px 12px !important;
            gap: 8px !important;
          }
          .crm-toolbar-search-box {
            width: 100% !important;
            min-width: 100% !important;
            flex: none !important;
          }
          .crm-toolbar-filters-box {
            width: 100% !important;
            justify-content: flex-start !important;
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch !important;
            padding-bottom: 4px !important;
            flex-wrap: nowrap !important;
            scrollbar-width: none !important;
          }
          .crm-toolbar-filters-box::-webkit-scrollbar {
            display: none !important;
          }
          .crm-table-pagination-footer {
            flex-direction: column !important;
            align-items: center !important;
            gap: 10px !important;
            padding: 10px 14px !important;
            text-align: center !important;
          }
          .crm-table-pagination-info {
            font-size: 11.5px !important;
          }
        }
      `}</style>
      {/* Top Toolbar */}
      {hasTopToolbar && (
        <div
          className="crm-table-toolbar"
          style={{
            padding: '10px 14px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            position: 'relative',
            zIndex: 50,
            width: '100%',
            maxWidth: '100%',
            boxSizing: 'border-box'
          }}
        >
          {/* Search */}
          {showSearch ? (
            <div className="crm-toolbar-search-box" style={{ position: 'relative', flex: '1 1 200px', minWidth: 160, maxWidth: '100%' }}>
              <Search
                size={15}
                color="#94a3b8"
                style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                style={{
                  width: '100%',
                  padding: '7px 10px 7px 32px',
                  borderRadius: 7,
                  border: '1.5px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  fontSize: 12,
                  outline: 'none',
                  color: '#0f172a',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = '#2E6FA0'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#cbd5e1'}
              />
            </div>
          ) : null}

          {/* Custom Filters Slot & Action Buttons */}
          <div className="crm-toolbar-filters-box" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', maxWidth: '100%' }}>
            {filterSlot}

          {/* Export CSV button */}
          {showExport && (
            <button
              type="button"
              onClick={handleExportCSV}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 7,
                backgroundColor: '#ffffff',
                border: '1.5px solid #cbd5e1',
                fontSize: 12,
                fontWeight: 600,
                color: '#475569',
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
              title="Export filtered records to CSV"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
          )}

          {actionSlot}
        </div>
      </div>
    )}

      {/* Table Container */}
      <div className="crm-table-scroll-wrapper" style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', width: '100%' }}>
        <table style={{ width: '100%', minWidth: Math.max(750, columns.length * 115), borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  style={{
                    padding: '11px 14px',
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#64748b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    cursor: col.sortable !== false ? 'pointer' : 'default',
                    textAlign: col.align || 'left',
                    width: col.width || 'auto',
                    minWidth: col.minWidth || 'auto',
                    whiteSpace: 'nowrap'
                  }}
                  onClick={() => col.sortable !== false && handleSort(col.key || col.accessor)}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span>{col.label || col.header}</span>
                    {col.sortable !== false && <ArrowUpDown size={11} color="#94a3b8" />}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              // Loading Skeleton
              [...Array(5)].map((_, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  {columns.map((_, cIdx) => (
                    <td key={cIdx} style={{ padding: '14px 16px' }}>
                      <div style={{ height: 14, backgroundColor: '#e2e8f0', borderRadius: 4, width: '75%' }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : paginatedData.length === 0 ? (
              // Empty State
              <tr>
                <td colSpan={columns.length} style={{ padding: '44px 20px', textAlign: 'center' }}>
                  <Filter size={24} color="#94a3b8" style={{ margin: '0 auto 8px' }} />
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{emptyMessage}</div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                    Try modifying your search filter or clear active options.
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rIdx) => (
                <tr
                  key={row._id ? `${row._id}-${rIdx}` : (row.id ? `${row.id}-${rIdx}` : rIdx)}
                  onClick={(e) => {
                    if (!e.target.closest('button, a, input, select')) {
                      onRowClick?.(row);
                    }
                  }}
                  style={{
                    borderBottom: '1px solid #f1f5f9',
                    backgroundColor: '#ffffff',
                    cursor: onRowClick ? 'pointer' : 'default',
                    transition: 'background-color 0.1s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#ffffff'}
                >
                  {columns.map((col, cIdx) => {
                    const cellVal = row[col.key || col.accessor];
                    return (
                      <td
                        key={cIdx}
                        style={{
                          padding: '12px 14px',
                          color: '#1e293b',
                          textAlign: col.align || 'left',
                          width: col.width || 'auto',
                          minWidth: col.minWidth || 'auto'
                        }}
                      >
                        {col.render ? col.render(row, cellVal) : cellVal}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div
        className="crm-table-pagination-footer"
        style={{
          padding: '11px 18px',
          borderTop: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
          color: '#64748b'
        }}
      >
        <div className="crm-table-pagination-info">
          Showing <b>{processedData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</b> to <b>{Math.min(currentPage * pageSize, processedData.length)}</b> of <b>{processedData.length}</b> entries
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
              opacity: currentPage === 1 ? 0.5 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
              fontWeight: 600,
              color: '#475569'
            }}
          >
            <ChevronLeft size={13} />
            <span>Prev</span>
          </button>

          <span style={{ fontSize: 12, fontWeight: 700, padding: '0 6px', color: '#0f172a' }}>
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
              opacity: currentPage === totalPages ? 0.5 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
              fontWeight: 600,
              color: '#475569'
            }}
          >
            <span>Next</span>
            <ChevronRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CrmDataTable;

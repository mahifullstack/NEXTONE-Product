import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { quotationApi } from '../../../api/quotationApi.js';

export const PdfViewButton = ({ quotationId, quotationNo, variant = 'default' }) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const cleanErrorMessage = (err) => {
    let errMsg = err?.message || 'Unable to load PDF for this quotation.';
    try {
      if (typeof errMsg === 'string' && errMsg.startsWith('{')) {
        const parsed = JSON.parse(errMsg);
        errMsg = parsed.message || errMsg;
      }
    } catch {}
    return errMsg;
  };

  const handleDownloadPdf = async (e) => {
    e?.stopPropagation?.();
    if (!quotationId || isDownloading) return;

    setIsDownloading(true);
    try {
      const blob = await quotationApi.getPdfBlob(quotationId);
      const fileUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = `${quotationNo || 'Quotation'}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(fileUrl), 2000);
    } catch (err) {
      console.error('Failed to download quotation PDF:', err);
      alert(cleanErrorMessage(err));
    } finally {
      setIsDownloading(false);
    }
  };

  const isSmall = variant === 'small';

  if (isSmall) {
    return (
      <button
        type="button"
        onClick={handleDownloadPdf}
        disabled={isDownloading}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '4px 8px',
          borderRadius: 5,
          border: '1px solid #bbf7d0',
          backgroundColor: '#f0fdf4',
          color: '#16a34a',
          fontSize: 11,
          fontWeight: 600,
          cursor: isDownloading ? 'wait' : 'pointer',
          opacity: isDownloading ? 0.7 : 1,
          whiteSpace: 'nowrap',
          transition: 'all 0.15s ease'
        }}
        onMouseEnter={e => { if (!isDownloading) e.currentTarget.style.backgroundColor = '#dcfce7'; }}
        onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f0fdf4'; }}
        title={`Download ${quotationNo || 'Quotation'}.pdf`}
      >
        {isDownloading ? (
          <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} />
        ) : (
          <Download size={11} />
        )}
        <span>{isDownloading ? 'Downloading...' : 'Download PDF'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleDownloadPdf}
      disabled={isDownloading}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '7px 14px',
        borderRadius: 7,
        border: '1px solid #86efac',
        backgroundColor: '#f0fdf4',
        color: '#15803d',
        fontSize: 12,
        fontWeight: 700,
        cursor: isDownloading ? 'wait' : 'pointer',
        opacity: isDownloading ? 0.7 : 1,
        whiteSpace: 'nowrap',
        boxShadow: '0 1px 2px rgba(22,163,74,0.06)',
        transition: 'all 0.15s ease'
      }}
      onMouseEnter={e => { if (!isDownloading) e.currentTarget.style.backgroundColor = '#dcfce7'; }}
      onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#f0fdf4'; }}
      title={`Download ${quotationNo || 'Quotation'}.pdf to your computer`}
    >
      {isDownloading ? (
        <Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} />
      ) : (
        <Download size={13} color="#15803d" />
      )}
      <span>{isDownloading ? 'Downloading...' : 'Download PDF'}</span>
    </button>
  );
};

export default PdfViewButton;

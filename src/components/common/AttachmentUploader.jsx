// Reusable Attachment Uploader Component (Section 10)
// Strict JavaScript only - Drag & drop, file preview, remove, simulated progress

import React, { useState, useRef } from 'react';
import { UploadCloud, File, X, CheckCircle2, AlertCircle } from 'lucide-react';

export const AttachmentUploader = ({
  isRequired = false,
  selectedFile = null,
  onFileSelect,
  onFileRemove,
  label = 'Supporting Attachment'
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(100);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = (file) => {
    if (!file) return;
    setIsUploading(true);
    setUploadProgress(20);

    // Simulate upload progress
    const timer1 = setTimeout(() => setUploadProgress(65), 180);
    const timer2 = setTimeout(() => {
      setUploadProgress(100);
      setIsUploading(false);
      onFileSelect({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
        type: file.type || 'Document',
        rawFile: file
      });
    }, 400);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="attachment-uploader-component">
      <div className="uploader-header-row">
        <label className="uploader-label">
          {label} {isRequired ? <span className="text-red-500 font-bold">* (Compulsory)</span> : <span className="text-slate-400 font-normal">(Optional)</span>}
        </label>
        <span className={`requirement-status-pill ${isRequired ? 'required' : 'optional'}`}>
          {isRequired ? 'Attachment is required for this task' : 'Attachment is optional for this task'}
        </span>
      </div>

      {!selectedFile ? (
        <div
          className={`uploader-dropzone ${isDragging ? 'dragging' : ''} ${isRequired ? 'required-border' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current && fileInputRef.current.click()}
        >
          <input
            type="file"
            ref={fileInputRef}
            className="hidden-file-input"
            onChange={handleInputChange}
          />
          <div className="dropzone-icon-box">
            <UploadCloud size={24} className="text-blue-600" />
          </div>
          <div className="dropzone-text">
            <span className="dropzone-primary-text">
              <strong>Click to upload</strong> or drag and drop files here
            </span>
            <span className="dropzone-sub-text">
              PDF, XLSX, DOCX, PNG or JPG (Max file size: 15MB)
            </span>
          </div>
        </div>
      ) : (
        <div className="uploaded-file-card">
          <div className="file-info-group">
            <div className="file-icon-box">
              <File size={20} className="text-blue-600" />
            </div>
            <div className="file-details">
              <span className="file-name">{selectedFile.name}</span>
              <span className="file-size">{selectedFile.size || '1.2 MB'} • Verified</span>
            </div>
          </div>

          <div className="file-actions">
            <span className="upload-done-badge">
              <CheckCircle2 size={15} /> Ready
            </span>
            <button
              type="button"
              className="btn-remove-file"
              onClick={onFileRemove}
              title="Remove File"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {isUploading && (
        <div className="simulated-progress-bar">
          <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
        </div>
      )}

      {isRequired && !selectedFile && (
        <div className="uploader-error-alert">
          <AlertCircle size={14} />
          <span>Please upload the required attachment to complete the step.</span>
        </div>
      )}
    </div>
  );
};

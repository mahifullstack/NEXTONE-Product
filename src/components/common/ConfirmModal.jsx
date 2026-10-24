// Reusable Confirmation Modal & Floating Toast
// Strict JavaScript only

import React from 'react';
import { AlertCircle, CheckCircle2, XCircle, X } from 'lucide-react';

export const ConfirmModal = ({
  isOpen,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDanger = false,
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop-blur">
      <div className="modal-card-small">
        <div className="modal-header-clean">
          <div className="flex items-center gap-2">
            <div className={`modal-icon-badge ${isDanger ? 'red' : 'amber'}`}>
              <AlertCircle size={20} />
            </div>
            <h3 className="modal-title-text">{title}</h3>
          </div>
          <button type="button" className="btn-modal-close" onClick={onCancel}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body-padded">
          <p className="modal-body-text">{message}</p>
        </div>

        <div className="modal-footer-row">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            {cancelText}
          </button>
          <button
            type="button"
            className={isDanger ? 'btn-danger' : 'btn-primary-blue'}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export const Toast = ({ toast }) => {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className={`app-toast-pill ${isError ? 'toast-error' : 'toast-success'}`}>
      {isError ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
      <span>{toast.message}</span>
    </div>
  );
};

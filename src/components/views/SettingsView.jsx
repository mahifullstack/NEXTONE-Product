import React from 'react';
import { RoleMaster } from '../../pages/taskManagement/RoleMaster.jsx';

/**
 * SettingsView - Task Management Organization & Access Controls
 * Streamlined directly to RoleMaster (Department -> Designation -> Credentials & Access Permissions).
 * All legacy fixed roles and redundant matrices have been removed per user specification.
 */
export const SettingsView = () => {
  return (
    <div style={{ maxWidth: 1320, margin: '0 auto', paddingBottom: 40 }}>
      <RoleMaster embedded={false} />
    </div>
  );
};

export default SettingsView;

import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

/**
 * Props:
 *  adminOnly   – restrict to MC_ADMIN or SUPER_ADMIN
 *  civilianOnly – restrict to CIVILIAN
 */
function ProtectedRoute({ children, adminOnly, civilianOnly }) {
  const { user, authLoading } = useContext(AuthContext);

  if (authLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <span style={{ color: 'var(--text-muted)' }}>Authenticating…</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (adminOnly && user.role !== 'MC_ADMIN' && user.role !== 'SUPER_ADMIN') {
    return <Navigate to="/" />;
  }

  if (civilianOnly && user.role !== 'CIVILIAN') {
    return <Navigate to="/" />;
  }

  return children;
}

export default ProtectedRoute;

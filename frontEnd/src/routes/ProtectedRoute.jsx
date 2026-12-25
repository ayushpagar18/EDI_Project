import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

/**
 * Props:
 *  adminOnly   – restrict to MC_ADMIN or SUPER_ADMIN
 *  civilianOnly – restrict to CIVILIAN
 *  hideFromAdmins – keep a public page inaccessible to admin users
 */
function ProtectedRoute({ children, adminOnly, civilianOnly, hideFromAdmins }) {
  const { user, authLoading } = useContext(AuthContext);

  if (authLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <span style={{ color: 'var(--text-muted)' }}>Authenticating…</span>
      </div>
    );
  }

  const isAdmin = user?.role === 'MC_ADMIN' || user?.role === 'SUPER_ADMIN';

  if (hideFromAdmins && isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (!user) {
    if (hideFromAdmins) return children;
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

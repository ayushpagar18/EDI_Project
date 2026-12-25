import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import Home from './Home';
import Dashboard from '../../admin/pages/Dashboard';

function RoleHome() {
  const { user, authLoading } = useContext(AuthContext);

  if (authLoading) return null;
  if (user && (user.role === 'MC_ADMIN' || user.role === 'SUPER_ADMIN')) {
    return <Dashboard />;
  }

  return <Home />;
}

export default RoleHome;

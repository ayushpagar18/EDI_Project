import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

function AdminLayout() {
  return (
    <div className="layout-container admin-layout">
      <Navbar />
      <main className="main-content" style={{ padding: '2rem' }}>
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;

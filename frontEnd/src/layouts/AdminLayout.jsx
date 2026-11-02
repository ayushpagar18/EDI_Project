import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';

const NAV_ITEMS = [
  { to: '/admin', label: '📊 Analytics Dashboard', end: true },
  { to: '/admin/complaints', label: '🚰 Complaint Management' },
];

function AdminLayout() {
  const location = useLocation();

  const isActive = (to, end) => {
    if (end) return location.pathname === to;
    return location.pathname.startsWith(to);
  };

  return (
    <div className="layout-container admin-layout">
      <Navbar />
      <div style={{ display: 'flex', minHeight: 'calc(100vh - 64px)' }}>
        {/* Sidebar */}
        <aside
          style={{
            width: '240px',
            flexShrink: 0,
            padding: '1.5rem 1rem',
            borderRight: '1px solid var(--surface-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
            background: 'var(--surface)',
          }}
        >
          <div style={{ marginBottom: '1.25rem', padding: '0 0.5rem' }}>
            <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              ⚙️ Admin Control
            </div>
          </div>

          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              style={{
                display: 'block',
                padding: '0.65rem 0.9rem',
                borderRadius: '10px',
                fontWeight: isActive(item.to, item.end) ? 600 : 400,
                fontSize: '0.88rem',
                color: isActive(item.to, item.end) ? 'var(--primary)' : 'var(--text-muted)',
                background: isActive(item.to, item.end) ? 'rgba(14, 165, 233, 0.12)' : 'transparent',
                textDecoration: 'none',
                transition: 'all 0.18s',
                border: isActive(item.to, item.end) ? '1px solid rgba(14, 165, 233, 0.25)' : '1px solid transparent',
              }}
            >
              {item.label}
            </Link>
          ))}
        </aside>

        <main style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;

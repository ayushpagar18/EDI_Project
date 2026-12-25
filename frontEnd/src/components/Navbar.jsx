import React, { useState, useEffect, useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';

function Navbar() {
  const { user, setUser } = useContext(AuthContext);
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);

  const isAdmin = user && (user.role === 'MC_ADMIN' || user.role === 'SUPER_ADMIN');
  const isCivilian = user && user.role === 'CIVILIAN';
  const municipalCorporationName =
    typeof user?.municipalCorporationId === 'object'
      ? user.municipalCorporationId.name
      : '';

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const [notifRes, countRes] = await Promise.all([
        axios.get('http://localhost:5000/api/v1/notifications', { withCredentials: true }),
        axios.get('http://localhost:5000/api/v1/notifications/unread-count', { withCredentials: true })
      ]);
      setNotifications(notifRes.data.notifications || []);
      setUnreadCount(countRes.data.unreadCount || 0);
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    }
  };

  const markAsRead = async (id) => {
    try {
      await axios.patch(`http://localhost:5000/api/v1/notifications/${id}/read`, {}, { withCredentials: true });
      fetchNotifications();
    } catch (error) {
      console.error(error);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post('http://localhost:5000/api/v1/users/logout', {}, { withCredentials: true });
    } catch { /* ignore */ }
    setUser(null);
  };

  const isActive = (path) => location.pathname === path ? 'active' : '';

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 0, lineHeight: 1.05 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          AquaFix
        </span>
        {user && municipalCorporationName && (
          <span style={{ marginTop: '0.28rem', fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            {municipalCorporationName}
          </span>
        )}
      </Link>

      <div className="nav-links">
        <Link to="/" className={`nav-link ${isActive('/')}`}>Home</Link>
        {!isAdmin && (
          <>
            <Link to="/about" className={`nav-link ${isActive('/about')}`}>About</Link>
            <Link to="/read-more" className={`nav-link ${isActive('/read-more')}`}>Read More</Link>
          </>
        )}

        {/* Civilian nav items */}
        {(!user || isCivilian) && (
          <Link to="/complaints" className={`nav-link ${isActive('/complaints')}`}>Water Issues</Link>
        )}

        {isCivilian && (
          <>
            <Link to="/my-posts" className={`nav-link ${isActive('/my-posts')}`}>My Posts</Link>
          </>
        )}

        {isAdmin && (
          <Link to="/admin/complaints" className="nav-link">Complaint Management</Link>
        )}

        {user ? (
          <>
            {/* Notifications Bell */}
            <div style={{ position: 'relative', marginLeft: '0.5rem' }}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', position: 'relative', display: 'flex', alignItems: 'center' }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                {unreadCount > 0 && (
                  <span style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'var(--danger)', color: '#fff', fontSize: '0.7rem', fontWeight: 'bold', padding: '0.1rem 0.4rem', borderRadius: '50%' }}>
                    {unreadCount}
                  </span>
                )}
              </button>

              {showDropdown && (
                <div className="glass-panel" style={{ position: 'absolute', top: '120%', right: '0', width: '300px', maxHeight: '400px', overflowY: 'auto', padding: '1rem', borderRadius: '12px', zIndex: 1000, border: '1px solid var(--surface-border)' }}>
                  <h4 style={{ margin: '0 0 1rem 0', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.5rem', color: 'var(--primary)' }}>Notifications</h4>
                  {notifications.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center' }}>No notifications yet.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      {notifications.map(n => (
                        <div key={n._id} onClick={() => !n.isRead && markAsRead(n._id)} style={{ padding: '0.8rem', background: n.isRead ? 'transparent' : 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', cursor: 'pointer', border: '1px solid var(--surface-border)' }}>
                          <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: n.isRead ? 'normal' : 'bold', color: 'var(--text-main)' }}>{n.title}</p>
                          <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile pill */}
            <div style={{ display: 'flex', alignItems: 'center', marginLeft: '1rem', gap: '0.5rem' }}>
              <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', background: 'rgba(15,23,42,0.05)', padding: '0.3rem 0.6rem', borderRadius: '40px' }}>
                <img
                  src={user.profilePic || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.fullName || user.username || 'User')}&background=random`}
                  alt="Profile"
                  style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--primary)' }}
                />
                <span style={{ color: 'var(--text-main)', fontWeight: '600', fontSize: '0.9rem' }}>
                  {user.username || 'Profile'}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#ef4444', borderRadius: '8px', padding: '0.3rem 0.7rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
              >
                Logout
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', gap: '1rem' }}>
            <Link to="/login" className="btn btn-outline" style={{ color: 'var(--text-main)' }}>Login</Link>
            <Link to="/register" className="btn btn-primary">Register</Link>
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;

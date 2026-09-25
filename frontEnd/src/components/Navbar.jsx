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
      console.error("Failed to fetch notifications", error);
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

  const handleLogout = () => {
    setUser(null);
  };

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
        AquaFix
      </Link>
      
      <div className="nav-links">
        <Link to="/" className={`nav-link ${isActive('/')}`}>Home</Link>
        {(!user || (user.role !== 'MC_ADMIN' && user.role !== 'SUPER_ADMIN')) && (
          <Link to="/complaints" className={`nav-link ${isActive('/complaints')}`}>Issues</Link>
        )}
        <Link to="/about" className={`nav-link ${isActive('/about')}`}>About</Link>
        
        {user ? (
          <>
            {(user.role !== 'MC_ADMIN' && user.role !== 'SUPER_ADMIN') && (
              <Link to="/my-posts" className={`nav-link ${isActive('/my-posts')}`}>My Posts</Link>
            )}
            {(user.role === 'MC_ADMIN' || user.role === 'SUPER_ADMIN') && (
               <Link to="/admin" className="nav-link">Admin Dashboard</Link>
            )}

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

            <div style={{ display: 'flex', alignItems: 'center', marginLeft: '1rem' }}>
              <Link to="/profile" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none', background: 'rgba(0,0,0,0.15)', padding: '0.3rem 0.6rem', borderRadius: '40px' }}>
                <img 
                  src={user.profilePic || `https://ui-avatars.com/api/?name=${user.fullName || user.username || "User"}&background=random`} 
                  alt="Profile" 
                  style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--primary)' }} 
                />
                <span style={{ color: 'var(--text-main)', fontWeight: '600', fontSize: '0.9rem' }}>
                   {user.username || 'Profile'}
                </span>
              </Link>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', gap: '1rem' }}>
            <Link to="/login" className="btn btn-outline" style={{ color: 'var(--text-main)' }}>
              Login
            </Link>
            <Link to="/register" className="btn btn-primary">
              Register
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;

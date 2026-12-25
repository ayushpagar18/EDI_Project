import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function Profile() {
  const { user, setUser } = useContext(AuthContext);
  const [mcName, setMcName] = useState('Loading...');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMcDetails = async () => {
      const corporation = user?.municipalCorporationId;
      if (typeof corporation === 'object' && corporation !== null) {
        setMcName(corporation.city ? `${corporation.name}, ${corporation.city}` : corporation.name);
        return;
      }

      try {
        const { data } = await axios.get('http://localhost:5000/api/v1/users/mcs');
        const mcs = data.data || [];
        const match = mcs.find(mc => mc._id === corporation);
        if (match) {
          setMcName(`${match.name}, ${match.city}`);
        } else {
          setMcName('Unknown Corporation');
        }
      } catch (err) {
        setMcName('Error loading MC data');
      }
    };
    if (user?.municipalCorporationId) {
      fetchMcDetails();
    }
  }, [user]);

  const handleLogout = async () => {
      try {
          await axios.post('http://localhost:5000/api/v1/users/logout', {}, { withCredentials: true });
          setUser(null);
          localStorage.removeItem('accessToken');
          navigate('/login');
      } catch(err) {
          console.error(err);
      }
  }

  if (!user) return <div style={{textAlign: 'center', marginTop: '4rem'}}>Please log in.</div>;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', marginTop: '4rem', padding: '0 1rem' }}>
      <div className="glass-panel" style={{ padding: '3rem', width: '100%', maxWidth: '600px', textAlign: 'center' }}>
        
        <img 
          src={user.profilePic || `https://ui-avatars.com/api/?name=${user.fullName || "User"}&size=150`} 
          alt="Profile" 
          style={{ width: '150px', height: '150px', borderRadius: '50%', border: '4px solid var(--primary)', marginBottom: '1.5rem', objectFit: 'cover' }} 
        />
        
        <h2 style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '0.5rem' }}>{user.fullName}</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', marginBottom: '2rem' }}>@{user.username}</p>

        <div style={{ textAlign: 'left', background: 'var(--surface-solid)', padding: '2rem', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem', gap: '1rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Email Address</span>
            <span style={{ fontWeight: '600', color: 'var(--text-main)', wordBreak: 'break-all', textAlign: 'right' }}>{user.email}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Account Role</span>
            <span style={{ fontWeight: '600', color: 'var(--text-main)', textTransform: 'capitalize' }}>{(user.role || '').toLowerCase().replace('_', ' ')}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.75rem', gap: '1rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Municipal Corporation</span>
            <span style={{ fontWeight: '600', color: 'var(--primary)', textAlign: 'right' }}>{mcName}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--text-muted)' }}>Member Since</span>
            <span style={{ fontWeight: '600', color: 'var(--text-main)', textAlign: 'right' }}>
              {new Date(user.createdAt || Date.now()).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>
        </div>

        <button onClick={handleLogout} className="btn btn-outline" style={{ marginTop: '3rem', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.3)', width: '50%' }}>
            Sign Out
        </button>

      </div>
    </div>
  );
}

export default Profile;

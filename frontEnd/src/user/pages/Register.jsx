import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

function Register() {
  const [formData, setFormData] = useState({ 
    fullName: '', 
    email: '', 
    username: '', 
    password: '', 
    role: 'CIVILIAN',
    municipalCorporationId: ''
  });
  const [profilePic, setProfilePic] = useState(null);
  const [mcs, setMcs] = useState([]);
  const [error, setError] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [mcsLoading, setMcsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMcs = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/v1/users/mcs');
        setMcs(response.data.data);
      } catch (err) {
        console.error("Failed to fetch municipal corporations", err);
      } finally {
        setMcsLoading(false);
      }
    };
    fetchMcs();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.municipalCorporationId) {
      setError("Please select a Municipal Corporation.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = new FormData();
      Object.keys(formData).forEach(key => {
        if (formData[key]) {
          data.append(key, formData[key]);
        }
      });
      
      if (profilePic) {
        data.append('profilePic', profilePic);
      }

      // Direct API Call using Axios
      await axios.post('http://localhost:5000/api/v1/users/register', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        }
      });
      
      alert('Registration successful! Please login.');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem' }}>
      <div className="glass-panel" style={{ padding: '2rem', width: '100%', maxWidth: '500px' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--primary)' }}>Create Account</h2>
        
        {error && (
          <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', borderRadius: '8px', marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Full Name</label>
              <input type="text" className="form-control" 
                value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} required />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Username</label>
              <input type="text" className="form-control" 
                value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-control" 
              value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" className="form-control" 
              value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
          </div>

          <div className="form-group">
            <label className="form-label">Municipal Corporation</label>
            <select 
              className="form-control" 
              value={formData.municipalCorporationId} 
              onChange={e => setFormData({...formData, municipalCorporationId: e.target.value})} 
              required
              disabled={mcsLoading}
            >
              <option value="">{mcsLoading ? "Loading..." : "Select your area"}</option>
              {mcs.map((mc) => (
                <option key={mc._id} value={mc._id}>
                  {mc.name} ({mc.city})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Profile Picture</label>
            <input type="file" className="form-control" accept="image/*" style={{ background: 'transparent' }}
              onChange={e => setProfilePic(e.target.files[0])} />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
        
        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 'bold' }}>Login</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;

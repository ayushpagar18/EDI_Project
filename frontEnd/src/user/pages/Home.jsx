import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

function Home() {
  const { user } = useContext(AuthContext);
  const complaintTarget = user ? "/complaints?openForm=1" : "/login";
  const publicIssuesTarget = "/complaints";

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '4.5rem', paddingBottom: '3rem' }}>

      {/* HERO SECTION */}
      <section className="hero-wrapper">
        <div className="hero-content-left delay-1 animate-fade-in">
          <div className="badge badge-primary" style={{ width: 'fit-content' }}>
            💧 Official Municipal Water Grievance Platform
          </div>
          <h1 style={{ fontSize: '3rem', textAlign: 'left', lineHeight: '1.15' }}>
            Report. Track. Resolve.<br />
            <span style={{ color: 'var(--primary)' }}>Clean Water for Every Community.</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', lineHeight: '1.6' }}>
            AquaFix is a civic engagement platform to report, track, and resolve water supply leaks, sewage blockages, and drainage issues directly with your local municipal authority.
          </p>
        </div>

        <div className="hero-visual-card delay-2 animate-fade-in">
          <img
            src="https://images.unsplash.com/photo-1769263092692-8bdce7a125de?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MzV8fHdhdGVyJTIwbGVha3xlbnwwfHwwfHx8MA%3D%3D"
            alt="A municipal water supply pipeline"
            onError={(e) => {
              e.target.src = 'https://images.unsplash.com/photo-1567769462911-520a38352744?fm=jpg&auto=format&fit=crop&w=1000&q=80';
            }}
          />
          <div className="hero-overlay-badge">
            <div style={{ fontSize: '1.8rem' }}>🛠️</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Built for Real Municipal Workflows</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>From citizen report to verified repair, tracked end-to-end</div>
            </div>
          </div>
        </div>
      </section>

      {/* WATER PROBLEMS WE SOLVE (VISUAL GALLERY WITH IMAGES) */}
      <section className="delay-3 animate-fade-in">
        <div className="section-title-wrapper">
          <div className="badge badge-primary">Water Issues We Handle</div>
          <h2>Solving Key Water & Drainage Complaints</h2>
          <p className="section-subtitle">
            AquaFix systematically handles a wide range of civic water infrastructure challenges across residential and commercial zones.
          </p>
        </div>

        <div className="problem-grid">
          <div className="problem-card">
            <img
              src="https://images.unsplash.com/photo-1671250973481-252cca9c9c51?fm=jpg&auto=format&fit=crop&w=600&q=80"
              alt="A large water supply pipeline"
              className="problem-card-img"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1722411487131-23bb3ac91df3?fm=jpg&auto=format&fit=crop&w=600&q=80';
              }}
            />
            <div className="problem-card-body">
              <span className="badge badge-danger" style={{ width: 'fit-content' }}>High Priority</span>
              <h4>Main Pipeline Leaks & Pipe Bursts</h4>
              <p>Underground main line fractures waste clean drinking water. Prompt reporting prevents street flooding and pressure loss.</p>
            </div>
          </div>

          <div className="problem-card">
            <img
              src="https://images.unsplash.com/photo-1766162151444-353aee1ff5ed?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MzF8fG11ZGR5JTIwd2F0ZXIlMjBmcm9tJTIwdGFwfGVufDB8fDB8fHww"
              alt="A tap running with muddy water"
              className="problem-card-img"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1671250973481-252cca9c9c51?fm=jpg&auto=format&fit=crop&w=600&q=80';
              }}
            />
            <div className="problem-card-body">
              <span className="badge badge-warning" style={{ width: 'fit-content' }}>Health Alert</span>
              <h4>Water Quality & Contamination</h4>
              <p>Discoloured or muddy tap water. Citizen reports flag the affected zone for testing and line flushing.</p>
            </div>
          </div>

          <div className="problem-card">
            <img
              src="https://images.unsplash.com/photo-1774031052552-86e96d08c202?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MzZ8fHNld2FnZSUyMG92ZXJmbG93fGVufDB8fDB8fHww"
              alt="A city street flooded with standing water"
              className="problem-card-img"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1567769462911-520a38352744?fm=jpg&auto=format&fit=crop&w=600&q=80';
              }}
            />
            <div className="problem-card-body">
              <span className="badge badge-warning" style={{ width: 'fit-content' }}>Sanitation</span>
              <h4>Waterlogging</h4>
              <p>Accumulation of stagnant water in streets, roads, and public areas, causing travel disruption and health risks.</p>
            </div>
          </div>

        </div>
      </section>

      {/* GOALS / WHAT WE'RE BUILDING TOWARD */}
      <section className="stats-banner">
        <div>
          <div className="stat-number">GPS</div>
          <div className="stat-label-title">Location-Matched Reports</div>
          <div className="stat-sublabel">Duplicate complaints grouped automatically</div>
        </div>
        <div>
          <div className="stat-number">Live</div>
          <div className="stat-label-title">Status Tracking</div>
          <div className="stat-sublabel">From filed to verified closed</div>
        </div>
        <div>
          <div className="stat-number">Open</div>
          <div className="stat-label-title">Community Upvoting</div>
          <div className="stat-sublabel">Citizens help prioritize urgent issues</div>
        </div>
        <div>
          <div className="stat-number">Free</div>
          <div className="stat-label-title">For Every Citizen</div>
          <div className="stat-sublabel">No cost to report or track a complaint</div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="cta-banner">
        <h2 style={{ fontSize: '2rem' }}>Notice a Water Leak or Supply Problem in Your Area?</h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '600px' }}>
          Help save water and get a clean, reliable supply for your neighbourhood. Submit a complaint in under 2 minutes.
        </p>
        <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to={complaintTarget} className="btn btn-primary" style={{ padding: '0.8rem 1.75rem', fontSize: '1.05rem' }}>
            🚀 File a Water Complaint Now
          </Link>
          {user ? (
            <Link to="/my-posts" className="btn btn-outline" style={{ padding: '0.8rem 1.75rem', fontSize: '1.05rem' }}>
              📋 View My Reported Issues
            </Link>
          ) : (
            <Link to="/login" className="btn btn-outline" style={{ padding: '0.8rem 1.75rem', fontSize: '1.05rem' }}>
              📋 View My Reported Issues
            </Link>
          )}
          <Link to={publicIssuesTarget} className="btn btn-outline" style={{ padding: '0.8rem 1.75rem', fontSize: '1.05rem' }}>
            View Public Grievance
          </Link>
        </div>
      </section>

    </div>
  );
}

export default Home;
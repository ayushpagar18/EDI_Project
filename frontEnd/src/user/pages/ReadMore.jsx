import React from 'react';

function ReadMore() {
  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '4.5rem', padding: '2rem 0 3rem' }}>
      {/* <header className="section-title-wrapper">
        <div className="badge badge-primary">Read More</div>
        <h1 style={{ color: 'var(--text-main)', marginTop: '0.75rem' }}>How AquaFix Works</h1>
        <p className="section-subtitle">
          Learn how a water grievance moves from a citizen report to a verified resolution.
        </p>
      </header> */}

      <section>
        <div className="section-title-wrapper">
          <div className="badge badge-primary">Step-by-Step Workflow</div>
          <h2>How AquaFix Resolves Grievances</h2>
          <p className="section-subtitle">
            From complaint submission to ground repair and citizen verification, here's how the platform handles your report.
          </p>
        </div>

        <div className="card-grid">
          <div className="glass-panel complaint-card" style={{ textAlign: 'center', alignItems: 'center', padding: '2rem' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(14, 165, 233, 0.15)', border: '1px solid var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', marginBottom: '0.5rem' }}>1️⃣</div>
            <h3>Report Issue</h3>
            <p style={{ color: 'var(--text-muted)' }}>Describe the issue, upload a photo, and mark the precise location. BERT classifies the report and selects the matching image model when available.</p>
          </div>
          <div className="glass-panel complaint-card" style={{ textAlign: 'center', alignItems: 'center', padding: '2rem' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(14, 165, 233, 0.15)', border: '1px solid var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', marginBottom: '0.5rem' }}>2️⃣</div>
            <h3>Official Review</h3>
            <p style={{ color: 'var(--text-muted)' }}>Municipal ward officers receive the ticket and assign inspection personnel.</p>
          </div>
          <div className="glass-panel complaint-card" style={{ textAlign: 'center', alignItems: 'center', padding: '2rem' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(14, 165, 233, 0.15)', border: '1px solid var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', marginBottom: '0.5rem' }}>3️⃣</div>
            <h3>Ground Repair</h3>
            <p style={{ color: 'var(--text-muted)' }}>Technical crews carry out pipeline maintenance, line unblocking, or repairs.</p>
          </div>
          <div className="glass-panel complaint-card" style={{ textAlign: 'center', alignItems: 'center', padding: '2rem' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(14, 165, 233, 0.15)', border: '1px solid var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', marginBottom: '0.5rem' }}>4️⃣</div>
            <h3>Verified Close</h3>
            <p style={{ color: 'var(--text-muted)' }}>Proof photos are uploaded, and the ticket closes once you confirm the fix.</p>
          </div>
        </div>
      </section>

      <section>
        <div className="section-title-wrapper">
          <div className="badge badge-primary">Example Scenarios</div>
          <h2>What Resolving an Issue Looks Like</h2>
          <p className="section-subtitle">
            Illustrative examples of the kind of outcome AquaFix is designed to deliver, from report to verified fix.
          </p>
        </div>

        <div className="showcase-grid">
          <div className="glass-panel showcase-card">
            <img src="https://images.unsplash.com/photo-1671250973481-252cca9c9c51?fm=jpg&auto=format&fit=crop&w=600&q=80" alt="Underground pipeline" className="showcase-header-img" />
            <div className="showcase-content">
              <span className="badge badge-success" style={{ width: 'fit-content' }}>✅ Example</span>
              <h4>Underground Pipeline Burst</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>A citizen reports a leak with a photo and GPS pin. The ward engineer is alerted instantly, a repair crew is dispatched, and the resident gets notified once the fix is verified.</p>
            </div>
          </div>
          <div className="glass-panel showcase-card">
            <img src="https://images.unsplash.com/photo-1741997376539-a63ee600dac9?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Nnx8ZHJhaW5hZ2UlMjBibG9ja2FnZXxlbnwwfHwwfHx8MA%3D%3D" alt="Flooded street from a drainage blockage" className="showcase-header-img" />
            <div className="showcase-content">
              <span className="badge badge-success" style={{ width: 'fit-content' }}>✅ Example</span>
              <h4>Drainage Blockage</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Multiple nearby reports of the same overflowing drain are automatically grouped, helping the sanitation team prioritize the worst-affected street first.</p>
            </div>
          </div>
          <div className="glass-panel showcase-card">
            <img src="https://images.unsplash.com/photo-1538300342682-cf57afb97285?fm=jpg&auto=format&fit=crop&w=600&q=80" alt="Clean water being poured" className="showcase-header-img" />
            <div className="showcase-content">
              <span className="badge badge-success" style={{ width: 'fit-content' }}>✅ Example</span>
              <h4>Water Quality Restored</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>A muddy-water complaint is logged with severity weighted by upvotes, prompting the utility board to inspect and flush the affected supply line.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ReadMore;

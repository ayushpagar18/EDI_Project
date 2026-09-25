import React from 'react';

function About() {
  return (
    <div className="animate-fade-in" style={{ padding: '2rem', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '3.5rem' }}>

      {/* PAGE HEADER */}
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ color: 'var(--primary)', marginBottom: '1rem', fontSize: '2.5rem' }}>About AquaFix</h1>
        <p style={{ color: 'var(--text-muted)', maxWidth: '650px', margin: '0 auto', fontSize: '1.05rem' }}>
          AquaFix is a modern, transparent, and highly responsive municipal grievance redressal system, built to
          bridge the gap between citizens and municipal corporations on water supply and drainage issues.
        </p>
      </div>

      {/* WHY IT WAS BUILT / HOW IT HELPS */}
      <section>
        <div className="section-title-wrapper">
          <div className="badge badge-primary">About Our Website</div>
          <h2>Why AquaFix Was Built &amp; How It Helps</h2>
          <p className="section-subtitle">
            Every day, treated water is lost to unreported main leaks, while sewage blockages create health risks
            that go unnoticed until they become a crisis. AquaFix gives citizens and water utility boards a single,
            shared channel to catch these issues early.
          </p>
        </div>

        <div className="info-highlight-grid">
          <div className="glass-panel info-card">
            <div className="info-icon">📍</div>
            <h3>Geo-Tagged Reporting</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Citizens can snap a picture, add pinpoint GPS coordinates, and submit water grievances directly from their phone or PC.
            </p>
          </div>

          <div className="glass-panel info-card">
            <div className="info-icon">⚡</div>
            <h3>Automated Dispatch</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Complaints are instantly categorised and routed to the corresponding regional municipal engineer.
            </p>
          </div>

          <div className="glass-panel info-card">
            <div className="info-icon">🔍</div>
            <h3>Live Progress Tracking</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Track a ticket in real time — from 'Filed' to 'Under Investigation', 'Repairing', and 'Closed with Verification'.
            </p>
          </div>

          <div className="glass-panel info-card">
            <div className="info-icon">👥</div>
            <h3>Community Priority</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Community members can upvote critical complaints to escalate pipeline bursts and severe water shortages.
            </p>
          </div>
        </div>
      </section>

      {/* FOR CITIZENS / FOR ADMINS */}
      <section className="glass-panel" style={{ padding: '2.5rem', borderRadius: '12px', textAlign: 'left', lineHeight: '1.6' }}>
        <h3 style={{ color: 'var(--primary)', marginBottom: '1rem' }}>For Citizens</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Citizens can easily report infrastructure issues such as pipeline leaks, drainage problems, or water
          supply interruptions. By using GPS tagging and media uploads, users provide precise, actionable data. You
          can also view issues reported by others in your municipality, upvote them to increase their priority, and
          track the status of your complaints in real time.
        </p>
        <h3 style={{ color: 'var(--primary)', marginBottom: '1rem' }}>For Municipal Corporations</h3>
        <p style={{ color: 'var(--text-muted)' }}>
          Administrators get access to an analytics dashboard that categorises and prioritises issues based on
          public feedback and severity. Admins can update the status of issues, closing the loop back to citizens
          through automated notifications.
        </p>
      </section>

      {/* FAQ */}
      <section>
        <div className="section-title-wrapper">
          <div className="badge badge-primary">Got Questions?</div>
          <h2>Frequently Asked Questions</h2>
          <p className="section-subtitle">
            Learn more about how the platform operates, who can use it, and how complaints are processed.
          </p>
        </div>

        <div className="faq-grid">
          <div className="glass-panel faq-card">
            <div className="faq-question">❓ Who can report water issues on AquaFix?</div>
            <div className="faq-answer">
              Any resident or community member who notices a water leak, drainage overflow, or supply issue in their area can file a complaint directly.
            </div>
          </div>

          <div className="glass-panel faq-card">
            <div className="faq-question">❓ Is AquaFix free to use for citizens?</div>
            <div className="faq-answer">
              Yes, AquaFix is free for citizens to report civic water grievances and track status updates.
            </div>
          </div>

          <div className="glass-panel faq-card">
            <div className="faq-question">❓ How are complaints forwarded to authorities?</div>
            <div className="faq-answer">
              Submitted grievances are automatically routed based on GPS location tags to the corresponding municipal water ward engineer's admin dashboard.
            </div>
          </div>

          <div className="glass-panel faq-card">
            <div className="faq-question">❓ How do I verify when my reported issue is fixed?</div>
            <div className="faq-answer">
              Municipal ground teams upload completion proof photos, and you'll get an alert to review and confirm the resolution.
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}

export default About;

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, CartesianGrid, Legend
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const STATUS_COLORS = {
  REPORTED: '#3b82f6',
  ASSIGNED: '#f59e0b',
  IN_PROGRESS: '#8b5cf6',
  RESOLVED: '#10b981'
};

// Small inline icon set — no extra dependency needed
const Icon = ({ name, color }) => {
  const common = { width: 20, height: 20, fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (name) {
    case 'list':
      return (<svg {...common} viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>);
    case 'clock':
      return (<svg {...common} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>);
    case 'check':
      return (<svg {...common} viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>);
    case 'timer':
      return (<svg {...common} viewBox="0 0 24 24"><line x1="10" y1="2" x2="14" y2="2" /><line x1="12" y1="14" x2="15" y2="11" /><circle cx="12" cy="14" r="8" /></svg>);
    default:
      return null;
  }
};

const StatCard = ({ to, label, value, accent, iconName }) => {
  const content = (
    <div
      className="glass-panel stat-card"
      style={{
        padding: '1.5rem',
        borderRadius: '14px',
        border: '1px solid var(--surface-border)',
        borderTop: `3px solid ${accent}`,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.9rem',
        textDecoration: 'none',
        transition: 'transform 0.18s ease, box-shadow 0.18s ease',
        cursor: to ? 'pointer' : 'default'
      }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 24px rgba(0,0,0,0.12)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          className="stat-label"
          style={{
            color: 'var(--text-muted)',
            fontSize: '0.8rem',
            fontWeight: 600,
            letterSpacing: '0.04em',
            textTransform: 'uppercase'
          }}
        >
          {label}
        </span>
        <div
          style={{
            width: '34px',
            height: '34px',
            borderRadius: '9px',
            background: `${accent}1A`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Icon name={iconName} color={accent} />
        </div>
      </div>
      <span className="stat-value" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-main)', lineHeight: 1 }}>
        {value}
      </span>
    </div>
  );

  return to ? <Link to={to} style={{ textDecoration: 'none' }}>{content}</Link> : content;
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        background: 'var(--surface-solid)',
        border: '1px solid var(--surface-border)',
        borderRadius: '10px',
        padding: '0.75rem 1rem',
        boxShadow: '0 8px 20px rgba(0,0,0,0.18)'
      }}
    >
      <p style={{ margin: 0, marginBottom: '0.4rem', fontWeight: 600, color: 'var(--text-main)', fontSize: '0.85rem' }}>{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: entry.color, display: 'inline-block' }} />
          <span>{String(entry.dataKey).replace(/_/g, ' ')}: <strong style={{ color: 'var(--text-main)' }}>{entry.value}</strong></span>
        </div>
      ))}
    </div>
  );
};

function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    resolved: 0,
    critical: 0
  });

  const [analytics, setAnalytics] = useState({
    issuesByCategory: [],
    averageResolutionTime: "0 hours",
    monthlyTrends: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [issuesRes, analyticsRes] = await Promise.all([
          axios.get('http://localhost:5000/api/v1/issues', { withCredentials: true }),
          axios.get('http://localhost:5000/api/v1/issues/analytics', { withCredentials: true })
        ]);

        const issues = issuesRes.data.issues || [];
        let pending = 0; let resolved = 0; let critical = 0;

        issues.forEach(issue => {
          if (['REPORTED', 'ASSIGNED', 'IN_PROGRESS'].includes(issue.status)) pending++;
          if (['RESOLVED'].includes(issue.status)) resolved++;
          if (issue.severityScore && issue.severityScore > 7) critical++;
        });

        setStats({ total: pending + resolved, pending, resolved, critical });

        if (analyticsRes.data) {
          setAnalytics(analyticsRes.data);
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const totalCategoryCount = analytics.issuesByCategory.reduce((sum, entry) => sum + (entry.count || 0), 0);

  return (
    <div className="animate-fade-in" style={{ padding: '1rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.6rem', fontWeight: 700 }}>Admin Analytics Dashboard</h2>
        <p style={{ margin: '0.35rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Live overview of civic issue reports, resolution performance and category breakdown.
        </p>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="glass-panel"
              style={{
                height: '110px',
                borderRadius: '14px',
                border: '1px solid var(--surface-border)',
                background: 'linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.07) 37%, rgba(255,255,255,0.03) 63%)',
                backgroundSize: '400% 100%',
                animation: 'shimmer 1.4s ease infinite'
              }}
            />
          ))}
          <style>{`@keyframes shimmer { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }`}</style>
        </div>
      ) : (
        <>
          {/* Quick Stats overview */}
          <div className="dashboard-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
            <StatCard to="/admin/complaints" label="Total Reports" value={stats.total} accent="#3b82f6" iconName="list" />
            <StatCard to="/admin/complaints?status=PENDING" label="Pending Issues" value={stats.pending} accent="#f59e0b" iconName="clock" />
            <StatCard to="/admin/complaints?status=RESOLVED" label="Resolved" value={stats.resolved} accent="#10b981" iconName="check" />
            <StatCard label="Avg. Resolution Time" value={analytics.averageResolutionTime} accent="#8b5cf6" iconName="timer" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
            {/* Chart 1: Monthly Trends */}
            <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: '14px', border: '1px solid var(--surface-border)' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h3 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.05rem', fontWeight: 600 }}>Monthly Trends</h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>By status, per month</span>
              </div>
              <div style={{ height: '300px', width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.monthlyTrends} margin={{ top: 0, right: 8, left: -20, bottom: 0 }} barCategoryGap="28%">
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.12} />
                    <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                    <Legend
                      iconType="circle"
                      wrapperStyle={{ fontSize: '0.75rem', color: 'var(--text-muted)', paddingTop: '0.75rem' }}
                      formatter={(value) => String(value).replace(/_/g, ' ')}
                    />
                    <Bar dataKey="REPORTED" stackId="a" fill={STATUS_COLORS.REPORTED} radius={[0, 0, 0, 0]} onClick={(data) => navigate(`/admin/complaints?status=REPORTED&month=${data.month}&year=${data.year}`)} style={{ cursor: 'pointer' }} />
                    <Bar dataKey="ASSIGNED" stackId="a" fill={STATUS_COLORS.ASSIGNED} radius={[0, 0, 0, 0]} onClick={(data) => navigate(`/admin/complaints?status=ASSIGNED&month=${data.month}&year=${data.year}`)} style={{ cursor: 'pointer' }} />
                    <Bar dataKey="IN_PROGRESS" stackId="a" fill={STATUS_COLORS.IN_PROGRESS} radius={[0, 0, 0, 0]} onClick={(data) => navigate(`/admin/complaints?status=IN_PROGRESS&month=${data.month}&year=${data.year}`)} style={{ cursor: 'pointer' }} />
                    <Bar dataKey="RESOLVED" stackId="a" fill={STATUS_COLORS.RESOLVED} radius={[6, 6, 0, 0]} onClick={(data) => navigate(`/admin/complaints?status=RESOLVED&month=${data.month}&year=${data.year}`)} style={{ cursor: 'pointer' }} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Issues by Category */}
            <div className="glass-panel" style={{ padding: '1.5rem', borderRadius: '14px', border: '1px solid var(--surface-border)' }}>
              <h3 style={{ margin: '0 0 1.25rem', color: 'var(--text-main)', fontSize: '1.05rem', fontWeight: 600 }}>Issues by Category</h3>
              <div style={{ height: '220px', width: '100%', position: 'relative' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.issuesByCategory.length > 0 ? analytics.issuesByCategory : [{ type: 'No Data', count: 1 }]}
                      dataKey="count"
                      nameKey="type"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={analytics.issuesByCategory.length > 1 ? 3 : 0}
                      stroke="none"
                    >
                      {(analytics.issuesByCategory.length > 0 ? analytics.issuesByCategory : [{ type: 'No Data', count: 1 }]).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={analytics.issuesByCategory.length > 0 ? COLORS[index % COLORS.length] : 'var(--surface-border)'} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                {/* Centered total label */}
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', pointerEvents: 'none' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)' }}>{totalCategoryCount}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total</div>
                </div>
              </div>

              {/* Custom legend with counts + percentages, replaces cluttered on-slice labels */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginTop: '1.25rem' }}>
                {analytics.issuesByCategory.length > 0 ? (
                  analytics.issuesByCategory.map((entry, index) => {
                    const pct = totalCategoryCount > 0 ? ((entry.count / totalCategoryCount) * 100).toFixed(0) : 0;
                    return (
                      <div key={entry.type} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-main)' }}>
                          <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: COLORS[index % COLORS.length], display: 'inline-block' }} />
                          <span>{(entry.type || '').replace(/_/g, ' ')}</span>
                        </div>
                        <span style={{ color: 'var(--text-muted)' }}>{entry.count} · {pct}%</span>
                      </div>
                    );
                  })
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No category data available yet.</span>
                )}
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '2rem', marginTop: '2rem', borderRadius: '14px', border: '1px solid var(--surface-border)' }}>
            <h3 style={{ margin: '0 0 0.5rem', color: 'var(--text-main)', fontSize: '1.05rem', fontWeight: 600 }}>Complaint Management Pipeline</h3>
            <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.9rem' }}>Use the manual dashboard tool to assign statuses and directly monitor civilian-reported network failures.</p>
            <Link to="/admin/complaints" className="btn btn-primary" style={{ marginTop: '1.25rem', display: 'inline-block' }}>
              Manage Complaints Workspace
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
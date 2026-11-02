import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useLocation } from 'react-router-dom';
import ComplaintCard from '../../components/ComplaintCard';

function ManageComplaints() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  // Parse filters from URL
  const queryParams = new URLSearchParams(location.search);
  const initialStatus = queryParams.get('status') || '';



  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [severityFilter, setSeverityFilter] = useState('');

  const fetchIssues = async () => {
    try {
      const { data } = await axios.get('http://localhost:5000/api/v1/issues', {
        withCredentials: true
      });
      setIssues(data.issues || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };



  useEffect(() => {
    fetchIssues();
  }, []);

  useEffect(() => {
    // If URL changes via dashboard clicking, update status filter accordingly
    const status = new URLSearchParams(location.search).get('status') || '';
    setStatusFilter(status);
  }, [location.search]);

  const handleStatusChange = async (issueId, newStatus) => {
    try {
      await axios.patch(`http://localhost:5000/api/v1/issues/${issueId}/status`, { status: newStatus }, {
        withCredentials: true
      });
      // Updating locally so we don't have to fully refetch immediately
      setIssues(prevIssues => prevIssues.map(issue => 
        issue._id === issueId ? { ...issue, status: newStatus } : issue
      ));
    } catch (error) {
      console.error('Failed to update status', error);
      alert('Failed to update status');
    }
  };

  // Filter Logic
  const filteredIssues = issues.filter(issue => {
    const matchesSearch = issue.summary?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.type?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter ? issue.type === typeFilter : true;

    // Status Filter Maps logical "PENDING" group
    let matchesStatus = true;
    if (statusFilter === 'PENDING') {
      matchesStatus = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS'].includes(issue.status);
    } else if (statusFilter) {
      matchesStatus = issue.status === statusFilter;
    }

    // Severity Score Filter
    let matchesSeverity = true;
    const score = issue.severityScore || 0;
    if (severityFilter === 'LOW') matchesSeverity = score <= 4;
    else if (severityFilter === 'MEDIUM') matchesSeverity = score > 4 && score <= 7;
    else if (severityFilter === 'HIGH') matchesSeverity = score > 7;

    // Month & Year Filter
    let matchesDate = true;
    const targetMonth = queryParams.get('month');
    const targetYear = queryParams.get('year');
    if (targetMonth && targetYear) {
      const issueDate = new Date(issue.createdAt);
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      if (monthNames[issueDate.getMonth()] !== targetMonth || issueDate.getFullYear().toString() !== targetYear) {
        matchesDate = false;
      }
    }

    return matchesSearch && matchesType && matchesStatus && matchesSeverity && matchesDate;
  });

  return (
    <div className="animate-fade-in" style={{ padding: '0 1rem', display: 'flex', gap: '2rem', alignItems: 'flex-start' }}>

      {/* Left Sidebar: Sticky Filters */}
      <div className="glass-panel" style={{ position: 'sticky', top: '6rem', width: '300px', flexShrink: 0, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <h3 style={{ color: 'var(--text-main)', fontSize: '1.2rem', margin: 0, paddingBottom: '0.5rem', borderBottom: '1px solid var(--surface-border)' }}>Manage Filters</h3>

        <input
          type="text"
          placeholder="Search reports..."
          className="form-control"
          style={{ width: '100%' }}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Complaint Type</label>
          <select
            className="form-control"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={{ width: '100%' }}
          >
            <option value="">All Types</option>
            <option value="PIPELINE_LEAK">Pipeline Leak</option>
            <option value="NO_WATER">No Water Supply</option>
            <option value="MUDDY_WATER">Muddy Water</option>
            <option value="DRAINAGE_LEAK">Drainage Leak</option>
            <option value="WATERLOGGING">Waterlogging</option>
            <option value="SPILLED_WATER">Spilled Water</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Status</label>
          <select
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: '100%' }}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending (Group)</option>
            <option value="REPORTED">Reported</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Severity Level</label>
          <select
            className="form-control"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            style={{ width: '100%' }}
          >
            <option value="">All Severities</option>
            <option value="LOW">Low (0-4)</option>
            <option value="MEDIUM">Medium (5-7)</option>
            <option value="HIGH">High Severity (&gt;7)</option>
          </select>
        </div>


      </div>

      {/* Main Feed Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>

        <div style={{ marginBottom: '2rem', background: 'var(--surface)', padding: '1rem 1.5rem', borderRadius: '12px', border: '1px solid var(--surface-border)' }}>
          <h2 style={{ color: 'var(--primary)', margin: 0, fontSize: '1.5rem' }}>Administrator view: Complaints</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Update complaint statuses and monitor citizen reports.</p>
        </div>

        {/* Issues List */}
        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading complaints...</div>
        ) : filteredIssues.length > 0 ? (
          <div className="feed-container">
            {filteredIssues.map((issue) => (
              <ComplaintCard 
                key={issue._id} 
                issue={{
                  _id: issue._id,
                  summary: issue.summary,
                  type: issue.type,
                  status: issue.status,
                  severityScore: issue.severityScore || 0,
                  createdAt: issue.createdAt,
                  mediaUrl: issue.mediaUrl,
                  upvotes: issue.upvotes || 0,
                  commentsCount: issue.commentsCount || 0,
                  // Owner mapping is likely missing for Issues depending purely on linked posts but we display generic if missing
                  owner: issue.createdBy,
                  location: issue.location
                }} 
                isAdmin={true}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
            No complaints found matching current filters.
          </div>
        )}
      </div>

    </div>
  );
}

export default ManageComplaints;


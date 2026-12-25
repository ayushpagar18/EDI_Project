import React, { useState, useEffect } from 'react';
import axios from 'axios';

function ComplaintCard({ issue, isAdmin = false, onStatusChange }) {
  const getStatusBadge = (status) => {
    switch(status) {
      case 'REPORTED': return <span className="badge badge-warning">Reported</span>;
      case 'ASSIGNED': return <span className="badge badge-primary">Assigned</span>;
      case 'IN_PROGRESS': return <span className="badge badge-primary">In Progress</span>;
      case 'RESOLVED': return <span className="badge badge-success">Resolved</span>;
      default: return <span className="badge">Unknown</span>;
    }
  };

  const getSeverityBadge = (score) => {
    if (score > 7) return <span className="badge badge-danger">High Severity</span>;
    if (score > 4) return <span className="badge badge-warning">Medium</span>;
    return <span className="badge badge-success">Low</span>;
  };

  const formatType = (type) => {
    const labels = {
      CONTAMINATED_WATER: 'Contaminated Water',
      PIPE_LEAKAGE: 'Pipe Leakage',
      WATERLOGGING: 'Waterlogging',
    };
    if (labels[type]) return labels[type];
    return type?.replace(/_/g, ' ') || 'Unknown';
  };

  const [upvotes, setUpvotes] = useState(issue.upvotes || 0);
  const [isUpvoted, setIsUpvoted] = useState(issue.isUpvoted || false);

  useEffect(() => {
    setUpvotes(issue.upvotes || 0);
    setIsUpvoted(issue.isUpvoted || false);
  }, [issue.upvotes, issue.isUpvoted]);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [commentsLoading, setCommentsLoading] = useState(false);

  // Timeline State
  const [showTimeline, setShowTimeline] = useState(false);
  const [timeline, setTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  // Distinguish properly between issue model and post model IDs
  const targetPostId = issue.postId || issue._id;
  const targetIssueId = issue.issueId || issue._id;

  const handleUpvote = async () => {
    if (isUpvoted) return; // Prevent double voting trivially
    setUpvotes(prev => prev + 1);
    setIsUpvoted(true);
    try {
      await axios.post(`http://localhost:5000/api/v1/posts/${targetPostId}/upvote`, {}, { withCredentials: true });
    } catch (err) {
      setUpvotes(prev => prev - 1);
      setIsUpvoted(false);
      console.error(err);
    }
  };

  const toggleComments = async () => {
    const willShow = !showComments;
    setShowComments(willShow);
    if (willShow) {
      fetchComments();
    }
  };

  const fetchComments = async () => {
    setCommentsLoading(true);
    try {
      const { data } = await axios.get(`http://localhost:5000/api/v1/posts/${targetPostId}/comments`, { withCredentials: true });
      setComments(data.comments || []);
    } catch (err) {
      console.error("Failed to load comments", err);
    } finally {
      setCommentsLoading(false);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await axios.post(`http://localhost:5000/api/v1/posts/${targetPostId}/comment`, { content: newComment }, { withCredentials: true });
      setNewComment("");
      fetchComments(); // Refetch to show the new comment cleanly
    } catch (err) {
      console.error("Failed to comment", err);
    }
  };

  const toggleTimeline = () => {
    const willShow = !showTimeline;
    setShowTimeline(willShow);
    if (willShow) fetchTimeline();
  };

  const fetchTimeline = async () => {
    setTimelineLoading(true);
    try {
      const { data } = await axios.get(`http://localhost:5000/api/v1/issues/${targetIssueId}/timeline`, { withCredentials: true });
      setTimeline(data || []);
    } catch (err) {
      console.error("Failed to load timeline", err);
    } finally {
      setTimelineLoading(false);
    }
  };

  return (
    <div className="glass-panel complaint-card animate-fade-in" style={{ padding: '0', overflow: 'hidden' }}>
      
      {/* Social Media Header / Reporter Info could go here in future */}
      <div style={{ padding: '1.5rem 1.5rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '0.25rem', color: 'var(--text-main)' }}>{formatType(issue.type)}</h3>
          {isAdmin && (
            <span className="badge badge-primary" style={{ marginBottom: '0.35rem', display: 'inline-block' }}>
              {issue.complaintCount ?? 0} linked complaint{(issue.complaintCount ?? 0) === 1 ? '' : 's'}
            </span>
          )}
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>
            Posted by <span style={{ fontWeight: '600', color: 'var(--primary)' }}>{issue.owner?.fullName || issue.owner?.username || 'Anonymous'}</span>
          </span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {new Date(issue.createdAt || Date.now()).toLocaleString({}, { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
          {issue.location && issue.location.latitude && issue.location.longitude && (
            <span style={{ fontSize: '0.8rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.4rem' }}>
              📍 {Number(issue.location.latitude).toFixed(4)}, {Number(issue.location.longitude).toFixed(4)}
              <a 
                href={`https://www.google.com/maps?q=${issue.location.latitude},${issue.location.longitude}`} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ color: 'var(--primary)', textDecoration: 'underline', marginLeft: '0.5rem' }}
              >
                View Map
              </a>
            </span>
          )}
        </div>
        {isAdmin ? (
          <select 
            value={issue.status} 
            onChange={(e) => onStatusChange(issue._id, e.target.value)}
            style={{ 
              padding: '0.4rem 0.8rem', 
              borderRadius: '20px', 
              background: 'var(--surface-solid)', 
              color: 'var(--text-main)', 
              border: '1px solid var(--primary)', 
              cursor: 'pointer',
              fontWeight: '600'
            }}
          >
            <option value="REPORTED">Reported</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        ) : (
          getStatusBadge(issue.status)
        )}
      </div>

      {/* Hero Image */}
      {issue.mediaUrl && (
        <div style={{ width: '100%', maxHeight: '500px', backgroundColor: '#f1f5f9', borderTop: '1px solid var(--surface-border)', borderBottom: '1px solid var(--surface-border)' }}>
          <img 
            src={issue.mediaUrl.replace(/\/v\d+\//, '/v999999/')} 
            alt="Complaint Evidence" 
            style={{ width: '100%', maxHeight: '500px', objectFit: 'contain', display: 'block' }} 
            onError={(e) => { e.target.style.display = 'none'; }}
          />
        </div>
      )}

      {/* Description Body (Moved below image) */}
      <div style={{ padding: '1.25rem 1.5rem 0' }}>
        <p style={{ color: 'var(--text-main)', fontSize: '1.05rem', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
          {issue.summary}
        </p>
      </div>

      {/* Footer / Interactive Data */}
      <div style={{ padding: '1.25rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          
          {/* Upvote Button/Display */}
          <button 
            onClick={isAdmin ? undefined : handleUpvote}
            style={{ 
              background: 'transparent', border: 'none', color: isUpvoted ? 'var(--primary)' : 'var(--text-muted)', 
              display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: isAdmin ? 'default' : 'pointer', fontSize: '1rem', fontWeight: '600'
            }}
            disabled={isAdmin}
          >
            <span style={{ fontSize: '1.2rem' }}>{isUpvoted ? '▲' : '△'}</span> {upvotes}
          </button>

          {/* Comment Toggle Button/Display */}
          <button 
            onClick={isAdmin ? undefined : toggleComments}
            style={{ 
              background: 'transparent', border: 'none', color: 'var(--text-muted)', 
              display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: isAdmin ? 'default' : 'pointer', fontSize: '1rem', fontWeight: '600'
            }}
            disabled={isAdmin}
          >
            <span style={{ fontSize: '1.2rem' }}>💬</span> {issue.commentsCount || 0}
          </button>

          {/* Timeline Toggle */}
          {isAdmin && (
            <button 
              onClick={toggleTimeline}
              style={{ 
                background: 'transparent', border: 'none', color: showTimeline ? 'var(--primary)' : 'var(--text-muted)', 
                display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '1rem', fontWeight: '600', marginLeft: '0.5rem'
              }}
            >
              <span style={{ fontSize: '1.2rem' }}>🕒</span> History
            </button>
          )}

        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {isAdmin && getSeverityBadge(issue.severityScore)}
        </div>
      </div>

      {/* Expandable Timeline Section */}
      {showTimeline && (
        <div style={{ background: 'var(--surface)', padding: '1.5rem', borderTop: '1px solid var(--surface-border)' }}>
          <h4 style={{ margin: 0, marginBottom: '1.5rem', color: 'var(--text-main)', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            🕒 Issue Lifecycle Timeline
          </h4>
          
          {timelineLoading ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading timeline...</p>
          ) : timeline.length > 0 ? (
            <div style={{ position: 'relative', paddingLeft: '1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Vertical line mapping */}
              <div style={{ position: 'absolute', top: '0', bottom: '0', left: '16px', width: '2px', background: 'var(--surface-border)', zIndex: 0 }}></div>
              
              {timeline.map((log, idx) => (
                <div key={log._id} style={{ position: 'relative', zIndex: 1, display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{ 
                    width: '14px', height: '14px', borderRadius: '50%', flexShrink: 0, marginTop: '5px',
                    background: log.status === 'REPORTED' ? 'var(--warning)' : log.status === 'RESOLVED' ? 'var(--success)' : 'var(--primary)',
                    boxShadow: '0 0 0 4px var(--surface)'
                  }}></div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.2rem' }}>
                      <span style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--text-main)' }}>{log.status}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                         {new Date(log.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </div>
                    {log.changedBy && (
                      <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--primary)', fontWeight: '600' }}>
                        By: {log.changedBy.fullName || log.changedBy.username || "Admin"}
                      </span>
                    )}
                    {log.note && (
                      <p style={{ margin: '0.4rem 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        "{log.note}"
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No history found.</p>
          )}
        </div>
      )}

      {/* Expandable Comments Section */}
      {showComments && (
        <div style={{ background: 'var(--surface-solid)', padding: '1rem 1.5rem', borderTop: '1px solid var(--surface-border)' }}>
          <form onSubmit={submitComment} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <input 
              type="text" 
              className="form-control" 
              placeholder="Add a comment..." 
              value={newComment} 
              onChange={(e) => setNewComment(e.target.value)} 
              style={{ flex: 1, padding: '0.5rem 1rem' }} 
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem' }}>Post</button>
          </form>

          {commentsLoading ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Loading comments...</p>
          ) : comments.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {comments.map((c) => (
                <div key={c._id} style={{ display: 'flex', flexDirection: 'column', padding: '0.75rem', background: 'rgba(15,23,42,0.04)', borderRadius: '8px' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--primary)', marginBottom: '0.25rem' }}>
                    {c.userId?.fullName || 'Anonymous User'}
                  </span>
                  <span style={{ fontSize: '0.95rem', color: 'var(--text-main)', wordBreak: 'break-word' }}>
                    {c.content}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No comments yet. Be the first!</p>
          )}
        </div>
      )}
    </div>
  );
}

export default ComplaintCard;

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ComplaintCard from '../../components/ComplaintCard';
import Modal from '../../components/Modal';
import { Link } from 'react-router-dom';

function MyPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState(null);

  useEffect(() => {
    const fetchMyPosts = async () => {
      try {
        const { data } = await axios.get('http://localhost:5000/api/v1/users/my-posts', {
          withCredentials: true
        });
        setPosts(data.posts || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchMyPosts();
  }, []);

  return (
    <div className="animate-fade-in" style={{ padding: '0 1rem' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ color: 'var(--primary)' }}>My Posted Issues</h2>
        <Link to="/complaints" className="btn btn-outline">
          Back to Public Feed
        </Link>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading your history...</div>
      ) : posts.length > 0 ? (
        <div className="card-grid">
          {posts.map((post) => (
        <div
          key={post._id}
          role="button"
          tabIndex={0}
          onClick={() => setSelectedPost(post)}
          onKeyDown={(event) => event.key === 'Enter' && setSelectedPost(post)}
          style={{ cursor: 'pointer' }}
        >
          <ComplaintCard issue={{
                _id: post._id,
            postId: post._id,
            issueId: post.issueId,
                summary: post.description,
                type: post.type,
                status: post.status || 'REPORTED',
                severityScore: post.severityScore || 5, // Fallbacks because post model returns raw stats
                createdAt: post.createdAt,
                upvotes: post.upvotes,
                isUpvoted: post.isUpvoted,
                commentsCount: post.commentsCount,
            owner: post.owner,
            location: post.location,
            mediaUrl: post.mediaUrl
          }} />
        </div>
          ))}
        </div>
      ) : (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📋</div>
          <p>You have not posted any complaints yet.</p>
          <Link to="/complaints" className="btn btn-primary" style={{ marginTop: '1.5rem' }}>
            Go to Complaints Feed
          </Link>
        </div>
      )}

      {selectedPost && (
        <Modal onClose={() => setSelectedPost(null)}>
          <div style={{ overflowY: 'auto', width: '100%' }}>
            <h2 style={{ color: 'var(--primary)', marginBottom: '1rem' }}>
              {selectedPost.type?.replace(/_/g, ' ') || 'Complaint Details'}
            </h2>
            {selectedPost.mediaUrl && (
              <img
                src={selectedPost.mediaUrl}
                alt="Complaint evidence"
                style={{ width: '100%', maxHeight: '300px', objectFit: 'contain', borderRadius: '10px', border: '1px solid var(--surface-border)', marginBottom: '1rem' }}
              />
            )}
            <p style={{ lineHeight: 1.6, whiteSpace: 'pre-wrap', marginBottom: '1rem' }}>{selectedPost.description}</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
              <div className="glass-panel" style={{ padding: '0.75rem' }}><strong>Status</strong><br />{selectedPost.status || 'REPORTED'}</div>
              <div className="glass-panel" style={{ padding: '0.75rem' }}><strong>Category</strong><br />{selectedPost.type?.replace(/_/g, ' ')}</div>
              <div className="glass-panel" style={{ padding: '0.75rem' }}><strong>Submitted</strong><br />{new Date(selectedPost.createdAt).toLocaleString()}</div>
              {selectedPost.location?.latitude != null && (
                <div className="glass-panel" style={{ padding: '0.75rem' }}>
                  <strong>Location</strong><br />
                  {selectedPost.location.latitude}, {selectedPost.location.longitude}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
}

export default MyPosts;

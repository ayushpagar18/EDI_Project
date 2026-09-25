import React, { useState, useEffect } from 'react';
import axios from 'axios';
import ComplaintCard from '../../components/ComplaintCard';
import { Link } from 'react-router-dom';

function MyPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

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
            <ComplaintCard key={post._id} issue={{
                _id: post._id,
                summary: post.description,
                type: post.type,
                status: post.status || 'REPORTED',
                severityScore: post.severityScore || 5, // Fallbacks because post model returns raw stats
                createdAt: post.createdAt,
                upvotes: post.upvotes,
                isUpvoted: post.isUpvoted,
                commentsCount: post.commentsCount,
                owner: post.owner
            }} />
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

    </div>
  );
}

export default MyPosts;

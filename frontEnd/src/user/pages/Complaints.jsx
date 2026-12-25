import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useLocation } from 'react-router-dom';
import ComplaintCard from '../../components/ComplaintCard';
import Modal from '../../components/Modal';

const TYPE_OPTIONS = [
  { value: '', label: 'All', icon: '🌐' },
  { value: 'CONTAMINATED_WATER', label: 'Contaminated Water', icon: '🟤' },
  { value: 'PIPE_LEAKAGE', label: 'Pipe Leakage', icon: '💧' },
  { value: 'WATERLOGGING', label: 'Waterlogging', icon: '🌧️' },
];

const IMAGE_VERIFIABLE_LABELS = new Set([
  'contaminated_water',
  'pipe_leakage',
  'waterlogging',
]);

// Status metadata drives both the joint color on the pipeline and the pulse strip.
const STATUS_META = {
  REPORTED: { label: 'Reported', color: 'var(--text-muted)' },
  ASSIGNED: { label: 'Assigned', color: 'var(--warning, #f59e0b)' },
  IN_PROGRESS: { label: 'In Progress', color: 'var(--primary)' },
  RESOLVED: { label: 'Resolved', color: 'var(--success, #22c55e)' },
};
const STATUS_ORDER = ['REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED'];

function getUpvoteCount(upvotes) {
  if (Array.isArray(upvotes)) return upvotes.length;
  return upvotes || 0;
}

function Complaints() {
  const routeLocation = useLocation();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'top'

  const [showModal, setShowModal] = useState(false);
  const [modalKey, setModalKey] = useState(Date.now());

  const [formData, setFormData] = useState({ description: '' });
  const [media, setMedia] = useState(null);
  const [mediaPreview, setMediaPreview] = useState('');
  const [location, setLocation] = useState({ latitude: '', longitude: '' });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState(null);

  // BERT Classifier state
  const [bertResult, setBertResult] = useState(null);
  const [isClassifying, setIsClassifying] = useState(false);

  const handleOpenModal = () => {
    setFormData({ description: '' });
    setMedia(null);
    setMediaPreview('');
    setLocation({ latitude: '', longitude: '' });
    setFormError(null);
    setBertResult(null);
    setModalKey(Date.now());
    setShowModal(true);
  };

  useEffect(() => {
    if (new URLSearchParams(routeLocation.search).get('openForm') === '1') {
      handleOpenModal();
    }
  }, [routeLocation.search]);

  const classifyTextWithBERT = async (textToClassify) => {
    if (!textToClassify || textToClassify.trim().length < 5) {
      setBertResult(null);
      return;
    }
    setIsClassifying(true);
    try {
      const { data } = await axios.post(
        'http://localhost:5000/api/v1/posts/classify-text',
        { text: textToClassify },
        { withCredentials: true }
      );
      if (data.success && data.classification) {
        setBertResult(data.classification);
      }
    } catch (err) {
      console.error('BERT classification error:', err);
    } finally {
      setIsClassifying(false);
    }
  };

  // Debounced auto-classification when description changes
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.description && formData.description.trim().length >= 8) {
        classifyTextWithBERT(formData.description);
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [formData.description]);


  const handleGetLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
          setFormError(null);
        },
        (err) => setFormError("Error getting location: " + err.message)
      );
    } else {
      setFormError("Geolocation is not supported by your browser");
    }
  };

  const fetchIssues = async () => {
    try {
      const { data } = await axios.get('http://localhost:5000/api/v1/posts/feed', {
        withCredentials: true
      });
      setIssues(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  const filteredIssues = issues.filter(issue => {
    const matchesSearch = issue.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.type?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter ? issue.type === typeFilter : true;
    const matchesStatus = statusFilter ? issue.status === statusFilter : true;
    return matchesSearch && matchesType && matchesStatus;
  });

  const sortedIssues = [...filteredIssues].sort((a, b) => {
    if (sortBy === 'top') return getUpvoteCount(b.upvotes) - getUpvoteCount(a.upvotes);
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  // Real counts per status, from whatever is actually loaded — drives the pulse strip.
  const statusCounts = STATUS_ORDER.reduce((acc, key) => {
    acc[key] = issues.filter(i => (i.status || 'REPORTED') === key).length;
    return acc;
  }, {});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);

    try {
      const data = new FormData();
      data.append('description', formData.description);

      const locPayload = {
        latitude: parseFloat(location.latitude) || 0,
        longitude: parseFloat(location.longitude) || 0
      };
      data.append('location', JSON.stringify(locPayload));

      if (media) data.append('media', media);

      console.info('Frontend: Submitting complaint image for BERT-selected verification', {
        filename: media?.name,
        predictedLabel: bertResult?.predicted_label,
      });

      const { data: result } = await axios.post('http://localhost:5000/api/v1/posts/upload-post', data, {
        withCredentials: true,
      });

      alert(result.message || 'Complaint uploaded successfully');
      setShowModal(false);
      fetchIssues();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to post complaint');
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @keyframes aq-pulse {
          0%   { transform: scale(1);   opacity: 1; }
          50%  { transform: scale(1.6); opacity: 0.35; }
          100% { transform: scale(1);   opacity: 1; }
        }
        @keyframes aq-flow {
          0%   { background-position: 0 0; }
          100% { background-position: 40px 0; }
        }
        .aq-dot {
          display: inline-block; width: 8px; height: 8px; border-radius: 50%;
          animation: aq-pulse 1.8s ease-in-out infinite;
        }
        .aq-chip {
          display: inline-flex; align-items: center; gap: 0.4rem;
          padding: 0.4rem 0.85rem; border-radius: 999px; font-size: 0.82rem;
          border: 1px solid var(--surface-border); background: transparent;
          color: var(--text-muted); cursor: pointer; white-space: nowrap;
          transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
        }
        .aq-chip:hover { border-color: var(--primary); color: var(--primary); }
        .aq-pipeline { position: relative; padding-left: 2.5rem; }
        .aq-pipeline::before {
          content: ''; position: absolute; left: 0.9rem; top: 0.4rem; bottom: 0.4rem; width: 3px;
          background: linear-gradient(var(--primary), var(--surface-border));
          border-radius: 3px;
        }
        .aq-row { position: relative; margin-bottom: 0.75rem; }
        .aq-joint {
          position: absolute; left: -1.6rem; top: 1.35rem; width: 12px; height: 12px;
          border-radius: 50%; border: 3px solid var(--surface); transform: translateX(-50%);
          box-shadow: 0 0 0 2px var(--surface-border);
        }
        .aq-flowbar {
          height: 6px; border-radius: 6px; width: 100%;
          background-image: repeating-linear-gradient(45deg, var(--primary) 0, var(--primary) 8px, transparent 8px, transparent 16px);
          background-size: 40px 100%;
          animation: aq-flow 1s linear infinite;
          opacity: 0.6;
        }
      `}</style>

      <div
        className="animate-fade-in"
        style={{
          padding: '0 1rem 3rem',
          backgroundImage: 'radial-gradient(rgba(148,163,184,0.18) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        {/* Centered, compact content column */}
        <div className="complaints-layout" style={{ maxWidth: '1050px', margin: '0 auto' }}>

          {/* WARD PULSE STRIP */}
          <div
            className="glass-panel"
            style={{
              position: 'sticky', top: '5rem', zIndex: 5, marginBottom: '1.25rem',
              display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
              gap: '0.75rem', padding: '0.9rem 1.25rem', borderRadius: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span style={{ fontSize: '1.2rem' }}>🛠️</span>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '1rem' }}>Ward Pipeline</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                  live feed · {issues.length} total ticket{issues.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <Link to="/my-posts" className="btn btn-outline" style={{ fontSize: '0.85rem', padding: '0.45rem 0.9rem' }}>
                My Posts
              </Link>
              <button className="btn btn-primary" style={{ fontSize: '0.85rem', padding: '0.45rem 0.9rem' }} onClick={handleOpenModal}>
                + Open a Ticket
              </button>
            </div>
          </div>

          {/* Status counts row */}
          <div
            className="glass-panel"
            style={{
              display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center',
              padding: '0.65rem 1.25rem', borderRadius: '12px', marginBottom: '1.25rem',
            }}
          >
            {STATUS_ORDER.map((key) => (
              <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span className="aq-dot" style={{ background: STATUS_META[key].color }} />
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {STATUS_META[key].label} <strong style={{ color: 'var(--text-main)' }}>{statusCounts[key]}</strong>
                </span>
              </div>
            ))}
          </div>

          {/* CONTROL STRIP: search, type, status, sort */}
          <div
            className="aq-filter-sidebar glass-panel"
            style={{
              display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem',
              padding: '0.75rem 1rem', borderRadius: '14px', marginBottom: '1.5rem',
            }}
          >
            <div style={{ position: 'relative', flex: '1 1 100%' }}>
              <span style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.6, fontSize: '0.85rem' }}>🔍</span>
              <input
                type="text"
                placeholder="Search the ledger..."
                className="form-control"
                style={{ width: '100%', paddingLeft: '2.1rem' }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <section className="aq-filter-group" aria-labelledby="category-filter-title">
              <h3 id="category-filter-title" className="aq-filter-group-title">Water category</h3>
              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTypeFilter(opt.value)}
                  className="aq-chip"
                  style={typeFilter === opt.value ? { borderColor: 'var(--primary)', color: 'var(--primary)', background: 'rgba(14,165,233,0.1)' } : undefined}
                >
                  <span>{opt.icon}</span>{opt.label}
                </button>
              ))}
              </div>
            </section>

            <section className="aq-filter-group" aria-labelledby="status-filter-title">
              <h3 id="status-filter-title" className="aq-filter-group-title">Report status</h3>
              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {STATUS_ORDER.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(statusFilter === key ? '' : key)}
                  className="aq-chip"
                  style={statusFilter === key ? { borderColor: STATUS_META[key].color, color: STATUS_META[key].color, background: 'rgba(148,163,184,0.12)' } : undefined}
                >
                  <span className="aq-dot" style={{ animation: 'none', background: STATUS_META[key].color }} />
                  {STATUS_META[key].label}
                </button>
              ))}
              </div>
            </section>

            <div className="aq-sort-group" style={{ display: 'flex', gap: '0.25rem', fontSize: '0.8rem' }}>
              <span className="aq-filter-group-title">Sort by</span>
              <button
                type="button"
                onClick={() => setSortBy('recent')}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer', padding: '0.3rem 0.1rem',
                  color: sortBy === 'recent' ? 'var(--primary)' : 'var(--text-muted)',
                  borderBottom: sortBy === 'recent' ? '2px solid var(--primary)' : '2px solid transparent',
                  fontWeight: 600,
                }}
              >
                Latest
              </button>
              <span style={{ color: 'var(--text-muted)' }}>·</span>
              <button
                type="button"
                onClick={() => setSortBy('top')}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer', padding: '0.3rem 0.1rem',
                  color: sortBy === 'top' ? 'var(--primary)' : 'var(--text-muted)',
                  borderBottom: sortBy === 'top' ? '2px solid var(--primary)' : '2px solid transparent',
                  fontWeight: 600,
                }}
              >
                Top
              </button>
            </div>
          </div>

          {/* THE PIPELINE FEED */}
          {loading ? (
            <div style={{ margin: '3rem auto', textAlign: 'center' }}>
              <div className="aq-flowbar" style={{ marginBottom: '0.75rem' }} />
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Drawing up the latest reports…</div>
            </div>
          ) : sortedIssues.length > 0 ? (
            <div className="aq-pipeline">
              {sortedIssues.map((issue) => {
                const statusKey = issue.status || 'REPORTED';
                const meta = STATUS_META[statusKey] || STATUS_META.REPORTED;
                return (
                  <div className="aq-row" key={issue._id}>
                    <span className="aq-joint" style={{ background: meta.color }} title={meta.label} />
                    <ComplaintCard issue={{
                      _id: issue._id,
                      summary: issue.description,
                      type: issue.type,
                      status: statusKey,
                      severityScore: issue.severityScore || 5,
                      createdAt: issue.createdAt,
                      mediaUrl: issue.mediaUrl,
                      upvotes: issue.upvotes,
                      isUpvoted: issue.isUpvoted,
                      commentsCount: issue.commentsCount,
                      owner: issue.owner,
                      location: issue.location
                    }} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', borderRadius: '14px' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🪠</div>
              <div style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.25rem' }}>The pipeline's dry.</div>
              No complaints match these filters yet.
            </div>
          )}

        </div>
      </div>

      {/* Post Modal */}
      {showModal && (
        <Modal key={modalKey} onClose={() => setShowModal(false)}>
          <h3 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>Report New Issue</h3>

          {formError && (
            <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderRadius: '8px', marginBottom: '1rem' }}>
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <label className="form-label">Evidence Media</label>
                <input
                  type="file"
                  className="form-control"
                  accept="image/*"
                  style={{ background: 'transparent', padding: '0.4rem', width: '100%' }}
                  onChange={(e) => {
                    const file = e.target.files[0] || null;
                    setMedia(file);
                    setMediaPreview(file ? URL.createObjectURL(file) : '');
                  }}
                  required
                />
                {mediaPreview && (
                  <img
                    src={mediaPreview}
                    alt="Complaint upload preview"
                    style={{ width: '100%', maxHeight: '180px', objectFit: 'contain', marginTop: '0.75rem', borderRadius: '10px', border: '1px solid var(--surface-border)' }}
                  />
                )}
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0, flex: 1, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <label className="form-label" style={{ margin: 0 }}>Description</label>
                <button
                  type="button"
                  onClick={() => classifyTextWithBERT(formData.description)}
                  disabled={isClassifying || !formData.description || formData.description.length < 5}
                  className="btn btn-outline"
                  style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', border: '1px solid var(--primary)', color: 'var(--primary)' }}
                >
                  {isClassifying ? '🤖 BERT Analyzing...' : '🤖 Auto-Detect Category with BERT'}
                </button>
              </div>
              <textarea
                className="form-control"
                placeholder="Details about the issue (e.g. Yellowish muddy water flowing from tap since morning)..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                required
                style={{ flex: 1, resize: 'none', minHeight: '90px' }}
              ></textarea>
            </div>

            {/* BERT AI Classifier Result Banner */}
            {bertResult && (
              <div
                style={{
                  padding: '0.65rem 0.9rem',
                  borderRadius: '10px',
                  background: 'rgba(14, 165, 233, 0.1)',
                  border: '1px solid rgba(14, 165, 233, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justify: 'space-between',
                  gap: '0.5rem',
                  fontSize: '0.82rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.1rem' }}>🤖</span>
                  <div>
                    <span style={{ fontWeight: '700', color: 'var(--primary)' }}>
                      {bertResult.supported
                        ? `BERT Category: ${bertResult.categoryName} (${bertResult.predicted_label})`
                        : `Unsupported category: ${bertResult.predicted_label}`}
                    </span>
                    <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      Confidence: {bertResult.confidence_percentage ? bertResult.confidence_percentage : (bertResult.confidence * 100).toFixed(1)}% · Model: PyTorch BERT Forward-Pass
                    </span>
                    <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {IMAGE_VERIFIABLE_LABELS.has(bertResult.predicted_label)
                        ? 'The corresponding image model will verify this photo.'
                        : 'No image verification model is configured for this BERT category.'}
                    </span>
                  </div>
                </div>
                <span className="badge badge-success" style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>
                  Auto-Applied
                </span>
              </div>
            )}


            <div className="form-group" style={{ marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <label className="form-label" style={{ margin: 0 }}>Location Data</label>
                <button type="button" onClick={handleGetLocation} className="btn btn-outline" style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', border: '1px solid var(--primary)', color: 'var(--primary)' }}>
                  📍 Auto Fetch GPS
                </button>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input type="number" step="any" placeholder="Latitude" className="form-control" style={{ flex: 1 }} value={location.latitude} onChange={(e) => setLocation({ ...location, latitude: e.target.value })} required />
                <input type="number" step="any" placeholder="Longitude" className="form-control" style={{ flex: 1 }} value={location.longitude} onChange={(e) => setLocation({ ...location, longitude: e.target.value })} required />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: 'auto' }}>
              <button type="button" className="btn btn-outline" style={{ flex: 1, padding: '0.75rem' }} onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2, padding: '0.75rem' }} disabled={formLoading}>
                {formLoading ? 'Submitting...' : 'Submit Complaint'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

export default Complaints;
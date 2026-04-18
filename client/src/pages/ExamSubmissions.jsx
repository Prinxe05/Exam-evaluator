import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const gradeColor = { A: '#10b981', B: '#6366f1', C: '#f59e0b', D: '#f97316', F: '#ef4444' };

export default function ExamSubmissions() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date');

  useEffect(() => {
    Promise.all([
      api.get(`/exams/${examId}`),
      api.get(`/submissions/exam/${examId}`)
    ]).then(([e, s]) => {
      setExam(e.data);
      setSubmissions(s.data);
    }).catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [examId, navigate]);

  const filtered = submissions
    .filter(s =>
      s.student?.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.student?.email?.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'score') return b.percentage - a.percentage;
      if (sortBy === 'grade') return a.overallGrade?.localeCompare(b.overallGrade);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

  const avgScore = submissions.length
    ? (submissions.reduce((a, s) => a + s.percentage, 0) / submissions.length).toFixed(1)
    : 0;
  const highest = submissions.length
    ? Math.max(...submissions.map(s => s.percentage)).toFixed(1)
    : 0;
  const lowest = submissions.length
    ? Math.min(...submissions.map(s => s.percentage)).toFixed(1)
    : 0;
  const gradeDist = submissions.reduce((acc, s) => {
    acc[s.overallGrade] = (acc[s.overallGrade] || 0) + 1;
    return acc;
  }, {});

  if (loading) return <div className="loading">Loading submissions...</div>;

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <Link to="/" style={{ color: '#6366f1', textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500 }}>
          ← Back to dashboard
        </Link>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '0.5rem' }}>{exam?.title}</h1>
        <p style={{ color: '#64748b', fontSize: '0.9rem' }}>{exam?.subject} · {submissions.length} submissions</p>
      </div>

      {/* Stats */}
      <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card">
          <div className="stat-value">{submissions.length}</div>
          <div className="stat-label">Total submissions</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{avgScore}%</div>
          <div className="stat-label">Average score</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{highest}%</div>
          <div className="stat-label">Highest score</div>
        </div>
      </div>

      {/* Grade distribution */}
      {submissions.length > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '1rem' }}>Grade distribution</h2>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {['A', 'B', 'C', 'D', 'F'].map(g => (
              <div key={g} style={{
                textAlign: 'center', padding: '0.75rem 1.25rem',
                background: `${gradeColor[g]}15`, borderRadius: '10px',
                border: `1.5px solid ${gradeColor[g]}40`, minWidth: 70
              }}>
                <div style={{ fontSize: '1.3rem', fontWeight: 800, color: gradeColor[g] }}>{gradeDist[g] || 0}</div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>Grade {g}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Sort */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <input
          className="form-control"
          style={{ flex: 1, minWidth: 200 }}
          placeholder="Search by student name or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="form-control" style={{ width: 'auto' }}
          value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="date">Sort by date</option>
          <option value="score">Sort by score</option>
          <option value="grade">Sort by grade</option>
        </select>
      </div>

      {/* Submissions list */}
      {submissions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: '#94a3b8' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
          <p style={{ fontWeight: 600 }}>No submissions yet</p>
          <p style={{ fontSize: '0.875rem', marginTop: '0.3rem' }}>Students haven't submitted this exam yet.</p>
        </div>
      ) : (
        <div>
          {filtered.map((sub, i) => (
            <div key={sub._id} className="card" style={{ marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                {/* Rank */}
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: i === 0 ? '#fef9c3' : i === 1 ? '#f1f5f9' : '#fafafa',
                  border: `1.5px solid ${i === 0 ? '#fbbf24' : '#e2e8f0'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.8rem', fontWeight: 700, color: i === 0 ? '#92400e' : '#64748b'
                }}>
                  {i + 1}
                </div>

                {/* Student avatar */}
                <div style={{
                  width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
                  background: '#e0e7ff', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontWeight: 700, color: '#6366f1', fontSize: '1rem'
                }}>
                  {sub.student?.name?.[0]?.toUpperCase() || '?'}
                </div>

                {/* Student info */}
                <div style={{ flex: 1, minWidth: 150 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{sub.student?.name || 'Unknown'}</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{sub.student?.email}</div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.1rem' }}>
                    Submitted {new Date(sub.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>

                {/* Score */}
                <div style={{ textAlign: 'center', minWidth: 80 }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{sub.totalScore}/{sub.maxTotalScore}</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{sub.percentage?.toFixed(1)}%</div>
                  <div className="progress-bar" style={{ marginTop: '0.3rem', width: 80 }}>
                    <div className="progress-fill" style={{ width: `${sub.percentage}%`, background: gradeColor[sub.overallGrade] }} />
                  </div>
                </div>

                {/* Grade */}
                <div style={{
                  width: 44, height: 44, borderRadius: '10px', flexShrink: 0,
                  background: `${gradeColor[sub.overallGrade]}15`,
                  border: `2px solid ${gradeColor[sub.overallGrade]}40`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.2rem', fontWeight: 800, color: gradeColor[sub.overallGrade]
                }}>
                  {sub.overallGrade}
                </div>

                {/* Time taken */}
                <div style={{ textAlign: 'center', minWidth: 60 }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{sub.timeTaken || '—'} min</div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>time taken</div>
                </div>

                {/* View button */}
                <Link to={`/result/${sub._id}`} className="btn btn-outline"
                  style={{ fontSize: '0.82rem', padding: '0.4rem 0.9rem', flexShrink: 0 }}>
                  View details →
                </Link>
              </div>

              {/* Overall feedback preview */}
              {sub.overallFeedback && (
                <div style={{
                  marginTop: '0.75rem', padding: '0.6rem 0.9rem',
                  background: '#f8fafc', borderRadius: '8px',
                  borderLeft: `3px solid ${gradeColor[sub.overallGrade]}`,
                  fontSize: '0.82rem', color: '#475569', lineHeight: 1.5
                }}>
                  <strong>AI Feedback:</strong> {sub.overallFeedback}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

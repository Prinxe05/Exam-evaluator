import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

function ExamRow({ exam, onDelete }) {
  const [subs, setSubs] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.get(`/submissions/exam/${exam._id}`)
      .then(r => setSubs(r.data))
      .catch(() => setSubs([]));
  }, [exam._id]);

  const avgScore = subs?.length
    ? (subs.reduce((a, s) => a + s.percentage, 0) / subs.length).toFixed(1)
    : null;

  const handleDelete = async () => {
    if (!confirm('Delete this exam? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await api.delete(`/exams/${exam._id}`);
      onDelete(exam._id);
    } catch { setDeleting(false); }
  };

  return (
    <div className="card" style={{ marginBottom: '0.75rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.3rem' }}>
            <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>{exam.title}</h3>
            <span style={{
              background: exam.isPublished ? '#d1fae5' : '#f1f5f9',
              color: exam.isPublished ? '#065f46' : '#475569',
              fontSize: '0.72rem', fontWeight: 600, padding: '0.15rem 0.5rem', borderRadius: '99px'
            }}>{exam.isPublished ? 'Published' : 'Draft'}</span>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            {exam.questions?.length || 0} questions · {exam.duration} min · {exam.subject || 'No subject'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '1.5rem', flexShrink: 0 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#6366f1' }}>{subs === null ? '…' : subs.length}</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>submissions</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 700, fontSize: '1.1rem', color: '#10b981' }}>{avgScore ? `${avgScore}%` : '—'}</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>avg score</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
          <Link to={`/teacher/exam/${exam._id}/submissions`} className="btn btn-outline"
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem' }}>
            👥 Submissions
          </Link>
          <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}
            style={{ padding: '0.4rem 0.8rem', fontSize: '0.82rem' }}>
            {deleting ? '...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/exams').then(r => setExams(r.data)).finally(() => setLoading(false));
  }, []);

  const totalSubs = exams.reduce((a, e) => a, 0); // placeholder

  if (loading) return <div className="loading">Loading your dashboard...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.7rem', fontWeight: 800 }}>Welcome, {user.name.split(' ')[0]} 👋</h1>
          <p style={{ color: '#64748b', marginTop: '0.3rem' }}>Manage your exams and view student performance.</p>
        </div>
        <Link to="/teacher/create" className="btn btn-primary" style={{ padding: '0.65rem 1.5rem', fontSize: '1rem' }}>
          + Create new exam
        </Link>
      </div>

      <div className="grid-3" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-value">{exams.length}</div>
          <div className="stat-label">Total exams</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{exams.filter(e => e.isPublished).length}</div>
          <div className="stat-label">Published</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{exams.filter(e => !e.isPublished).length}</div>
          <div className="stat-label">Drafts</div>
        </div>
      </div>

      <h2 style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '1rem' }}>Your exams</h2>
      {exams.length === 0
        ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#94a3b8' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📝</div>
            <p style={{ fontWeight: 600, fontSize: '1.05rem', marginBottom: '0.5rem' }}>No exams yet</p>
            <p style={{ marginBottom: '1.5rem' }}>Create your first exam to get started.</p>
            <Link to="/teacher/create" className="btn btn-primary">Create exam</Link>
          </div>
        )
        : exams.map(e => <ExamRow key={e._id} exam={e} onDelete={id => setExams(es => es.filter(x => x._id !== id))} />)
      }
    </div>
  );
}

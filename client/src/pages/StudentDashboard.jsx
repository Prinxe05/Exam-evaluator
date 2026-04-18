import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

function ExamCard({ exam, attempted }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.2rem' }}>{exam.title}</h3>
          <span style={{ fontSize: '0.8rem', color: '#6366f1', fontWeight: 500 }}>{exam.subject || 'General'}</span>
        </div>
        {attempted && (
          <span style={{ background: '#d1fae5', color: '#065f46', fontSize: '0.75rem', fontWeight: 600, padding: '0.2rem 0.6rem', borderRadius: '99px' }}>
            ✓ Done
          </span>
        )}
      </div>
      {exam.description && <p style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: 1.5 }}>{exam.description}</p>}
      <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', color: '#94a3b8' }}>
        <span>⏱ {exam.duration} min</span>
        <span>❓ {exam.questions?.length || 0} questions</span>
        <span>👨‍🏫 {exam.teacher?.name}</span>
      </div>
      <Link
        to={attempted ? '#' : `/exam/${exam._id}`}
        className={`btn ${attempted ? 'btn-outline' : 'btn-primary'}`}
        style={{ justifyContent: 'center', pointerEvents: attempted ? 'none' : 'auto', opacity: attempted ? 0.6 : 1 }}>
        {attempted ? 'Already submitted' : 'Start exam →'}
      </Link>
    </div>
  );
}

function HistoryRow({ sub }) {
  const gradeColor = { A: '#10b981', B: '#6366f1', C: '#f59e0b', D: '#f97316', F: '#ef4444' };
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0.9rem 1.25rem', background: '#fff',
      border: '1px solid #e2e8f0', borderRadius: '10px', marginBottom: '0.6rem',
    }}>
      <div>
        <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{sub.exam?.title}</div>
        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.15rem' }}>
          {new Date(sub.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: gradeColor[sub.overallGrade] || '#64748b' }}>
            {sub.overallGrade}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Grade</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1rem', fontWeight: 600 }}>{sub.percentage?.toFixed(1)}%</div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Score</div>
        </div>
        <Link to={`/result/${sub._id}`} className="btn btn-outline" style={{ fontSize: '0.82rem', padding: '0.4rem 0.85rem' }}>
          View details
        </Link>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('exams');

  useEffect(() => {
    Promise.all([api.get('/exams'), api.get('/submissions/my')])
      .then(([e, s]) => { setExams(e.data); setHistory(s.data); })
      .finally(() => setLoading(false));
  }, []);

  const attemptedIds = new Set(history.map(s => s.exam?._id));
  const avgScore = history.length
    ? (history.reduce((a, s) => a + s.percentage, 0) / history.length).toFixed(1)
    : null;

  if (loading) return <div className="loading">Loading your dashboard...</div>;

  return (
    <div>
      {/* Welcome header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.7rem', fontWeight: 800 }}>Hello, {user.name.split(' ')[0]} 👋</h1>
        <p style={{ color: '#64748b', marginTop: '0.3rem' }}>Ready to test your knowledge today?</p>
      </div>

      {/* Stats */}
      <div className="grid-3" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-value">{exams.length}</div>
          <div className="stat-label">Available exams</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{history.length}</div>
          <div className="stat-label">Exams completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{avgScore ? `${avgScore}%` : '—'}</div>
          <div className="stat-label">Average score</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '2px solid #e2e8f0', paddingBottom: '0' }}>
        {['exams', 'history'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              padding: '0.6rem 1.2rem', fontWeight: 600, fontSize: '0.95rem',
              color: tab === t ? '#6366f1' : '#64748b',
              borderBottom: tab === t ? '2px solid #6366f1' : '2px solid transparent',
              marginBottom: '-2px', transition: 'all 0.15s',
            }}>
            {t === 'exams' ? '📝 Exams' : '📊 My History'}
          </button>
        ))}
      </div>

      {tab === 'exams' && (
        exams.length === 0
          ? <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>No exams available yet.</div>
          : <div className="grid-2">
              {exams.map(e => <ExamCard key={e._id} exam={e} attempted={attemptedIds.has(e._id)} />)}
            </div>
      )}

      {tab === 'history' && (
        history.length === 0
          ? <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>You haven't taken any exams yet.</div>
          : <div>{history.map(s => <HistoryRow key={s._id} sub={s} />)}</div>
      )}
    </div>
  );
}

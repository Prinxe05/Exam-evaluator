import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import FeedbackCard from '../components/FeedbackCard';

const gradeColor = { A: '#10b981', B: '#6366f1', C: '#f59e0b', D: '#f97316', F: '#ef4444' };
const gradeMsg = {
  A: 'Excellent work! 🎉', B: 'Great job! 👏', C: 'Good effort! 💪', D: 'Keep practising 📚', F: 'Need more work 🔄'
};

function ScoreRing({ percentage, grade }) {
  const r = 54, circ = 2 * Math.PI * r;
  const dash = (percentage / 100) * circ;
  const color = gradeColor[grade] || '#64748b';
  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
      <circle cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="10"
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform="rotate(-90 70 70)" style={{ transition: 'stroke-dasharray 0.8s ease' }} />
      <text x="70" y="62" textAnchor="middle" fontSize="22" fontWeight="800" fill={color}>{grade}</text>
      <text x="70" y="82" textAnchor="middle" fontSize="13" fill="#64748b">{percentage?.toFixed(1)}%</text>
    </svg>
  );
}

export default function ResultPage() {
  const { id } = useParams();
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/submissions/${id}`)
      .then(r => setSub(r.data))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="loading">Loading your results...</div>;
  if (!sub) return <div className="loading">Result not found.</div>;

  const color = gradeColor[sub.overallGrade] || '#64748b';
  const typeBreakdown = sub.answers.reduce((acc, a) => {
    acc[a.type] = acc[a.type] || { total: 0, earned: 0, count: 0 };
    acc[a.type].total += a.maxScore;
    acc[a.type].earned += a.score;
    acc[a.type].count++;
    return acc;
  }, {});

  const typeLabel = { short_text: 'Short Answer', long_essay: 'Essay', mcq: 'MCQ', code: 'Code' };

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      {/* Hero result card */}
      <div className="card" style={{ textAlign: 'center', marginBottom: '1.5rem', padding: '2.5rem', background: `linear-gradient(135deg, ${color}10, #fff)`, border: `1.5px solid ${color}30` }}>
        <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 500, marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {sub.exam?.title}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
          <ScoreRing percentage={sub.percentage} grade={sub.overallGrade} />
        </div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color, marginBottom: '0.25rem' }}>
          {gradeMsg[sub.overallGrade]}
        </h1>
        <p style={{ color: '#475569', marginBottom: '1.5rem', fontSize: '0.95rem', lineHeight: 1.6 }}>
          You scored <strong>{sub.totalScore}</strong> out of <strong>{sub.maxTotalScore}</strong> points
        </p>

        {/* Overall AI feedback */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', textAlign: 'left', borderLeft: `4px solid ${color}` }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
            🤖 AI Overall Assessment
          </div>
          <p style={{ fontSize: '0.95rem', color: '#334155', lineHeight: 1.7 }}>{sub.overallFeedback}</p>
        </div>
      </div>

      {/* Stat row */}
      <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card">
          <div className="stat-value">{sub.totalScore}/{sub.maxTotalScore}</div>
          <div className="stat-label">Total score</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{sub.timeTaken || '—'} min</div>
          <div className="stat-label">Time taken</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{sub.answers?.length}</div>
          <div className="stat-label">Questions answered</div>
        </div>
      </div>

      {/* Score by question type */}
      {Object.keys(typeBreakdown).length > 1 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1rem' }}>Score by question type</h2>
          {Object.entries(typeBreakdown).map(([type, data]) => {
            const pct = (data.earned / data.total) * 100;
            return (
              <div key={type} style={{ marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.3rem' }}>
                  <span style={{ fontWeight: 500 }}>{typeLabel[type] || type} ({data.count}q)</span>
                  <span style={{ color: '#64748b' }}>{data.earned}/{data.total} pts ({pct.toFixed(0)}%)</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Per-question feedback */}
      <h2 style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '1rem' }}>Question-by-question breakdown</h2>
      {sub.answers.map((answer, i) => (
        <FeedbackCard key={i} answer={answer} index={i} />
      ))}

      <div style={{ textAlign: 'center', marginTop: '2rem' }}>
        <Link to="/" className="btn btn-primary">← Back to dashboard</Link>
      </div>
    </div>
  );
}

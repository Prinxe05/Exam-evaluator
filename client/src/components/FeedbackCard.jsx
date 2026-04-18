export default function FeedbackCard({ answer, index }) {
  const pct = answer.maxScore > 0 ? (answer.score / answer.maxScore) * 100 : 0;
  const gradeColor = {
    A: '#10b981', B: '#6366f1', C: '#f59e0b', D: '#f97316', F: '#ef4444'
  }[answer.grade] || '#64748b';

  const typeLabel = {
    short_text: 'Short Answer',
    long_essay: 'Essay',
    mcq: 'Multiple Choice',
    code: 'Code',
  }[answer.type] || answer.type;

  return (
    <div className="card" style={{ marginBottom: '1rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.4rem' }}>
            <span style={{
              background: '#f1f5f9', color: '#475569',
              padding: '0.15rem 0.6rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 600
            }}>Q{index + 1}</span>
            <span style={{
              background: '#ede9fe', color: '#7c3aed',
              padding: '0.15rem 0.6rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 500
            }}>{typeLabel}</span>
          </div>
          <p style={{ fontWeight: 600, fontSize: '0.95rem', color: '#1e293b' }}>{answer.questionText}</p>
        </div>
        <div style={{ textAlign: 'center', marginLeft: '1rem', flexShrink: 0 }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: gradeColor }}>{answer.grade}</div>
          <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{answer.score}/{answer.maxScore} pts</div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="progress-bar" style={{ marginBottom: '1rem' }}>
        <div className="progress-fill" style={{ width: `${pct}%`, background: gradeColor }} />
      </div>

      {/* Student's answer */}
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', marginBottom: '0.3rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Your answer
        </div>
        <div style={{
          background: '#f8fafc', border: '1px solid #e2e8f0',
          borderRadius: '8px', padding: '0.75rem',
          fontSize: '0.9rem', color: '#334155',
          fontFamily: answer.type === 'code' ? 'monospace' : 'inherit',
          whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        }}>
          {answer.studentAnswer || <em style={{ color: '#94a3b8' }}>No answer provided</em>}
        </div>
      </div>

      {/* AI Feedback */}
      <div style={{ marginBottom: '1rem' }}>
        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748b', marginBottom: '0.3rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          AI feedback
        </div>
        <p style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.6, background: '#fafafa', padding: '0.75rem', borderRadius: '8px', borderLeft: `3px solid ${gradeColor}` }}>
          {answer.feedback}
        </p>
      </div>

      {/* Strengths & Improvements */}
      {(answer.strengths?.length > 0 || answer.improvements?.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          {answer.strengths?.length > 0 && (
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '0.75rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#15803d', marginBottom: '0.4rem' }}>✓ Strengths</div>
              {answer.strengths.map((s, i) => (
                <div key={i} style={{ fontSize: '0.82rem', color: '#166534', marginBottom: '0.2rem' }}>• {s}</div>
              ))}
            </div>
          )}
          {answer.improvements?.length > 0 && (
            <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px', padding: '0.75rem' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#c2410c', marginBottom: '0.4rem' }}>↑ Improve</div>
              {answer.improvements.map((s, i) => (
                <div key={i} style={{ fontSize: '0.82rem', color: '#9a3412', marginBottom: '0.2rem' }}>• {s}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

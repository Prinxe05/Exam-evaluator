import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

function Timer({ duration, onExpire }) {
  const [secs, setSecs] = useState(duration * 60);

  useEffect(() => {
    const t = setInterval(() => setSecs(s => {
      if (s <= 1) { clearInterval(t); onExpire(); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [onExpire]);

  const m = Math.floor(secs / 60), s = secs % 60;
  const pct = (secs / (duration * 60)) * 100;
  const urgent = secs < 120;

  return (
    <div style={{
      background: urgent ? '#fef2f2' : '#f8fafc',
      border: `1.5px solid ${urgent ? '#fca5a5' : '#e2e8f0'}`,
      borderRadius: '10px', padding: '0.75rem 1.25rem',
      display: 'flex', flexDirection: 'column', gap: '0.4rem', minWidth: 140
    }}>
      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>TIME LEFT</div>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: urgent ? '#ef4444' : '#1e293b', fontVariantNumeric: 'tabular-nums' }}>
        {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${pct}%`, background: urgent ? '#ef4444' : '#6366f1', transition: 'width 1s linear' }} />
      </div>
    </div>
  );
}

function QuestionPanel({ question, index, total, answer, onChange }) {
  const typeLabel = { short_text: 'Short Answer', long_essay: 'Essay', mcq: 'MCQ', code: 'Code' }[question.type];

  return (
    <div>
      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem' }}>
        <span style={{ background: '#6366f1', color: '#fff', width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 700 }}>
          {index + 1}
        </span>
        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>of {total}</span>
        <span style={{ background: '#ede9fe', color: '#7c3aed', fontSize: '0.75rem', fontWeight: 600, padding: '0.15rem 0.6rem', borderRadius: '99px', marginLeft: 'auto' }}>
          {typeLabel} · {question.maxScore} pts
        </span>
      </div>

      <h2 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '1.25rem', lineHeight: 1.5 }}>
        {question.questionText}
      </h2>

      {/* MCQ */}
      {question.type === 'mcq' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {question.options.map((opt, i) => (
            <button key={i} onClick={() => onChange(opt)}
              style={{
                textAlign: 'left', padding: '0.85rem 1rem', borderRadius: '10px',
                border: answer === opt ? '2px solid #6366f1' : '1.5px solid #e2e8f0',
                background: answer === opt ? '#eef2ff' : '#fff',
                cursor: 'pointer', fontSize: '0.95rem', color: answer === opt ? '#4f46e5' : '#334155',
                fontWeight: answer === opt ? 600 : 400, transition: 'all 0.15s',
                display: 'flex', alignItems: 'center', gap: '0.75rem',
              }}>
              <span style={{
                width: 22, height: 22, borderRadius: '50%', border: answer === opt ? '2px solid #6366f1' : '2px solid #cbd5e1',
                background: answer === opt ? '#6366f1' : '#fff', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {answer === opt && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff', display: 'block' }} />}
              </span>
              {opt}
            </button>
          ))}
        </div>
      )}

      {/* Short text */}
      {question.type === 'short_text' && (
        <textarea className="form-control" style={{ minHeight: 100 }}
          placeholder="Type your answer here..."
          value={answer} onChange={e => onChange(e.target.value)} />
      )}

      {/* Long essay */}
      {question.type === 'long_essay' && (
        <>
          <textarea className="form-control" style={{ minHeight: 220 }}
            placeholder="Write your detailed answer here..."
            value={answer} onChange={e => onChange(e.target.value)} />
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '0.4rem', textAlign: 'right' }}>
            {answer.trim().split(/\s+/).filter(Boolean).length} words
          </div>
        </>
      )}

      {/* Code */}
      {question.type === 'code' && (
        <>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.4rem', fontWeight: 500 }}>
            Language: <strong>{question.language || 'JavaScript'}</strong>
          </div>
          <textarea className="form-control"
            style={{ minHeight: 240, fontFamily: "'Fira Code', 'Cascadia Code', 'Courier New', monospace", fontSize: '0.9rem', background: '#1e1e2e', color: '#cdd6f4', border: '1.5px solid #313244' }}
            placeholder={`// Write your ${question.language || 'code'} here...`}
            value={answer} onChange={e => onChange(e.target.value)} spellCheck={false} />
        </>
      )}
    </div>
  );
}

export default function ExamPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [startTime] = useState(Date.now());
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/exams/${id}`)
      .then(r => {
        setExam(r.data);
        const init = {};
        r.data.questions.forEach(q => { init[q._id] = ''; });
        setAnswers(init);
      })
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    const timeTaken = Math.round((Date.now() - startTime) / 60000);
    const rawAnswers = exam.questions.map(q => ({
      questionId: q._id,
      studentAnswer: answers[q._id] || '',
    }));
    try {
      const { data } = await api.post('/submissions', { examId: id, answers: rawAnswers, timeTaken });
      navigate(`/result/${data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed. Please try again.');
      setSubmitting(false);
    }
  }, [submitting, exam, answers, id, navigate, startTime]);

  const answered = Object.values(answers).filter(a => a.trim()).length;

  if (loading) return <div className="loading">Loading exam...</div>;
  if (!exam) return null;

  const q = exam.questions[current];
  const totalQ = exam.questions.length;

  return (
    <div style={{ maxWidth: 780, margin: '0 auto' }}>
      {/* Exam header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800 }}>{exam.title}</h1>
          <p style={{ color: '#64748b', marginTop: '0.25rem', fontSize: '0.9rem' }}>
            {exam.subject} · {totalQ} questions · {answered}/{totalQ} answered
          </p>
        </div>
        <Timer duration={exam.duration} onExpire={handleSubmit} />
      </div>

      {/* Question nav dots */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {exam.questions.map((q, i) => (
          <button key={i} onClick={() => setCurrent(i)}
            style={{
              width: 34, height: 34, borderRadius: '8px', border: 'none', cursor: 'pointer',
              fontWeight: 600, fontSize: '0.82rem',
              background: current === i ? '#6366f1' : answers[q._id]?.trim() ? '#d1fae5' : '#f1f5f9',
              color: current === i ? '#fff' : answers[q._id]?.trim() ? '#065f46' : '#475569',
              transition: 'all 0.15s',
            }}>{i + 1}</button>
        ))}
      </div>

      {/* Question card */}
      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <QuestionPanel
          question={q}
          index={current}
          total={totalQ}
          answer={answers[q._id] || ''}
          onChange={val => setAnswers(a => ({ ...a, [q._id]: val }))}
        />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn btn-outline" onClick={() => setCurrent(c => c - 1)} disabled={current === 0}>
          ← Previous
        </button>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {current < totalQ - 1
            ? <button className="btn btn-primary" onClick={() => setCurrent(c => c + 1)}>Next →</button>
            : <button className="btn btn-success" onClick={handleSubmit} disabled={submitting}
                style={{ minWidth: 160, justifyContent: 'center' }}>
                {submitting ? '⏳ Evaluating with AI...' : '✓ Submit exam'}
              </button>
          }
        </div>
      </div>

      {submitting && (
        <div style={{ textAlign: 'center', marginTop: '1.5rem', padding: '1.5rem', background: '#eef2ff', borderRadius: '12px', border: '1px solid #c7d2fe' }}>
          <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>🤖</div>
          <div style={{ fontWeight: 700, color: '#4f46e5' }}>Claude AI is evaluating your answers...</div>
          <div style={{ color: '#6366f1', fontSize: '0.875rem', marginTop: '0.3rem' }}>This may take 15–30 seconds.</div>
        </div>
      )}
    </div>
  );
}

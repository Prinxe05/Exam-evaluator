import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const defaultQuestion = () => ({
  id: Date.now() + Math.random(),
  questionText: '',
  type: 'short_text',
  modelAnswer: '',
  maxScore: 10,
  options: ['', '', '', ''],
  correctOption: 0,
  language: 'javascript',
});

function QuestionEditor({ q, index, onChange, onRemove }) {
  const update = (field, val) => onChange({ ...q, [field]: val });
  const updateOption = (i, val) => {
    const opts = [...q.options];
    opts[i] = val;
    update('options', opts);
  };

  return (
    <div className="card" style={{ marginBottom: '1rem', border: '1.5px solid #e2e8f0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ background: '#6366f1', color: '#fff', width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 700 }}>
            {index + 1}
          </span>
          <select className="form-control" style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.85rem' }}
            value={q.type} onChange={e => update('type', e.target.value)}>
            <option value="short_text">Short Answer</option>
            <option value="long_essay">Long Essay</option>
            <option value="mcq">MCQ</option>
            <option value="code">Code</option>
          </select>
          {q.type === 'code' && (
            <select className="form-control" style={{ width: 'auto', padding: '0.3rem 0.6rem', fontSize: '0.85rem' }}
              value={q.language} onChange={e => update('language', e.target.value)}>
              {['javascript', 'python', 'java', 'c++', 'c', 'typescript', 'go', 'rust'].map(l => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <label style={{ fontSize: '0.8rem', color: '#64748b' }}>Max score</label>
          <input type="number" min="1" max="100"
            style={{ width: 64, padding: '0.3rem 0.5rem', border: '1.5px solid #e2e8f0', borderRadius: '6px', fontSize: '0.875rem' }}
            value={q.maxScore} onChange={e => update('maxScore', Number(e.target.value))} />
          <button onClick={onRemove} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: '1.1rem', padding: '0.2rem 0.4rem' }}>✕</button>
        </div>
      </div>

      <div className="form-group">
        <label>Question text</label>
        <textarea className="form-control" style={{ minHeight: 80 }}
          placeholder="Enter the question..."
          value={q.questionText} onChange={e => update('questionText', e.target.value)} />
      </div>

      {/* MCQ options */}
      {q.type === 'mcq' && (
        <div className="form-group">
          <label>Answer options (select correct one)</label>
          {q.options.map((opt, i) => (
            <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
              <button onClick={() => update('correctOption', i)}
                style={{
                  width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                  border: q.correctOption === i ? '2px solid #10b981' : '2px solid #cbd5e1',
                  background: q.correctOption === i ? '#10b981' : '#fff', cursor: 'pointer',
                }} />
              <input className="form-control" style={{ margin: 0 }}
                placeholder={`Option ${String.fromCharCode(65 + i)}`}
                value={opt} onChange={e => updateOption(i, e.target.value)} />
            </div>
          ))}
          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.25rem' }}>Green dot = correct answer</div>
        </div>
      )}

      {/* Model answer for AI context */}
      {q.type !== 'mcq' && (
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Model answer <span style={{ color: '#94a3b8', fontWeight: 400 }}>(helps AI grade more accurately)</span></label>
          <textarea className="form-control"
            style={{ minHeight: q.type === 'long_essay' ? 120 : 80, fontFamily: q.type === 'code' ? 'monospace' : 'inherit', fontSize: q.type === 'code' ? '0.87rem' : 'inherit' }}
            placeholder={q.type === 'code' ? '// Expected solution...' : 'Expected answer...'}
            value={q.modelAnswer} onChange={e => update('modelAnswer', e.target.value)} />
        </div>
      )}
    </div>
  );
}

export default function CreateExam() {
  const navigate = useNavigate();
  const [meta, setMeta] = useState({ title: '', description: '', subject: '', duration: 60, isPublished: false });
  const [questions, setQuestions] = useState([defaultQuestion()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateMeta = (field, val) => setMeta(m => ({ ...m, [field]: val }));
  const addQuestion = () => setQuestions(qs => [...qs, defaultQuestion()]);
  const removeQuestion = (id) => setQuestions(qs => qs.filter(q => q.id !== id));
  const updateQuestion = (id, data) => setQuestions(qs => qs.map(q => q.id === id ? { ...q, ...data } : q));

  const handleSave = async (publish = false) => {
    if (!meta.title.trim()) return setError('Exam title is required');
    if (questions.length === 0) return setError('Add at least one question');
    if (questions.some(q => !q.questionText.trim())) return setError('All questions must have text');

    setSaving(true);
    setError('');
    const payload = {
      ...meta,
      isPublished: publish,
      questions: questions.map(({ id, ...rest }) => rest),
    };
    try {
      await api.post('/exams', payload);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save exam');
      setSaving(false);
    }
  };

  const totalScore = questions.reduce((a, q) => a + q.maxScore, 0);

  return (
    <div style={{ maxWidth: 780, margin: '0 auto' }}>
      <div className="page-header">
        <h1>Create new exam</h1>
        <p>Build an exam with AI-powered evaluation for all answer types.</p>
      </div>

      {/* Exam metadata */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '1rem' }}>Exam details</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group" style={{ marginBottom: 0, gridColumn: '1/-1' }}>
            <label>Exam title *</label>
            <input className="form-control" placeholder="e.g. Midterm — Data Structures"
              value={meta.title} onChange={e => updateMeta('title', e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Subject</label>
            <input className="form-control" placeholder="e.g. Computer Science"
              value={meta.subject} onChange={e => updateMeta('subject', e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Duration (minutes)</label>
            <input className="form-control" type="number" min="5" max="300"
              value={meta.duration} onChange={e => updateMeta('duration', Number(e.target.value))} />
          </div>
          <div className="form-group" style={{ marginBottom: 0, gridColumn: '1/-1' }}>
            <label>Description</label>
            <textarea className="form-control" style={{ minHeight: 70 }}
              placeholder="Instructions or notes for students..."
              value={meta.description} onChange={e => updateMeta('description', e.target.value)} />
          </div>
        </div>
      </div>

      {/* Questions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontWeight: 700, fontSize: '1.05rem' }}>Questions ({questions.length}) · Total: {totalScore} pts</h2>
        <button className="btn btn-outline" onClick={addQuestion}>+ Add question</button>
      </div>

      {questions.map((q, i) => (
        <QuestionEditor key={q.id} q={q} index={i}
          onChange={data => updateQuestion(q.id, data)}
          onRemove={() => questions.length > 1 && removeQuestion(q.id)} />
      ))}

      {error && <div className="alert alert-error">{error}</div>}

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0' }}>
        <button className="btn btn-outline" onClick={() => navigate('/')}>Cancel</button>
        <button className="btn btn-outline" onClick={() => handleSave(false)} disabled={saving}>
          {saving ? 'Saving...' : 'Save as draft'}
        </button>
        <button className="btn btn-primary" onClick={() => handleSave(true)} disabled={saving}
          style={{ minWidth: 160, justifyContent: 'center' }}>
          {saving ? 'Publishing...' : '🚀 Publish exam'}
        </button>
      </div>
    </div>
  );
}

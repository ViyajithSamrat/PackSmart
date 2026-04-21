import { useState } from 'react';
import { createItem } from '../api/packingApi';

const CATEGORIES = [
  { value: 'clothing',    label: '👕 Clothing' },
  { value: 'toiletry',    label: '🧴 Toiletry' },
  { value: 'electronics', label: '💻 Electronics' },
  { value: 'documents',   label: '📄 Documents' },
  { value: 'misc',        label: '🎒 Misc' },
];

const PRIORITY_CONFIG = [
  { max: 3,  label: 'Low',      color: '#64748b', bg: 'rgba(100,116,139,0.15)' },
  { max: 6,  label: 'Medium',   color: '#60a5fa', bg: 'rgba(96,165,250,0.15)' },
  { max: 8,  label: 'High',     color: '#fbbf24', bg: 'rgba(251,191,36,0.15)' },
  { max: 10, label: 'Critical!', color: '#f87171', bg: 'rgba(248,113,113,0.15)' },
];

function getPriority(score) {
  return PRIORITY_CONFIG.find(c => score <= c.max) || PRIORITY_CONFIG[3];
}

function Input({ label, hint, required, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
        {label}{required && <span style={{ color: '#f87171', marginLeft: 3 }}>*</span>}
      </label>
      {children}
      {hint && <span style={{ fontSize: '0.72rem', color: '#475569' }}>{hint}</span>}
    </div>
  );
}

const inputStyle = {
  padding: '11px 14px',
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 10,
  color: '#f1f5f9',
  fontSize: '0.9rem',
  outline: 'none',
  width: '100%',
  transition: 'border-color 0.2s, background 0.2s, box-shadow 0.2s',
  fontFamily: 'inherit',
};

export default function CustomItemModal({ isOpen, onClose, onAdded }) {
  const [name,          setName]     = useState('');
  const [category,      setCat]      = useState('misc');
  const [weightKg,      setWeight]   = useState(0.5);
  const [priorityScore, setPriority] = useState(5);
  const [isEssential,   setEssential]= useState(false);
  const [submitting,    setSubmitting]= useState(false);
  const [error,         setError]    = useState('');
  const [toast,         setToast]    = useState(false);
  const [focused,       setFocused]  = useState('');

  if (!isOpen) return null;

  const pri = getPriority(priorityScore);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim())                      return setError('Item name is required.');
    if (weightKg <= 0 || weightKg > 5)     return setError('Weight must be between 0.01 and 5.0 kg.');

    setSubmitting(true); setError('');
    try {
      await createItem({ name: name.trim(), category, weight_kg: parseFloat(weightKg), priority_score: priorityScore, is_essential: isEssential });
      setToast(true);
      setTimeout(() => setToast(false), 3000);
      if (onAdded) await onAdded();
      onClose();
      setName(''); setCat('misc'); setWeight(0.5); setPriority(5); setEssential(false);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to create item');
    } finally {
      setSubmitting(false);
    }
  };

  const focusStyle = (name) => focused === name
    ? { ...inputStyle, borderColor: '#6366f1', background: 'rgba(99,102,241,0.08)', boxShadow: '0 0 0 3px rgba(99,102,241,0.12)' }
    : inputStyle;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.7)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      padding: 16,
      animation: 'fadeUp 0.2s ease both',
    }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'absolute', top: 24, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(22,101,52,0.95)', color: '#4ade80',
          border: '1px solid rgba(34,197,94,0.35)',
          borderRadius: 10, padding: '10px 20px', fontSize: '0.875rem', fontWeight: 600,
          animation: 'fadeUp 0.2s ease both', zIndex: 101, whiteSpace: 'nowrap',
        }}>
          ✓ Item added and packing list updated
        </div>
      )}

      <div style={{
        width: '100%', maxWidth: 480,
        background: 'rgba(8,8,22,0.97)',
        border: '1px solid rgba(99,102,241,0.2)',
        borderRadius: 20,
        overflow: 'hidden',
        boxShadow: '0 40px 100px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.08)',
        animation: 'fadeUp 0.25s ease both',
      }}>

        {/* Header */}
        <div style={{
          padding: '20px 24px 18px',
          background: 'rgba(99,102,241,0.07)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>
              ✚
            </div>
            <div>
              <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: '1.1rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
                Add Custom Item
              </h2>
              <p style={{ fontSize: '0.72rem', color: '#475569', marginTop: 1 }}>Runs packing immediately after adding</p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', color: '#64748b', cursor: 'pointer', fontSize: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; e.currentTarget.style.color = '#f87171'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.2)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#64748b'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>

          {/* Error */}
          {error && (
            <div style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, color: '#f87171', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>⚠</span> {error}
            </div>
          )}

          {/* Name */}
          <Input label="Item Name" required>
            <input
              type="text"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              onFocus={() => setFocused('name')}
              onBlur={() => setFocused('')}
              placeholder="e.g. Travel Guitar, Rain Jacket…"
              autoFocus
              style={focusStyle('name')}
            />
          </Input>

          {/* Category + Weight row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Input label="Category">
              <select
                value={category}
                onChange={e => setCat(e.target.value)}
                onFocus={() => setFocused('cat')}
                onBlur={() => setFocused('')}
                style={{ ...focusStyle('cat'), cursor: 'pointer' }}
              >
                {CATEGORIES.map(c => (
                  <option key={c.value} value={c.value} style={{ background: '#0f0f22' }}>{c.label}</option>
                ))}
              </select>
            </Input>

            <Input label="Weight (kg)" required>
              <input
                type="number"
                step="0.01" min="0.01" max="5.0"
                value={weightKg}
                onChange={e => { setWeight(e.target.value); setError(''); }}
                onFocus={() => setFocused('weight')}
                onBlur={() => setFocused('')}
                style={focusStyle('weight')}
              />
            </Input>
          </div>

          {/* Priority slider */}
          <Input label={`Priority Score (${priorityScore}/10)`}>
            <div style={{ position: 'relative', paddingBottom: 4 }}>
              {/* Track background */}
              <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.08)', marginBottom: 10, overflow: 'hidden', position: 'relative' }}>
                <div style={{ height: '100%', width: `${(priorityScore - 1) / 9 * 100}%`, background: `linear-gradient(90deg,#6366f1,${pri.color})`, borderRadius: 99, transition: 'width 0.2s, background 0.3s' }} />
              </div>
              <input
                type="range" min="1" max="10"
                value={priorityScore}
                onChange={e => setPriority(Number(e.target.value))}
                style={{ width: '100%', accentColor: pri.color, cursor: 'pointer', height: 20, opacity: 0, position: 'absolute', top: -2, left: 0, zIndex: 2 }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <span style={{ fontSize: '0.72rem', color: '#475569' }}>Nice to have</span>
              <span style={{ padding: '3px 12px', borderRadius: 999, background: pri.bg, color: pri.color, fontSize: '0.75rem', fontWeight: 700, border: `1px solid ${pri.color}30`, transition: 'all 0.2s' }}>
                {pri.label}
              </span>
              <span style={{ fontSize: '0.72rem', color: '#475569' }}>Must have</span>
            </div>
          </Input>

          {/* Essential toggle */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 16px',
            background: isEssential ? 'rgba(245,158,11,0.07)' : 'rgba(255,255,255,0.02)',
            border: `1px solid ${isEssential ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.07)'}`,
            borderRadius: 12,
            transition: 'all 0.25s',
            gap: 16,
          }}>
            <div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: isEssential ? '#fbbf24' : '#e2e8f0', marginBottom: 2, transition: 'color 0.2s' }}>
                🔒 Mark as Essential
              </div>
              <div style={{ fontSize: '0.72rem', color: '#475569', lineHeight: 1.5 }}>
                Essential items bypass the greedy algorithm and are always packed first.
              </div>
            </div>

            {/* Pill toggle */}
            <button
              type="button"
              onClick={() => setEssential(!isEssential)}
              style={{
                width: 48, height: 26, borderRadius: 99, flexShrink: 0,
                background: isEssential ? '#f59e0b' : 'rgba(255,255,255,0.1)',
                border: `1px solid ${isEssential ? '#f59e0b' : 'rgba(255,255,255,0.12)'}`,
                position: 'relative', cursor: 'pointer', transition: 'all 0.25s',
              }}
            >
              <span style={{
                position: 'absolute', top: 3, left: isEssential ? 24 : 3,
                width: 18, height: 18, borderRadius: '50%', background: '#fff',
                transition: 'left 0.25s', display: 'block',
                boxShadow: '0 1px 4px rgba(0,0,0,0.4)',
              }} />
            </button>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                flex: 1, padding: '12px', borderRadius: 10,
                background: 'transparent', border: '1px solid rgba(255,255,255,0.1)',
                color: '#94a3b8', fontSize: '0.9rem', fontWeight: 600,
                cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.5 : 1,
                transition: 'all 0.2s', fontFamily: 'inherit',
              }}
              onMouseEnter={e => { if (!submitting) { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'; e.currentTarget.style.color = '#f1f5f9'; }}}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#94a3b8'; }}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              style={{
                flex: 2, padding: '12px', borderRadius: 10,
                background: submitting ? 'rgba(99,102,241,0.4)' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                border: 'none', color: '#fff', fontSize: '0.9rem', fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all 0.2s', fontFamily: 'inherit',
                boxShadow: submitting ? 'none' : '0 4px 16px rgba(99,102,241,0.3)',
              }}
              onMouseEnter={e => { if (!submitting) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(99,102,241,0.45)'; }}}
              onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(99,102,241,0.3)'; }}
            >
              {submitting ? (
                <>
                  <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                  Adding…
                </>
              ) : '✚ Add Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

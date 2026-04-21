import { useState } from 'react';

const CAT = {
  clothing:    { bg: 'rgba(139,92,246,0.12)', color: '#a78bfa', border: 'rgba(139,92,246,0.25)' },
  toiletry:    { bg: 'rgba(236,72,153,0.12)', color: '#f472b6', border: 'rgba(236,72,153,0.25)' },
  electronics: { bg: 'rgba(59,130,246,0.12)', color: '#60a5fa', border: 'rgba(59,130,246,0.25)' },
  documents:   { bg: 'rgba(245,158,11,0.12)', color: '#fbbf24', border: 'rgba(245,158,11,0.25)' },
  misc:        { bg: 'rgba(100,116,139,0.12)', color: '#94a3b8', border: 'rgba(100,116,139,0.25)' },
};

function PriorityDots({ value }) {
  const filled = Math.round((Math.min(value, 10) / 10) * 5);
  return (
    <div style={{ display: 'flex', gap: 3, alignItems: 'center' }} title={`Priority: ${value}/10`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          style={{
            display: 'inline-block',
            width: 5, height: 5,
            borderRadius: '50%',
            background: i < filled ? '#818cf8' : 'rgba(255,255,255,0.12)',
          }}
        />
      ))}
    </div>
  );
}

export default function ItemCard({ item, included, onToggle, disabled = false, checklistMode = false, isPacked = false, onPackToggle }) {
  const [toggling,     setToggling]     = useState(false);
  const [localIncluded, setLocal]       = useState(included);
  const [toastMsg,     setToast]        = useState(null);

  const cat       = CAT[item.category] || CAT.misc;
  const isEss     = item.is_essential;
  const isChecked = checklistMode && isPacked;

  const handleToggle = async () => {
    if (checklistMode) { if (onPackToggle) onPackToggle(item.item_id, !isPacked); return; }
    if (isEss || disabled || toggling) return;
    const newVal = !localIncluded;
    setToggling(true); setToast(null);
    try {
      await onToggle(item.item_id, newVal);
      setLocal(newVal);
    } catch (err) {
      setToast(err?.response?.data?.detail || 'Toggle failed');
      setTimeout(() => setToast(null), 4000);
    } finally { setToggling(false); }
  };

  const cardStyle = {
    position: 'relative',
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    padding: '10px 12px',
    borderRadius: 10,
    border: `1px solid ${isEss ? 'rgba(245,158,11,0.25)' : localIncluded ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.05)'}`,
    background: isEss ? 'rgba(245,158,11,0.06)' : localIncluded ? 'rgba(255,255,255,0.03)' : 'transparent',
    opacity: localIncluded ? (isChecked ? 0.55 : 1) : 0.55,
    transition: 'all 0.2s',
    marginBottom: 6,
  };

  const checkStyle = (active) => ({
    width: 18, height: 18,
    borderRadius: 5,
    border: `2px solid ${active ? '#6366f1' : 'rgba(255,255,255,0.2)'}`,
    background: active ? '#6366f1' : 'transparent',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: isEss ? 'default' : 'pointer',
    flexShrink: 0,
    transition: 'all 0.15s',
  });

  return (
    <div style={cardStyle}>
      {/* Checkbox / lock */}
      <div style={{ paddingTop: 1, flexShrink: 0 }}>
        {checklistMode ? (
          <button onClick={handleToggle} style={{ ...checkStyle(isPacked), borderColor: isPacked ? '#22c55e' : 'rgba(255,255,255,0.2)', background: isPacked ? '#22c55e' : 'transparent' }}>
            {isPacked && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M5 13l4 4L19 7"/></svg>}
          </button>
        ) : isEss ? (
          <div style={{ ...checkStyle(false), cursor: 'default', background: 'rgba(245,158,11,0.15)', borderColor: 'rgba(245,158,11,0.3)', fontSize: 9 }}>🔒</div>
        ) : (
          <button onClick={handleToggle} disabled={toggling || disabled}
            style={{ ...checkStyle(localIncluded), borderColor: localIncluded ? '#6366f1' : 'rgba(255,255,255,0.2)', background: localIncluded ? '#6366f1' : 'transparent' }}
          >
            {localIncluded && !toggling && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M5 13l4 4L19 7"/></svg>}
            {toggling && <div style={{ width: 8, height: 8, border: '1.5px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />}
          </button>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{
            fontSize: '0.875rem',
            fontWeight: 600,
            color: localIncluded ? (isChecked ? '#475569' : '#e2e8f0') : '#475569',
            textDecoration: (!localIncluded || isChecked) ? 'line-through' : 'none',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {item.name}
          </span>
          {isEss && <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Essential</span>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5, flexWrap: 'wrap' }}>
          <span style={{ padding: '2px 7px', borderRadius: 999, background: cat.bg, color: cat.color, border: `1px solid ${cat.border}`, fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {item.category}
          </span>
          <PriorityDots value={item.adjusted_priority} />
          <span style={{ fontSize: '0.65rem', color: 'var(--text-3)', fontFamily: 'monospace' }}>
            r:{item.ratio?.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Weight */}
      <div style={{ flexShrink: 0, textAlign: 'right' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, fontFamily: 'monospace', color: '#94a3b8' }}>
          {item.weight_kg}<span style={{ fontSize: '0.65rem', color: 'var(--text-3)' }}>kg</span>
        </span>
      </div>

      {/* Toast */}
      {toastMsg && (
        <div style={{ position: 'absolute', bottom: -30, left: 0, right: 0, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6, padding: '4px 10px', fontSize: '0.72rem', color: '#f87171' }}>
          ⚠ {toastMsg}
        </div>
      )}
    </div>
  );
}

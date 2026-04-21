import { useState } from 'react';

const CAT_COLOR = {
  clothing: '#a78bfa', toiletry: '#f472b6',
  electronics: '#60a5fa', documents: '#fbbf24', misc: '#94a3b8',
};

export default function ExcludedItems({ items = [], onToggle }) {
  const [open, setOpen] = useState(false);
  if (!items || items.length === 0) return null;

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 16,
      overflow: 'hidden',
    }}>
      {/* Accordion trigger */}
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          transition: 'background 0.2s',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '1.4rem' }}>📦</span>
          <div style={{ textAlign: 'left' }}>
            <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '0.9rem', color: '#fbbf24', display: 'block' }}>
              Excluded Items
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-3)' }}>
              {items.length} item{items.length !== 1 ? 's' : ''} didn't fit
            </span>
          </div>
        </div>
        <svg
          width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2"
          style={{ transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'rotate(0)' }}
        >
          <path d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Collapsible content */}
      <div style={{
        maxHeight: open ? 2000 : 0,
        overflow: 'hidden',
        transition: 'max-height 0.35s ease',
      }}>
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map((item, idx) => (
            <div
              key={item.item_id || idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(255,255,255,0.02)',
                border: '1px dashed rgba(255,255,255,0.08)',
                transition: 'border-color 0.2s',
              }}
            >
              {/* Add button */}
              <button
                onClick={() => onToggle(item.item_id, true)}
                title="Include this item"
                style={{
                  width: 22, height: 22, flexShrink: 0,
                  borderRadius: 6,
                  border: '1.5px solid rgba(255,255,255,0.15)',
                  background: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                  color: 'rgba(255,255,255,0.3)',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#22c55e'; e.currentTarget.style.color = '#22c55e'; e.currentTarget.style.background = 'rgba(34,197,94,0.1)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; e.currentTarget.style.color = 'rgba(255,255,255,0.3)'; e.currentTarget.style.background = 'transparent'; }}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.875rem', color: '#94a3b8', fontWeight: 500 }}>{item.name}</span>
                  <span style={{ fontSize: '0.65rem', fontWeight: 700, color: CAT_COLOR[item.category] || '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {item.category}
                  </span>
                </div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-3)', marginTop: 2 }}>
                  {item.reason || 'Weight limit reached'}
                </p>
              </div>

              {/* Weight */}
              <div style={{ flexShrink: 0, textAlign: 'right' }}>
                <div style={{ fontSize: '0.8rem', fontFamily: 'monospace', color: 'var(--text-3)' }}>{item.weight_kg}kg</div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-3)' }}>p:{item.adjusted_priority}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

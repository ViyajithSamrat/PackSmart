import { useEffect, useState } from 'react';

export default function WeightBar({ used = 0, limit = 1, animate = true }) {
  const pct = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  const [display, setDisplay] = useState(animate ? 0 : pct);

  useEffect(() => {
    if (!animate) return;
    const t = setTimeout(() => setDisplay(pct), 80);
    return () => clearTimeout(t);
  }, [pct, animate]);

  const barColor = pct > 95
    ? 'linear-gradient(90deg,#ef4444,#f43f5e)'
    : pct > 80
    ? 'linear-gradient(90deg,#f59e0b,#eab308)'
    : 'linear-gradient(90deg,#22c55e,#4ade80)';

  const textColor = pct > 95 ? '#f87171' : pct > 80 ? '#fbbf24' : '#4ade80';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {pct.toFixed(0)}% used
        </span>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{ fontSize: '0.9rem', fontWeight: 800, fontFamily: 'monospace', color: textColor }}>
            {used.toFixed(1)}kg
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-3)' }}>/ {limit}kg</span>
        </div>
      </div>

      {/* Track */}
      <div style={{ height: 8, background: 'rgba(255,255,255,0.07)', borderRadius: 99, overflow: 'hidden', position: 'relative' }}>
        <div
          style={{
            position: 'absolute', inset: '0 auto 0 0',
            width: `${display}%`,
            background: barColor,
            borderRadius: 99,
            transition: 'width 0.6s ease',
          }}
        />
        {[25, 50, 75].map(m => (
          <div key={m} style={{ position: 'absolute', top: 0, bottom: 0, left: `${m}%`, width: 1, background: 'rgba(255,255,255,0.08)' }} />
        ))}
      </div>
    </div>
  );
}

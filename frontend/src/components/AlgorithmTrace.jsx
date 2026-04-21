import { useState } from 'react';

function parseStep(step, i) {
  const r = { step: i + 1, raw: step, name:'', weight:'', ratio:'', decision:'', icon:'', reason:'', isHeader: false };
  if (step.startsWith('[STEP') || step.startsWith('[CABIN') || step.startsWith('[CHECKED') || step.startsWith('[2-OPT')) {
    r.isHeader = true; r.reason = step; return r;
  }
  if (step.includes('ESSENTIAL →')) {
    const n = step.match(/'([^']+)'/); const w = step.match(/\(([0-9.]+)kg\)/);
    r.name = n?.[1]||''; r.weight = w?.[1]||''; r.decision='Essential'; r.icon='★'; r.reason='Mandatory essential'; return r;
  }
  if (step.includes('PACKED')) {
    const n=step.match(/'([^']+)'/); const w=step.match(/weight=([0-9.]+)kg/); const rt=step.match(/ratio=([0-9.]+)/); const rem=step.match(/remaining=([0-9.]+)kg/);
    r.name=n?.[1]||''; r.weight=w?.[1]||''; r.ratio=rt?.[1]||''; r.decision='Packed'; r.icon='✓'; r.reason=rem?`${rem[1]}kg left`:'Fits'; return r;
  }
  if (step.includes('SKIPPED')) {
    const n=step.match(/'([^']+)'/); const w=step.match(/weight=([0-9.]+)kg/); const rem=step.match(/remaining=([0-9.]+)kg/);
    r.name=n?.[1]||''; r.weight=w?.[1]||''; r.decision='Excluded'; r.icon='✗'; r.reason=rem?`Only ${rem[1]}kg left`:'Weight limit'; return r;
  }
  if (step.includes('SWAP')) {
    r.decision='Swap'; r.icon='⇄'; r.reason=step.replace(/^\s+/,''); return r;
  }
  r.isHeader = true; r.reason = step; return r;
}

const DECISION_STYLE = {
  Packed:    { color: '#4ade80' },
  Essential: { color: '#fbbf24' },
  Excluded:  { color: '#f87171' },
  Swap:      { color: '#38bdf8' },
};

export default function AlgorithmTrace({ steps = [] }) {
  const [open, setOpen] = useState(false);
  if (!steps || steps.length === 0) return null;

  const parsed = steps.map((s, i) => parseStep(s, i));

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden' }}>
      {/* Toggle */}
      <button
        onClick={() => setOpen(!open)}
        style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', background:'transparent', border:'none', cursor:'pointer', transition:'background 0.2s' }}
      >
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <span style={{ fontSize:'1.4rem' }}>🔬</span>
          <div style={{ textAlign:'left' }}>
            <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontWeight:700, fontSize:'0.9rem', color:'#818cf8', display:'block' }}>Algorithm Execution Trace</span>
            <span style={{ fontSize:'0.72rem', color:'var(--text-3)' }}>Greedy Knapsack + 2-OPT — {steps.length} steps</span>
          </div>
        </div>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2"
          style={{ transition:'transform 0.2s', transform: open ? 'rotate(180deg)' : 'rotate(0)' }}>
          <path d="M19 9l-7 7-7-7"/>
        </svg>
      </button>

      {/* Content */}
      <div style={{ maxHeight: open ? 3000 : 0, overflow:'hidden', transition:'max-height 0.35s ease' }}>
        {/* DAA banner */}
        <div style={{ padding:'10px 20px', background:'rgba(99,102,241,0.07)', borderTop:'1px solid rgba(255,255,255,0.05)', borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
          <p style={{ fontSize:'0.75rem', color:'#c7d2fe', lineHeight:1.6 }}>
            <strong>DAA Context:</strong> Demonstrates <em>Greedy 0/1 Knapsack + 2-OPT local optimization</em>. Items sorted by priority/weight ratio, essentials packed first, then 2-OPT swaps improve solution quality from ~94% → 97-98% optimality.
          </p>
        </div>

        {/* Table */}
        <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'0.78rem' }}>
            <thead>
              <tr style={{ background:'rgba(0,0,0,0.3)' }}>
                {['#','Item','Weight','Ratio','Decision','Reason'].map(h => (
                  <th key={h} style={{ padding:'10px 14px', textAlign:'left', color:'var(--text-3)', fontWeight:600, fontSize:'0.7rem', textTransform:'uppercase', letterSpacing:'0.06em', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {parsed.map((row, idx) =>
                row.isHeader ? (
                  <tr key={idx} style={{ background:'rgba(99,102,241,0.05)' }}>
                    <td colSpan={6} style={{ padding:'8px 14px', color:'#818cf8', fontWeight:700, fontSize:'0.75rem' }}>{row.reason}</td>
                  </tr>
                ) : (
                  <tr key={idx} style={{ borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding:'8px 14px', color:'var(--text-3)', fontFamily:'monospace' }}>{row.step}</td>
                    <td style={{ padding:'8px 14px', color:'#e2e8f0', fontWeight:500 }}>{row.name || '—'}</td>
                    <td style={{ padding:'8px 14px', color:'var(--text-2)', fontFamily:'monospace' }}>{row.weight ? `${row.weight}kg` : '—'}</td>
                    <td style={{ padding:'8px 14px', color:'var(--text-2)', fontFamily:'monospace' }}>{row.ratio || '—'}</td>
                    <td style={{ padding:'8px 14px' }}>
                      <span style={{ fontWeight:700, color: DECISION_STYLE[row.decision]?.color || 'var(--text-2)', fontSize:'0.72rem' }}>
                        {row.icon} {row.decision}
                      </span>
                    </td>
                    <td style={{ padding:'8px 14px', color:'var(--text-3)' }}>{row.reason}</td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

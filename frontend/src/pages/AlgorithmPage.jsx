import { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import { getAlgorithmInfo, getAlgorithmComparison } from '../api/algorithmApi';
import { getAllTrips } from '../api/tripApi';
import { getPackingResult } from '../api/packingApi';

// ── helpers ──────────────────────────────────────────────────────────────────
const STEP_ICONS = ['🔒', '🎯', '📊', '🧳'];

function parseStepType(s) {
  if (s.includes('✓ PACKED'))       return 'packed';
  if (s.includes('✗ SKIPPED'))      return 'skipped';
  if (s.includes('★ ESSENTIAL'))    return 'essential';
  if (s.includes('⊘ PRE-EXCLUDED')) return 'preexcl';
  if (s.startsWith('[STEP'))         return 'header';
  if (s.includes('BAG]'))            return 'bag';
  if (s.includes('Rank #'))          return 'rank';
  return 'info';
}

const STEP_STYLE = {
  packed:   { color: '#4ade80', bg: 'rgba(34,197,94,0.07)',   border: 'rgba(34,197,94,0.25)',   icon: '✓' },
  skipped:  { color: '#f87171', bg: 'rgba(239,68,68,0.07)',   border: 'rgba(239,68,68,0.25)',   icon: '✗' },
  essential:{ color: '#fbbf24', bg: 'rgba(245,158,11,0.07)', border: 'rgba(245,158,11,0.25)',  icon: '★' },
  preexcl:  { color: '#64748b', bg: 'rgba(100,116,139,0.07)',border: 'rgba(100,116,139,0.2)', icon: '⊘' },
  header:   { color: '#818cf8', bg: 'rgba(99,102,241,0.1)',   border: 'rgba(99,102,241,0.25)', icon: '📋' },
  bag:      { color: '#a78bfa', bg: 'rgba(139,92,246,0.1)',   border: 'rgba(139,92,246,0.25)', icon: '🧳' },
  rank:     { color: '#38bdf8', bg: 'rgba(56,189,248,0.07)',  border: 'rgba(56,189,248,0.2)',  icon: '🏅' },
  info:     { color: '#94a3b8', bg: 'rgba(255,255,255,0.03)', border: 'rgba(255,255,255,0.07)',icon: '›'  },
};

function extractWeight(s) {
  const r = s.match(/remaining=([\d.]+)kg/);
  if (r) return parseFloat(r[1]);
  const w = s.match(/weight=([\d.]+)kg/);
  return w ? parseFloat(w[1]) : null;
}

// ── sub-components ──────────────────────────────────────────────────────────

function Spinner({ color = '#818cf8' }) {
  return (
    <div style={{
      width: 20, height: 20,
      border: '2px solid rgba(255,255,255,0.1)',
      borderTopColor: color,
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
      flexShrink: 0,
    }} />
  );
}

function Card({ children, style }) {
  return (
    <div style={{
      background: 'rgba(10,10,26,0.85)',
      border: '1px solid rgba(99,102,241,0.14)',
      borderRadius: 16,
      ...style,
    }}>
      {children}
    </div>
  );
}

function SectionHeader({ icon, title, subtitle }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
      <span style={{ fontSize: '1.8rem' }}>{icon}</span>
      <div>
        <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: '1.25rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
          {title}
        </h2>
        {subtitle && <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 2 }}>{subtitle}</p>}
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#0f0f22', border: '1px solid rgba(99,102,241,0.25)', borderRadius: 10, padding: '10px 14px', fontSize: '0.8rem' }}>
      <p style={{ color: '#e2e8f0', fontWeight: 700, marginBottom: 4 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  );
}

// ── main ─────────────────────────────────────────────────────────────────────
export default function AlgorithmPage() {
  const [algoInfo,       setAlgoInfo]      = useState(null);
  const [trips,          setTrips]         = useState([]);
  const [selectedTripId, setSelectedId]    = useState(null);
  const [steps,          setSteps]         = useState([]);
  const [comparison,     setComparison]    = useState(null);
  const [loading,        setLoading]       = useState(true);
  const [stepsLoading,   setStepsLoading]  = useState(false);
  const [compareLoading, setCmpLoading]    = useState(false);
  const [currentStep,    setCurrentStep]   = useState(0);
  const [isPlaying,      setIsPlaying]     = useState(false);
  const playRef  = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    Promise.all([getAlgorithmInfo(), getAllTrips()])
      .then(([info, tr]) => {
        setAlgoInfo(info.data);
        const list = tr.data || [];
        setTrips(list);
        if (list.length) setSelectedId(list[list.length - 1].id);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedTripId) return;
    setStepsLoading(true); setCmpLoading(true);
    setCurrentStep(0); setIsPlaying(false);
    if (playRef.current) clearInterval(playRef.current);

    getPackingResult(selectedTripId)
      .then(r => setSteps(r.data?.algorithm_steps || []))
      .catch(() => setSteps([]))
      .finally(() => setStepsLoading(false));

    getAlgorithmComparison(selectedTripId)
      .then(r => setComparison(r.data))
      .catch(() => setComparison(null))
      .finally(() => setCmpLoading(false));
  }, [selectedTripId]);

  useEffect(() => {
    if (scrollRef.current && steps.length) {
      const el = scrollRef.current.querySelector(`[data-step="${currentStep}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [currentStep, steps.length]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      clearInterval(playRef.current); setIsPlaying(false);
    } else {
      setIsPlaying(true);
      if (currentStep >= steps.length - 1) setCurrentStep(0);
      playRef.current = setInterval(() => {
        setCurrentStep(prev => {
          if (prev >= steps.length - 1) { clearInterval(playRef.current); setIsPlaying(false); return prev; }
          return prev + 1;
        });
      }, 750);
    }
  }, [isPlaying, currentStep, steps.length]);

  useEffect(() => () => { if (playRef.current) clearInterval(playRef.current); }, []);

  const runningWeight = useCallback(() => {
    let cabin = 0, checked = 0, bag = 'cabin';
    for (let i = 0; i <= currentStep && i < steps.length; i++) {
      const s = steps[i];
      if (s.includes('CHECKED BAG')) bag = 'checked';
      if (s.includes('CABIN BAG'))   bag = 'cabin';
      const wm = s.match(/weight=([\d.]+)kg/);
      if (s.includes('✓ PACKED') && wm) {
        (bag === 'checked' ? (checked += parseFloat(wm[1])) : (cabin += parseFloat(wm[1])));
      }
      if (s.includes('★ ESSENTIAL')) {
        const em = s.match(/\(([\d.]+)kg\)/);
        if (em) (s.includes('CHECKED') ? (checked += parseFloat(em[1])) : (cabin += parseFloat(em[1])));
      }
    }
    return { cabin: Math.round(cabin * 1000) / 1000, checked: Math.round(checked * 1000) / 1000 };
  }, [currentStep, steps])();

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, color: '#94a3b8' }}>
      <Spinner /> Loading algorithm data…
    </div>
  );

  const chartData = comparison ? [
    { name: 'Greedy', 'Priority Score': comparison.greedy_result.total_value },
    { name: 'DP Optimal', 'Priority Score': comparison.dp_result.total_value },
  ] : [];

  const algoSteps = algoInfo?.algorithm?.steps || [
    { step: 1, title: 'Essential Items First',        description: 'Pack all essential items (passport, toothbrush, etc.) regardless of their value/weight ratio. These are deducted from the cabin bag budget first.' },
    { step: 2, title: 'Apply Context Multipliers',    description: 'Adjust each item\'s priority score based on trip type (beach, trek, business, winter) and weather conditions (rainy, cold, hot, normal). This contextualizes the greedy choice.' },
    { step: 3, title: 'Sort by Priority/Weight Ratio',description: 'Compute ratio = adjusted_priority / weight_kg for each item. Sort all non-essential items in descending order of this ratio. This is the greedy selection key — O(n log n) sort dominates.' },
    { step: 4, title: 'Greedy Fill — Cabin then Checked', description: 'Iterate through sorted items: if the item fits in the cabin bag, include it. Otherwise, try the checked bag. Items that don\'t fit in either bag are excluded with a reason.' },
  ];

  const complexityRows = algoInfo?.complexity?.metrics || [
    { metric: 'Time Complexity',  value: 'O(n log n)', detail: 'Dominated by sort step' },
    { metric: 'Space Complexity', value: 'O(n)',       detail: 'Linear auxiliary storage' },
    { metric: 'Optimality',       value: 'Approximate', detail: 'Not always optimal for 0/1 variant' },
    { metric: 'Best Case',        value: 'Optimal',    detail: 'Items with highest ratio fit perfectly within capacity' },
    { metric: 'Worst Case',       value: 'Sub-optimal', detail: 'Large high-ratio items block many small valuable items' },
  ];

  const compTable = algoInfo?.comparison_table || [
    { feature: 'Time Complexity',     greedy: 'O(n log n)', dp: 'O(n × W)',  brute_force: 'O(2ⁿ)' },
    { feature: 'Space Complexity',    greedy: 'O(n)',       dp: 'O(n × W)',  brute_force: 'O(n)' },
    { feature: 'Optimal Solution?',   greedy: 'No (approx)', dp: 'Yes',      brute_force: 'Yes' },
    { feature: 'Practical for n=60?', greedy: '✅ Yes',      dp: '✅ Yes',    brute_force: '❌ No' },
    { feature: 'Used in PackSmart',   greedy: '✅',          dp: '❌',        brute_force: '❌' },
    { feature: 'Why',                 greedy: 'Speed + explainability', dp: 'High memory for large W', brute_force: 'Exponential time' },
  ];

  // ── render ─────────────────────────────────────────────────────────────────
  const wrap = { maxWidth: 1100, margin: '0 auto', padding: '88px 24px 80px', display: 'flex', flexDirection: 'column', gap: 48 };

  return (
    <div style={{ minHeight: '100vh', background: '#04040f', position: 'relative' }}>
      {/* Ambient glows */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
        <div style={{ position: 'absolute', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle,rgba(99,102,241,0.12) 0%,transparent 70%)', top: -200, left: -100 }} />
        <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle,rgba(139,92,246,0.1) 0%,transparent 70%)', bottom: 0, right: 0 }} />
      </div>

      <div style={{ ...wrap, position: 'relative', zIndex: 1 }}>

        {/* ── HEADER ── */}
        <div style={{ animation: 'fadeUp 0.4s ease both' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#64748b', fontSize: '0.85rem', marginBottom: 20, transition: 'color 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.color = '#818cf8'} onMouseLeave={e => e.currentTarget.style.color = '#64748b'}>
            ← Dashboard
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', flexShrink: 0 }}>
              🧠
            </div>
            <div>
              <h1 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.03em', background: 'linear-gradient(120deg,#818cf8,#a78bfa,#38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', lineHeight: 1.1 }}>
                Algorithm Explainer
              </h1>
              <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: 6, maxWidth: 520 }}>
                Deep dive into the Modified Greedy Knapsack heuristic used by PackSmart. Demonstrates DAA concepts, complexity analysis, and optimality comparison.
              </p>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* SECTION 1 — How the algorithm works */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        <div style={{ animation: 'fadeUp 0.4s 0.05s ease both' }}>
          <SectionHeader icon="📐" title="Greedy Knapsack Heuristic" subtitle="How the algorithm works in 4 steps" />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* Steps */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {algoSteps.map((s, i) => (
                <Card key={s.step} style={{ padding: '18px 20px', display: 'flex', alignItems: 'flex-start', gap: 16, transition: 'border-color 0.2s, transform 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.35)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.14)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0 }}>
                    {STEP_ICONS[i]}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ padding: '2px 8px', borderRadius: 999, background: 'rgba(99,102,241,0.15)', color: '#818cf8', fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        STEP {s.step}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#e2e8f0', fontFamily: "'Space Grotesk',sans-serif" }}>{s.title}</span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: '#64748b', lineHeight: 1.6 }}>{s.description}</p>
                  </div>
                </Card>
              ))}
            </div>

            {/* Complexity panel */}
            <Card>
              {/* Header */}
              <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(99,102,241,0.07)' }}>
                <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '0.85rem', color: '#818cf8' }}>⚡ Complexity Analysis</span>
              </div>
              {/* Rows */}
              {complexityRows.map((row, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 20px', borderBottom: i < complexityRows.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none', gap: 12 }}>
                  <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 500 }}>{row.metric}</span>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, fontFamily: 'monospace', color: '#818cf8' }}>{row.value}</div>
                    <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: 2 }}>{row.detail}</div>
                  </div>
                </div>
              ))}
              {/* Pseudocode */}
              <div style={{ padding: '14px 20px', background: 'rgba(0,0,0,0.3)', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                <p style={{ fontSize: '0.68rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, marginBottom: 8 }}>Core Pseudocode</p>
                <pre style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#4ade80', lineHeight: 1.7, overflowX: 'auto', margin: 0 }}>
{`sort(items, by=priority/weight, desc)
for item in sorted_items:
  if item.weight ≤ remaining:
    pack(item)
    remaining -= item.weight`}
                </pre>
              </div>
            </Card>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* SECTION 2 — Algorithm Comparison Table */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        <div style={{ animation: 'fadeUp 0.4s 0.1s ease both' }}>
          <SectionHeader icon="⚖️" title="Algorithm Comparison" subtitle="3 approaches side-by-side — why we chose greedy" />

          <Card style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(0,0,0,0.3)' }}>
                    <th style={{ padding: '14px 20px', textAlign: 'left', color: '#475569', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Feature</th>
                    {[
                      { label: '⚡ Greedy Heuristic', color: '#818cf8', bg: 'rgba(99,102,241,0.1)', border: 'rgba(99,102,241,0.25)' },
                      { label: '🧮 0/1 DP Knapsack', color: '#4ade80', bg: 'rgba(34,197,94,0.1)',  border: 'rgba(34,197,94,0.25)' },
                      { label: '💥 Brute Force',     color: '#f87171', bg: 'rgba(239,68,68,0.1)',  border: 'rgba(239,68,68,0.25)' },
                    ].map(h => (
                      <th key={h.label} style={{ padding: '14px 20px', textAlign: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', borderRadius: 999, background: h.bg, border: `1px solid ${h.border}`, color: h.color, fontSize: '0.78rem', fontWeight: 700 }}>
                          {h.label}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compTable.map((row, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '12px 20px', color: '#e2e8f0', fontWeight: 600, fontSize: '0.85rem' }}>{row.feature}</td>
                      <td style={{ padding: '12px 20px', textAlign: 'center', fontFamily: 'monospace', fontWeight: 700, color: '#818cf8', fontSize: '0.82rem' }}>{row.greedy}</td>
                      <td style={{ padding: '12px 20px', textAlign: 'center', fontFamily: 'monospace', fontWeight: 700, color: '#4ade80', fontSize: '0.82rem' }}>{row.dp}</td>
                      <td style={{ padding: '12px 20px', textAlign: 'center', fontFamily: 'monospace', fontWeight: 700, color: '#f87171', fontSize: '0.82rem' }}>{row.brute_force}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding: '12px 20px', borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(99,102,241,0.05)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '1rem' }}>💡</span>
              <p style={{ fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.6 }}>
                <strong style={{ color: '#818cf8' }}>Why Greedy?</strong> The 0/1 Knapsack is NP-Hard. DP runs in O(n·W) — fine for small W, but expensive when W is large (e.g. 30,000g). Greedy gives a "good enough" solution in O(n log n) with full explainability.
              </p>
            </div>
          </Card>
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* SECTION 3 — Live Step Visualizer */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        <div style={{ animation: 'fadeUp 0.4s 0.15s ease both' }}>
          <SectionHeader icon="▶️" title="Live Algorithm Trace" subtitle="Step through the actual greedy execution on your trip" />

          {/* Trip selector */}
          <Card style={{ padding: '16px 20px', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <label style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>Select Trip:</label>
              <select
                style={{ flex: 1, minWidth: 200, padding: '10px 14px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 8, color: '#f1f5f9', fontSize: '0.9rem', outline: 'none', cursor: 'pointer' }}
                value={selectedTripId || ''}
                onChange={e => setSelectedId(Number(e.target.value))}
              >
                {!trips.length && <option value="">No trips available</option>}
                {trips.map(t => (
                  <option key={t.id} value={t.id} style={{ background: '#0f0f22' }}>
                    {t.name} — {t.destination} ({t.trip_type})
                  </option>
                ))}
              </select>
            </div>
          </Card>

          {stepsLoading ? (
            <Card style={{ padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, color: '#94a3b8' }}>
              <Spinner /> Loading algorithm trace…
            </Card>
          ) : steps.length === 0 ? (
            <Card style={{ padding: 48, textAlign: 'center' }}>
              <span style={{ fontSize: '3rem', display: 'block', marginBottom: 12 }}>📭</span>
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                No trace available. Run packing on a trip first via the{' '}
                <Link to="/" style={{ color: '#818cf8' }}>Dashboard</Link>.
              </p>
            </Card>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Controls */}
              <Card style={{ padding: '14px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  {/* Playback buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {[
                      { label: '◁', action: () => setCurrentStep(s => Math.max(0, s - 1)), disabled: currentStep === 0 || isPlaying, title: 'Step Back' },
                      { label: isPlaying ? '⏸' : '▶', action: togglePlay, disabled: false, primary: true, title: isPlaying ? 'Pause' : 'Play' },
                      { label: '▷', action: () => setCurrentStep(s => Math.min(steps.length - 1, s + 1)), disabled: currentStep >= steps.length - 1 || isPlaying, title: 'Step Forward' },
                      { label: '↺', action: () => { setCurrentStep(0); setIsPlaying(false); clearInterval(playRef.current); }, disabled: false, title: 'Reset' },
                    ].map((btn, i) => (
                      <button key={i} onClick={btn.action} disabled={btn.disabled} title={btn.title}
                        style={{
                          width: btn.primary ? 48 : 36, height: 36, borderRadius: 8, border: '1px solid',
                          borderColor: btn.primary ? (isPlaying ? 'rgba(245,158,11,0.3)' : 'rgba(99,102,241,0.3)') : 'rgba(255,255,255,0.1)',
                          background: btn.primary ? (isPlaying ? 'rgba(245,158,11,0.1)' : 'rgba(99,102,241,0.1)') : 'rgba(255,255,255,0.04)',
                          color: btn.primary ? (isPlaying ? '#fbbf24' : '#818cf8') : '#94a3b8',
                          cursor: btn.disabled ? 'not-allowed' : 'pointer',
                          opacity: btn.disabled ? 0.35 : 1,
                          fontWeight: 700, fontSize: '0.9rem',
                          transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>

                  {/* Progress */}
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                      <span style={{ fontSize: '0.72rem', color: '#475569', fontFamily: 'monospace' }}>Step {currentStep + 1} / {steps.length}</span>
                      <span style={{ fontSize: '0.72rem', color: '#475569' }}>{Math.round(((currentStep + 1) / steps.length) * 100)}%</span>
                    </div>
                    <div style={{ height: 5, background: 'rgba(255,255,255,0.07)', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: 'linear-gradient(90deg,#6366f1,#8b5cf6)', borderRadius: 99, width: `${((currentStep + 1) / steps.length) * 100}%`, transition: 'width 0.3s ease' }} />
                    </div>
                  </div>

                  {/* Running weight */}
                  <div style={{ display: 'flex', gap: 16 }}>
                    {[
                      { label: 'Cabin',   value: runningWeight.cabin,   color: '#818cf8' },
                      { label: 'Checked', value: runningWeight.checked, color: '#a78bfa' },
                    ].map(w => (
                      <div key={w.label} style={{ textAlign: 'center', borderLeft: '1px solid rgba(255,255,255,0.06)', paddingLeft: 16 }}>
                        <div style={{ fontSize: '0.65rem', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>{w.label}</div>
                        <div style={{ fontSize: '0.95rem', fontWeight: 800, fontFamily: 'monospace', color: w.color }}>{w.value}kg</div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Steps list */}
              <div ref={scrollRef} style={{ overflow: 'hidden', maxHeight: 440, overflowY: 'auto', background: 'rgba(10,10,26,0.85)', border: '1px solid rgba(99,102,241,0.14)', borderRadius: 16 }}>
                {steps.map((step, i) => {
                  const type  = parseStepType(step);
                  const st    = STEP_STYLE[type];
                  const isAct = i === currentStep;
                  const isPast = i < currentStep;

                  return (
                    <div
                      key={i}
                      data-step={i}
                      onClick={() => { if (!isPlaying) setCurrentStep(i); }}
                      style={{
                        display: 'flex', alignItems: 'flex-start', gap: 12,
                        padding: '10px 16px',
                        cursor: isPlaying ? 'default' : 'pointer',
                        borderLeft: isAct ? `3px solid ${st.color}` : '3px solid transparent',
                        background: isAct ? st.bg : 'transparent',
                        opacity: isAct ? 1 : isPast ? 0.55 : 0.2,
                        transition: 'all 0.2s',
                        borderBottom: '1px solid rgba(255,255,255,0.025)',
                      }}
                    >
                      <span style={{ flexShrink: 0, width: 18, textAlign: 'center', fontSize: '0.85rem', marginTop: 1 }}>
                        {isAct ? st.icon : isPast ? '·' : ''}
                      </span>
                      <p style={{ fontFamily: 'monospace', fontSize: '0.78rem', lineHeight: 1.6, color: isAct ? st.color : '#64748b', wordBreak: 'break-all', flex: 1 }}>
                        {step}
                      </p>
                      {isAct && extractWeight(step) !== null && (
                        <span style={{ flexShrink: 0, fontSize: '0.72rem', fontWeight: 700, color: '#38bdf8', fontFamily: 'monospace' }}>
                          {extractWeight(step)}kg
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* SECTION 4 — Greedy vs DP Comparison */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        <div style={{ animation: 'fadeUp 0.4s 0.2s ease both' }}>
          <SectionHeader icon="📊" title="Greedy vs DP Optimal" subtitle="Side-by-side comparison proving algorithm sufficiency" />

          {compareLoading ? (
            <Card style={{ padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, color: '#94a3b8' }}>
              <Spinner color="#4ade80" /> Running DP comparison…
            </Card>
          ) : !comparison ? (
            <Card style={{ padding: 48, textAlign: 'center' }}>
              <span style={{ fontSize: '3rem', display: 'block', marginBottom: 12 }}>📊</span>
              <p style={{ color: '#64748b' }}>Select a trip above to compare Greedy vs DP Optimal results.</p>
            </Card>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {/* Chart */}
              <Card style={{ padding: 24 }}>
                <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '0.9rem', color: '#e2e8f0', marginBottom: 18 }}>
                  📈 Priority Score Comparison
                </h3>
                <div style={{ height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} barGap={12}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={{ stroke: '#1e293b' }} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="Priority Score" radius={[6, 6, 0, 0]} maxBarSize={60}>
                        <Cell fill="#6366f1" />
                        <Cell fill="#22c55e" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Optimality callout */}
                <div style={{
                  marginTop: 16, padding: '12px 16px', borderRadius: 10,
                  background: comparison.optimality_gap <= 5 ? 'rgba(34,197,94,0.08)' : 'rgba(245,158,11,0.08)',
                  border: `1px solid ${comparison.optimality_gap <= 5 ? 'rgba(34,197,94,0.25)' : 'rgba(245,158,11,0.25)'}`,
                  textAlign: 'center',
                }}>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800, color: comparison.optimality_gap <= 5 ? '#4ade80' : '#fbbf24', fontFamily: "'Space Grotesk',sans-serif" }}>
                    {comparison.greedy_percentage}%
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: 4 }}>of optimal DP solution achieved</p>
                  {comparison.optimality_gap <= 5 && (
                    <p style={{ fontSize: '0.72rem', color: 'rgba(74,222,128,0.7)', marginTop: 4 }}>✅ Within 5% — greedy is sufficient</p>
                  )}
                </div>
              </Card>

              {/* Stats cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Greedy */}
                <Card style={{ padding: '18px 20px', borderLeft: '3px solid #6366f1' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                    <span style={{ fontSize: '1.3rem' }}>⚡</span>
                    <h4 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '0.9rem', color: '#818cf8', flex: 1 }}>Greedy Heuristic</h4>
                    <span style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8', fontSize: '0.65rem', fontWeight: 700 }}>USED</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
                    {[
                      { label: 'Score',  value: comparison.greedy_result.total_value },
                      { label: 'Items',  value: comparison.greedy_result.items_count },
                      { label: 'Weight', value: `${comparison.greedy_result.weight_used}kg` },
                    ].map(m => (
                      <div key={m.label} style={{ textAlign: 'center', padding: '10px 8px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ fontSize: '0.72rem', color: '#475569', marginBottom: 4 }}>{m.label}</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'monospace', color: '#818cf8' }}>{m.value}</div>
                      </div>
                    ))}
                  </div>
                  <p style={{ fontSize: '0.72rem', color: '#475569', marginTop: 10 }}>Time: <span style={{ color: '#818cf8', fontFamily: 'monospace' }}>O(n log n)</span> · Space: <span style={{ color: '#818cf8', fontFamily: 'monospace' }}>O(n)</span></p>
                </Card>

                {/* DP */}
                <Card style={{ padding: '18px 20px', borderLeft: '3px solid #22c55e' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                    <span style={{ fontSize: '1.3rem' }}>🧮</span>
                    <h4 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '0.9rem', color: '#4ade80', flex: 1 }}>DP Optimal</h4>
                    <span style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)', color: '#4ade80', fontSize: '0.65rem', fontWeight: 700 }}>REFERENCE</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
                    {[
                      { label: 'Score',  value: comparison.dp_result.total_value },
                      { label: 'Items',  value: comparison.dp_result.items_count },
                      { label: 'Weight', value: `${comparison.dp_result.weight_used}kg` },
                    ].map(m => (
                      <div key={m.label} style={{ textAlign: 'center', padding: '10px 8px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ fontSize: '0.72rem', color: '#475569', marginBottom: 4 }}>{m.label}</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'monospace', color: '#4ade80' }}>{m.value}</div>
                      </div>
                    ))}
                  </div>
                  <p style={{ fontSize: '0.72rem', color: '#475569', marginTop: 10 }}>Time: <span style={{ color: '#4ade80', fontFamily: 'monospace' }}>O(n × W)</span> · Space: <span style={{ color: '#4ade80', fontFamily: 'monospace' }}>O(n × W)</span></p>
                </Card>

                {/* Brute force */}
                <Card style={{ padding: '18px 20px', borderLeft: '3px solid rgba(239,68,68,0.5)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                    <span style={{ fontSize: '1.3rem' }}>💥</span>
                    <h4 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '0.9rem', color: '#f87171', flex: 1 }}>Brute Force</h4>
                    <span style={{ padding: '3px 10px', borderRadius: 999, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171', fontSize: '0.65rem', fontWeight: 700 }}>INFEASIBLE</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
                    {[
                      { label: 'Combos',   value: `2^${comparison.total_items_available}` },
                      { label: 'Total',    value: comparison.brute_force_estimate?.total_combinations?.toExponential(2) || '—' },
                      { label: 'Est. Time',value: (() => {
                        const t = comparison.brute_force_estimate?.estimated_time_seconds;
                        if (!t) return '—';
                        return t > 3600 ? `${(t/3600).toExponential(1)}h` : t > 1 ? `${t.toFixed(1)}s` : `${(t*1000).toFixed(2)}ms`;
                      })() },
                    ].map(m => (
                      <div key={m.label} style={{ textAlign: 'center', padding: '10px 8px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ fontSize: '0.72rem', color: '#475569', marginBottom: 4 }}>{m.label}</div>
                        <div style={{ fontSize: '1rem', fontWeight: 800, fontFamily: 'monospace', color: '#f87171' }}>{m.value}</div>
                      </div>
                    ))}
                  </div>
                  <p style={{ fontSize: '0.72rem', color: 'rgba(239,68,68,0.5)', marginTop: 10 }}>
                    ❌ Exponential O(2ⁿ) — impractical for n={comparison.total_items_available} items
                  </p>
                </Card>

                {/* Academic conclusion */}
                <Card style={{ padding: '16px 20px', background: 'rgba(99,102,241,0.05)', borderColor: 'rgba(99,102,241,0.2)' }}>
                  <h4 style={{ fontSize: '0.72rem', fontWeight: 700, color: '#818cf8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>📚 Academic Conclusion</h4>
                  <p style={{ fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.7 }}>
                    The Greedy Heuristic achieves <strong style={{ color: '#818cf8' }}>{comparison.greedy_percentage}%</strong> of the mathematically optimal solution while running in{' '}
                    <span style={{ fontFamily: 'monospace', color: '#818cf8' }}>O(n log n)</span> vs DP's{' '}
                    <span style={{ fontFamily: 'monospace', color: '#4ade80' }}>O(n × W)</span>. For travel packing where approximate solutions are practically sufficient, greedy offers the best trade-off of speed, explainability, and solution quality.
                  </p>
                </Card>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div style={{ textAlign: 'center', paddingTop: 24, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <p style={{ fontSize: '0.72rem', color: '#334155' }}>Algorithm: Modified Greedy Knapsack Heuristic · References: CLRS Ch.16, Dyer &amp; Frieze (1989)</p>
          <p style={{ fontSize: '0.65rem', color: '#1e293b', marginTop: 4 }}>Built for DAA (Design &amp; Analysis of Algorithms) academic showcase</p>
        </div>
      </div>
    </div>
  );
}

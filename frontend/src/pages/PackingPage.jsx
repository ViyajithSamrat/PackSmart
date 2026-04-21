import { useParams, Link } from 'react-router-dom';
import { useEffect, useState, useCallback } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { getTripById } from '../api/tripApi';
import { runPacking, toggleItem, BASE_URL } from '../api/packingApi';
import BagColumn from '../components/BagColumn';
import ExcludedItems from '../components/ExcludedItems';
import AlgorithmTrace from '../components/AlgorithmTrace';
import CustomItemModal from '../components/CustomItemModal';
import confetti from 'canvas-confetti';

const TRIP_EMOJI = { beach:'🏖️', trek:'🧗', business:'💼', winter:'❄️', general:'🗺️' };
const WEATHER_MAP = {
  rainy:  { icon:'🌧️', label:'Rainy',  color:'#60a5fa' },
  cold:   { icon:'❄️', label:'Cold',   color:'#67e8f9' },
  hot:    { icon:'☀️', label:'Hot',    color:'#fbbf24' },
  normal: { icon:'🌤️', label:'Normal', color:'#4ade80' },
};
const PIE_COLORS = {
  clothing:'#8b5cf6', toiletry:'#ec4899', electronics:'#3b82f6',
  documents:'#f59e0b', misc:'#64748b',
};

/* ── Inline styles – no Tailwind needed ──────────────────────────────────── */
const S = {
  page: {
    minHeight: '100vh',
    paddingTop: 80,
    paddingBottom: 80,
    background: 'var(--bg-base)',
  },
  inner: {
    maxWidth: 1180,
    margin: '0 auto',
    padding: '0 24px',
  },
  /* header */
  backBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    color: 'var(--text-2)',
    fontSize: '0.85rem',
    fontWeight: 500,
    marginBottom: 20,
    cursor: 'pointer',
    textDecoration: 'none',
    transition: 'color 0.2s',
  },
  tripHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 20,
    marginBottom: 32,
  },
  tripEmoji: { fontSize: '3rem', lineHeight: 1, flexShrink: 0, marginTop: 4 },
  tripTitle: {
    fontSize: '2rem',
    fontWeight: 800,
    fontFamily: "'Space Grotesk', sans-serif",
    letterSpacing: '-0.03em',
    lineHeight: 1.1,
    marginBottom: 6,
  },
  tripMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    color: 'var(--text-2)',
    fontSize: '0.875rem',
    flexWrap: 'wrap',
  },
  badgeRow: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  badge: (bg, color, border) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '3px 10px',
    background: bg,
    color,
    border: `1px solid ${border}`,
    borderRadius: 999,
    fontSize: '0.72rem',
    fontWeight: 600,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
  }),
  actionsRow: {
    display: 'flex',
    gap: 10,
    marginLeft: 'auto',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  actionBtn: (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 16px',
    background: active ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.04)',
    color: active ? '#4ade80' : 'var(--text-2)',
    border: `1px solid ${active ? 'rgba(34,197,94,0.25)' : 'rgba(255,255,255,0.1)'}`,
    borderRadius: 8,
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
  }),
  /* stats strip */
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: 12,
    marginBottom: 28,
  },
  statCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 14,
    padding: '18px 14px',
    textAlign: 'center',
    transition: 'border-color 0.2s, transform 0.2s',
  },
  statIcon:  { fontSize: '1.4rem', marginBottom: 6, display: 'block' },
  statValue: (color) => ({
    fontSize: '1.45rem',
    fontWeight: 800,
    fontFamily: "'Space Grotesk', sans-serif",
    color,
    lineHeight: 1,
    marginBottom: 4,
  }),
  statSub:   { fontSize: '0.72rem', color: 'var(--text-2)', marginBottom: 2 },
  statLabel: { fontSize: '0.65rem', color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em' },
  /* main 3-col */
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 320px',
    gap: 16,
    alignItems: 'start',
  },
  sidePanel: { display: 'flex', flexDirection: 'column', gap: 14 },
  card: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 16,
    padding: 20,
  },
  cardTitle: {
    fontSize: '0.75rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    color: 'var(--text-3)',
    marginBottom: 14,
  },
  /* algo info row */
  algoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 0',
    borderBottom: '1px solid rgba(255,255,255,0.05)',
  },
  algoKey: { fontSize: '0.78rem', color: 'var(--text-3)' },
  algoVal: (color) => ({ fontSize: '0.78rem', fontWeight: 700, color, fontFamily: 'monospace', maxWidth: '58%', textAlign: 'right' }),
  /* quick actions */
  qBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: '10px',
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    color: 'var(--text-2)',
    fontSize: '0.85rem',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
    textDecoration: 'none',
    gap: 6,
  },
  /* progress bar */
  progressWrap: { background: 'rgba(255,255,255,0.06)', borderRadius: 99, height: 6, overflow: 'hidden', marginTop: 6 },
  progressBar: (pct, color) => ({
    height: '100%',
    width: `${Math.min(pct, 100)}%`,
    background: color,
    borderRadius: 99,
    transition: 'width 0.6s ease',
  }),
  /* loading */
  loader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    height: '50vh',
  },
  loaderBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    background: 'var(--accent-dim)',
    border: '1px solid rgba(99,102,241,0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '2.2rem',
    animation: 'float 2s ease-in-out infinite',
  },
  loaderTitle: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: '1.25rem',
    fontWeight: 700,
    marginBottom: 4,
  },
  loaderSub: { color: 'var(--text-2)', fontSize: '0.875rem', maxWidth: 340, textAlign: 'center', lineHeight: 1.6 },
  dots: { display: 'flex', gap: 6 },
  dot: (i) => ({
    width: 8, height: 8,
    borderRadius: '50%',
    background: 'var(--accent)',
    animation: `bounce ${0.6 + i * 0.1}s ease-in-out infinite alternate`,
  }),
  /* pie legend */
  legendRow: { display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginTop: 10 },
  legendItem: { display: 'flex', alignItems: 'center', gap: 6 },
  legendDot: (color) => ({ width: 8, height: 8, borderRadius: 2, background: color, flexShrink: 0 }),
  legendText: { fontSize: '0.72rem', color: 'var(--text-2)' },
  legendCount: { fontSize: '0.68rem', color: 'var(--text-3)' },
};

/* bounce keyframe injected once */
if (!document.getElementById('pp-bounce')) {
  const style = document.createElement('style');
  style.id = 'pp-bounce';
  style.textContent = `@keyframes bounce { from { transform: translateY(0); } to { transform: translateY(-8px); } }`;
  document.head.appendChild(style);
}

/* ── Sub-components ──────────────────────────────────────────────────────── */
function Loader() {
  return (
    <div style={S.loader}>
      <div style={S.loaderBox}>🧠</div>
      <div style={{ textAlign: 'center' }}>
        <p style={S.loaderTitle} className="gradient-text">Running Greedy + 2-OPT…</p>
        <p style={S.loaderSub}>
          Sorting by priority/weight ratio, packing essentials first, then optimizing with 2-OPT swaps.
        </p>
      </div>
      <div style={S.dots}>
        {[0,1,2,3,4].map(i => <div key={i} style={S.dot(i)} />)}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub, color }) {
  return (
    <div style={S.statCard}>
      <span style={S.statIcon}>{icon}</span>
      <div style={S.statValue(color)}>{value}</div>
      <div style={S.statSub}>{sub}</div>
      <div style={S.statLabel}>{label}</div>
    </div>
  );
}

function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#0f0f22', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 8, padding: '6px 12px', fontSize: 12 }}>
      <span style={{ fontWeight: 700, color: '#e2e8f0', textTransform: 'capitalize' }}>{payload[0].name}</span>
      <span style={{ color: '#94a3b8', marginLeft: 8 }}>{payload[0].value} items</span>
    </div>
  );
}

/* ── Main page ───────────────────────────────────────────────────────────── */
export default function PackingPage() {
  const { id: tripId } = useParams();
  const [trip,             setTrip]           = useState(null);
  const [result,           setResult]         = useState(null);
  const [loading,          setLoading]        = useState(true);
  const [packing,          setPacking]        = useState(false);
  const [error,            setError]          = useState(null);
  const [weatherCondition, setWeatherCondition] = useState(null);
  const [isChecklistMode,  setChecklistMode]  = useState(false);
  const [isModalOpen,      setModalOpen]      = useState(false);
  const [packedSet,        setPackedSet]      = useState(new Set());

  useEffect(() => {
    getTripById(tripId)
      .then(r  => { setTrip(r.data); setLoading(false); })
      .catch(() => { setError('Trip not found'); setLoading(false); });
  }, [tripId]);

  const executePacking = useCallback(async () => {
    if (!trip) return;
    setPacking(true); setError(null);
    try {
      const res = await runPacking(tripId);
      setResult(res.data);
      const step = res.data?.algorithm_steps?.find(s => s.includes("weather='"));
      if (step) {
        const m = step.match(/weather='(\w+)'/);
        if (m) setWeatherCondition(m[1]);
      }
    } catch (err) {
      setError(err?.response?.data?.detail || 'Algorithm failed');
    } finally { setPacking(false); }
  }, [trip, tripId]);

  useEffect(() => { if (trip && !result) executePacking(); }, [trip]); // eslint-disable-line

  const handleToggle = async (itemId, newIncluded) => {
    await toggleItem(tripId, itemId, newIncluded);
    const r = await runPacking(tripId);
    setResult(r.data);
  };

  const totalPacked = (result?.cabin_bag?.length || 0) + (result?.checked_bag?.length || 0);

  useEffect(() => {
    if (isChecklistMode && totalPacked > 0 && packedSet.size === totalPacked) {
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#4f46e5','#8b5cf6','#ec4899','#10b981'] });
    }
  }, [packedSet.size, isChecklistMode, totalPacked]);

  const handlePackToggle = useCallback((id, checked) => {
    setPackedSet(prev => { const n = new Set(prev); checked ? n.add(id) : n.delete(id); return n; });
  }, []);

  const categoryData = result
    ? Object.entries(
        [...(result.cabin_bag||[]), ...(result.checked_bag||[])].reduce((a, item) => {
          const c = item.category || 'misc'; a[c] = (a[c]||0) + 1; return a;
        }, {})
      ).map(([name, value]) => ({ name, value }))
    : [];

  /* ── States ─────────────────────────────────────────────────────────────── */
  if (loading) return <div style={S.page}><div style={S.inner}><div style={S.loader}><div className="db-spinner" /><span style={{ color: 'var(--text-2)' }}>Loading trip…</span></div></div></div>;

  if (error && !trip) return (
    <div style={S.page}><div style={S.inner}>
      <div style={{ ...S.card, maxWidth: 420, margin: '60px auto', textAlign: 'center' }}>
        <span style={{ fontSize: '3rem', display: 'block', marginBottom: 16 }}>⚠️</span>
        <h2 style={{ color: '#f87171', marginBottom: 12 }}>{error}</h2>
        <Link to="/" className="btn-primary" style={{ display: 'inline-flex' }}>← Back to Dashboard</Link>
      </div>
    </div></div>
  );

  const wx = weatherCondition ? WEATHER_MAP[weatherCondition] : null;
  const totalExcluded = result?.excluded_items?.length || 0;
  const avgEff = (((result?.weight_utilization_cabin||0)+(result?.weight_utilization_checked||0))/2).toFixed(1);

  return (
    <div style={S.page}>
      <div style={S.inner}>

        {/* ── Back ──────────────────────────────────────────────────────────── */}
        <Link to="/" style={S.backBtn}>
          ← Back to Dashboard
        </Link>

        {/* ── Trip header ───────────────────────────────────────────────────── */}
        <div style={S.tripHeader}>
          <span style={S.tripEmoji}>{TRIP_EMOJI[trip?.trip_type] || '🗺️'}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={S.tripTitle} className="gradient-text">{trip?.name}</h1>
            <div style={S.tripMeta}>
              <span>📍 {trip?.destination}</span>
              {trip?.travel_date && (
                <>
                  <span style={{ color: 'var(--text-3)' }}>·</span>
                  <span>{new Date(trip.travel_date).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                </>
              )}
            </div>
            <div style={S.badgeRow}>
              <span style={S.badge('rgba(99,102,241,0.12)','#818cf8','rgba(99,102,241,0.25)')}>
                {TRIP_EMOJI[trip?.trip_type]} {trip?.trip_type}
              </span>
              {wx && (
                <span style={S.badge(`${wx.color}18`, wx.color, `${wx.color}40`)}>
                  {wx.icon} {wx.label}
                </span>
              )}
              <span style={S.badge('rgba(255,255,255,0.05)','#94a3b8','rgba(255,255,255,0.1)')}>
                🗓 {trip?.duration_days} day{trip?.duration_days !== 1 ? 's' : ''}
              </span>
              <span style={S.badge('rgba(255,255,255,0.05)','#94a3b8','rgba(255,255,255,0.1)')}>
                ✈ {trip?.airline?.replace(/_/g,' ')}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          {result && (
            <div style={S.actionsRow}>
              <button
                style={S.actionBtn(isChecklistMode)}
                onClick={() => setChecklistMode(v => !v)}
              >
                ✓ Checklist
              </button>
              <a
                href={`${BASE_URL}/export/${tripId}/pdf`}
                download
                style={S.actionBtn(false)}
              >
                📄 PDF
              </a>
              <button
                style={{ ...S.actionBtn(false), borderColor: 'rgba(99,102,241,0.25)', color: '#818cf8' }}
                onClick={() => setModalOpen(true)}
              >
                + Add Item
              </button>
            </div>
          )}
        </div>

        {/* ── Loader ────────────────────────────────────────────────────────── */}
        {packing && !result && <Loader />}

        {/* ── Error banner ──────────────────────────────────────────────────── */}
        {error && result && (
          <div style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:10, padding:'12px 16px', color:'#f87171', fontSize:'0.875rem', marginBottom:20 }}>
            ⚠ {error}
          </div>
        )}

        {/* ── Results ───────────────────────────────────────────────────────── */}
        {result && !packing && (
          <>
            {/* Stats strip */}
            <div style={S.statsGrid}>
              <StatCard icon="🧳" label="Cabin Weight"   value={`${result.total_cabin_weight}kg`}   sub={`${result.weight_utilization_cabin}% used`}   color="#818cf8" />
              <StatCard icon="🛄" label="Checked Weight" value={`${result.total_checked_weight}kg`} sub={`${result.weight_utilization_checked}% used`} color="#a78bfa" />
              <StatCard icon="✅" label="Total Packed"   value={totalPacked}                         sub="items included"                               color="#4ade80" />
              <StatCard icon="📦" label="Excluded"       value={totalExcluded}                       sub="didn't fit"                                   color="#fbbf24" />
              <StatCard icon="⚡" label="Efficiency"     value={`${avgEff}%`}                        sub="weight utilization"                           color="#22d3ee" />
            </div>

            {/* 3-column layout */}
            <div style={S.mainGrid}>

              {/* Cabin bag */}
              <BagColumn
                title="🧳 Cabin Bag"
                items={result.cabin_bag}
                used={result.total_cabin_weight}
                limit={trip?.weight_limit_cabin || 0}
                onToggle={handleToggle}
                accent="indigo"
                checklistMode={isChecklistMode}
                packedSet={packedSet}
                onPackToggle={handlePackToggle}
              />

              {/* Checked bag */}
              <BagColumn
                title="🛄 Checked Bag"
                items={result.checked_bag}
                used={result.total_checked_weight}
                limit={trip?.weight_limit_checked || 0}
                onToggle={handleToggle}
                accent="violet"
                emptyMsg="No checked bag for this trip"
                checklistMode={isChecklistMode}
                packedSet={packedSet}
                onPackToggle={handlePackToggle}
              />

              {/* Right sidebar */}
              <div style={S.sidePanel}>

                {/* Category donut */}
                {categoryData.length > 0 && (
                  <div style={S.card}>
                    <p style={S.cardTitle}>📊 Category Breakdown</p>
                    <div style={{ height: 160 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={categoryData} cx="50%" cy="50%"
                            innerRadius={38} outerRadius={62}
                            paddingAngle={3} dataKey="value" stroke="none"
                          >
                            {categoryData.map(e => (
                              <Cell key={e.name} fill={PIE_COLORS[e.name] || '#475569'} />
                            ))}
                          </Pie>
                          <Tooltip content={<PieTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div style={S.legendRow}>
                      {categoryData.map(d => (
                        <div key={d.name} style={S.legendItem}>
                          <div style={S.legendDot(PIE_COLORS[d.name] || '#475569')} />
                          <span style={S.legendText}>{d.name}</span>
                          <span style={S.legendCount}>({d.value})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Weight bars */}
                <div style={S.card}>
                  <p style={S.cardTitle}>⚖ Weight Usage</p>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.78rem', marginBottom:4, color:'var(--text-2)' }}>
                      <span>Cabin</span>
                      <span style={{ color:'#818cf8', fontWeight:700 }}>{result.total_cabin_weight}kg / {trip?.weight_limit_cabin}kg</span>
                    </div>
                    <div style={S.progressWrap}>
                      <div style={S.progressBar(result.weight_utilization_cabin, 'linear-gradient(90deg,#6366f1,#8b5cf6)')} />
                    </div>
                  </div>
                  <div>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.78rem', marginBottom:4, color:'var(--text-2)' }}>
                      <span>Checked</span>
                      <span style={{ color:'#a78bfa', fontWeight:700 }}>{result.total_checked_weight}kg / {trip?.weight_limit_checked}kg</span>
                    </div>
                    <div style={S.progressWrap}>
                      <div style={S.progressBar(result.weight_utilization_checked, 'linear-gradient(90deg,#8b5cf6,#ec4899)')} />
                    </div>
                  </div>
                </div>

                {/* Algorithm info */}
                {result.algorithm_info && (
                  <div style={S.card}>
                    <p style={S.cardTitle}>🧠 Algorithm</p>
                    <div style={S.algoRow}>
                      <span style={S.algoKey}>Type</span>
                      <span style={S.algoVal('#818cf8')}>{result.algorithm_info.type}</span>
                    </div>
                    <div style={S.algoRow}>
                      <span style={S.algoKey}>Time (greedy)</span>
                      <span style={S.algoVal('#4ade80')}>{result.algorithm_info.time_greedy_ms}ms</span>
                    </div>
                    <div style={S.algoRow}>
                      <span style={S.algoKey}>Time (2-OPT)</span>
                      <span style={S.algoVal('#22d3ee')}>{result.algorithm_info.time_optimization_ms}ms</span>
                    </div>
                    <div style={{ ...S.algoRow, borderBottom: 'none' }}>
                      <span style={S.algoKey}>Total</span>
                      <span style={S.algoVal('#fbbf24')}>{result.algorithm_info.time_total_ms}ms</span>
                    </div>
                    {result.algorithm_info.note && (
                      <p style={{ fontSize:'0.72rem', color:'var(--text-3)', marginTop:10, lineHeight:1.6 }}>
                        {result.algorithm_info.note}
                      </p>
                    )}
                  </div>
                )}

                {/* Quick actions */}
                <div style={S.card}>
                  <p style={S.cardTitle}>⚙ Quick Actions</p>
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    <button style={S.qBtn} onClick={executePacking} disabled={packing}>
                      🔄 Re-run Algorithm
                    </button>
                    <Link to="/" style={S.qBtn}>
                      ← Back to Dashboard
                    </Link>
                  </div>
                </div>

              </div>
            </div>

            {/* Excluded items */}
            <div style={{ marginTop: 20 }}>
              <ExcludedItems items={result.excluded_items} onToggle={handleToggle} />
            </div>

            {/* Algorithm trace */}
            <div style={{ marginTop: 16 }}>
              <AlgorithmTrace steps={result.algorithm_steps} />
            </div>
          </>
        )}
      </div>

      <CustomItemModal
        isOpen={isModalOpen}
        onClose={() => setModalOpen(false)}
        onAdded={executePacking}
      />
    </div>
  );
}

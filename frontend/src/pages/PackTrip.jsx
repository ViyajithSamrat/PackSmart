import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getTripById } from '../api/tripApi';
import axios from 'axios';

const BASE = 'http://localhost:8000/api/v1';

export default function PackTrip() {
  const { id } = useParams();
  const [trip, setTrip] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [packing, setPacking] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    getTripById(id)
      .then(res => { setTrip(res.data); setLoading(false); })
      .catch(() => { setError('Trip not found'); setLoading(false); });
  }, [id]);

  const runPack = async () => {
    setPacking(true);
    setError(null);
    try {
      const res = await axios.post(`${BASE}/pack/${id}`);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Packing failed');
    } finally {
      setPacking(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen pt-24 flex items-center justify-center">
      <div className="text-slate-400 flex items-center gap-3">
        <svg className="w-6 h-6 animate-spin text-indigo-400" fill="none" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"/>
          <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" className="opacity-75"/>
        </svg>
        Loading trip…
      </div>
    </div>
  );

  if (error && !trip) return (
    <div className="min-h-screen pt-24 flex items-center justify-center">
      <div className="glass-card p-10 text-center max-w-md mx-4">
        <div className="text-5xl mb-4">⚠️</div>
        <h1 className="font-display text-xl font-bold text-red-400 mb-4">{error}</h1>
        <Link to="/" className="btn-primary">← Back to Dashboard</Link>
      </div>
    </div>
  );

  const TRIP_EMOJIS = { beach:'🏖️', trek:'🧗', business:'💼', winter:'❄️', general:'🗺️' };

  return (
    <div className="min-h-screen pt-20 pb-16">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="hero-glow w-96 h-96 bg-indigo-600 top-0 left-0" />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 relative">
        {/* Header */}
        <div className="mb-8 fade-in-up">
          <Link to="/" className="btn-ghost text-sm mb-4 inline-flex">← Dashboard</Link>
          <div className="flex items-start gap-4 mt-2">
            <span className="text-5xl">{TRIP_EMOJIS[trip?.trip_type] || '🗺️'}</span>
            <div>
              <h1 className="font-display text-3xl font-bold gradient-text">{trip?.name}</h1>
              <p className="text-slate-400 mt-1">📍 {trip?.destination}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="badge border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
                  Cabin: {trip?.weight_limit_cabin}kg
                </span>
                <span className="badge border border-violet-500/30 bg-violet-500/10 text-violet-400">
                  Checked: {trip?.weight_limit_checked > 0 ? `${trip.weight_limit_checked}kg` : 'None'}
                </span>
                <span className="badge border border-slate-500/30 bg-slate-500/10 text-slate-400">
                  {trip?.duration_days} days
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Pack button */}
        {!result && (
          <div className="glass-card p-8 text-center mb-8 fade-in-up-delay-1">
            <div className="text-6xl mb-4 float">🧠</div>
            <h2 className="font-display text-xl font-bold text-slate-200 mb-2">Ready to run the algorithm?</h2>
            <p className="text-slate-400 text-sm mb-6 max-w-md mx-auto">
              Our Modified Greedy Knapsack algorithm will analyze all items and build the optimal packing list for your trip.
            </p>
            <button onClick={runPack} disabled={packing} className="btn-primary px-10 py-3 pulse-glow">
              {packing ? (
                <>
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"/>
                    <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" className="opacity-75"/>
                  </svg>
                  <span>Optimizing…</span>
                </>
              ) : <span>⚡ Run Packing Algorithm</span>}
            </button>
            {error && <p className="text-red-400 text-sm mt-4">⚠ {error}</p>}
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-6 fade-in-up">
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Cabin Weight', value: `${result.total_cabin_weight}kg`, sub: `${result.weight_utilization_cabin}% used`, color: 'text-indigo-400' },
                { label: 'Checked Weight', value: `${result.total_checked_weight}kg`, sub: `${result.weight_utilization_checked}% used`, color: 'text-violet-400' },
                { label: 'Cabin Items', value: result.cabin_bag?.length || 0, sub: 'items packed', color: 'text-emerald-400' },
                { label: 'Excluded', value: result.excluded_items?.length || 0, sub: 'items left out', color: 'text-amber-400' },
              ].map(s => (
                <div key={s.label} className="glass-card p-4 text-center">
                  <div className={`text-2xl font-bold font-display ${s.color}`}>{s.value}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{s.sub}</div>
                  <div className="text-[11px] text-slate-600 mt-1">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Bags */}
            {[
              { label: '🧳 Cabin Bag', items: result.cabin_bag, color: 'text-indigo-400' },
              { label: '🛄 Checked Bag', items: result.checked_bag, color: 'text-violet-400' },
            ].map(bag => bag.items?.length > 0 && (
              <div key={bag.label} className="glass-card p-6">
                <h3 className={`font-display font-bold text-lg mb-4 ${bag.color}`}>{bag.label}</h3>
                <div className="space-y-2">
                  {bag.items.map(item => (
                    <div key={item.item_id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-gray-950/50 hover:bg-gray-950/80 transition-colors">
                      <div className="flex items-center gap-2">
                        {item.is_essential && <span className="text-yellow-400 text-xs">★</span>}
                        <span className="text-slate-200 text-sm font-medium">{item.name}</span>
                        <span className="text-[10px] text-slate-600 capitalize px-1.5 py-0.5 bg-gray-800 rounded">{item.category}</span>
                      </div>
                      <span className="text-slate-400 text-xs font-mono">{item.weight_kg}kg</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <button onClick={runPack} disabled={packing} className="btn-ghost w-full">
              🔄 Re-run Algorithm
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

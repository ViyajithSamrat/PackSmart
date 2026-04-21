import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createTrip, getAirlines } from '../api/tripApi';
import { getWeather } from '../api/weatherApi';

const TRIP_TYPES = [
  { value: 'beach',    emoji: '🏖️', label: 'Beach',    desc: 'Swimwear & sunscreen' },
  { value: 'trek',     emoji: '🧗', label: 'Trek',     desc: 'Hiking & layers' },
  { value: 'business', emoji: '💼', label: 'Business', desc: 'Professional attire' },
  { value: 'winter',   emoji: '❄️', label: 'Winter',   desc: 'Warm clothing' },
  { value: 'general',  emoji: '🗺️', label: 'General',  desc: 'Mixed activities' },
];

const WEATHER = {
  rainy:  { icon: '🌧️', label: 'Rainy',  color: '#60a5fa' },
  cold:   { icon: '❄️', label: 'Cold',   color: '#67e8f9' },
  hot:    { icon: '☀️', label: 'Hot',    color: '#fbbf24' },
  normal: { icon: '🌤️', label: 'Normal', color: '#4ade80' },
};

function validate(form) {
  const e = {};
  if (!form.name.trim())        e.name        = 'Trip name is required';
  if (!form.destination.trim()) e.destination = 'Destination is required';
  if (!form.travel_date)        e.travel_date = 'Travel date is required';
  else if (new Date(form.travel_date) <= new Date()) e.travel_date = 'Must be a future date';
  if (!form.duration_days || Number(form.duration_days) < 1) e.duration_days = 'At least 1 day';
  if (!form.trip_type)          e.trip_type   = 'Select a trip type';
  if (!form.airline)            e.airline     = 'Select an airline';
  if (!form.weight_limit_cabin || Number(form.weight_limit_cabin) <= 0)
    e.weight_limit_cabin = 'Enter cabin weight limit';
  return e;
}

export default function CreateTrip() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', destination: '', travel_date: '', duration_days: '',
    trip_type: '', airline: '', weight_limit_cabin: '', weight_limit_checked: 0,
  });
  const [errors,         setErrors]         = useState({});
  const [submitting,     setSubmitting]      = useState(false);
  const [submitError,    setSubmitError]     = useState(null);
  const [airlinePresets, setAirlinePresets]  = useState({});
  const [weather,        setWeather]         = useState(null);   // string key
  const [wxLoading,      setWxLoading]       = useState(false);

  useEffect(() => {
    getAirlines().then(r => setAirlinePresets(r.data || {})).catch(() => {});
  }, []);

  const set = (field, value) => {
    setForm(f => ({ ...f, [field]: value }));
    if (errors[field]) setErrors(e => { const n = { ...e }; delete n[field]; return n; });
  };

  const handleAirline = (airline) => {
    const preset = airlinePresets[airline];
    setForm(f => ({
      ...f,
      airline,
      weight_limit_cabin:   preset?.cabin   ?? f.weight_limit_cabin,
      weight_limit_checked: preset?.checked ?? f.weight_limit_checked,
    }));
    setErrors(e => { const n = { ...e }; delete n.airline; delete n.weight_limit_cabin; return n; });
  };

  const fetchWeather = async () => {
    if (!form.destination.trim() || !form.travel_date) return;
    setWxLoading(true);
    setWeather(null);
    try {
      const res = await getWeather(form.destination.trim(), form.travel_date);
      const cond = res.data?.weather?.weather_condition || res.data?.weather_condition;
      if (cond) setWeather(cond);
    } catch { /* silent */ }
    finally { setWxLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload = {
        ...form,
        duration_days:        Number(form.duration_days),
        weight_limit_cabin:   Number(form.weight_limit_cabin),
        weight_limit_checked: Number(form.weight_limit_checked),
      };
      const res = await createTrip(payload);
      navigate(`/pack/${res.data.id}`);
    } catch (err) {
      const msg = err.response?.data?.detail;
      setSubmitError(
        typeof msg === 'string' ? msg
        : Array.isArray(msg) ? msg.map(m => m.msg).join(', ')
        : 'Failed to create trip. Check all fields.'
      );
    } finally { setSubmitting(false); }
  };

  const today = new Date().toISOString().split('T')[0];
  const wx    = weather ? WEATHER[weather] : null;

  return (
    <div className="ct-wrap">
      {/* Header */}
      <div className="ct-header">
        <h1 className="gradient-text">Plan Your Trip</h1>
        <p>Smart packing starts with great planning</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="ct-form">

        {/* ── Trip Details ──────────────────────────────────────────────────── */}
        <div className="ct-section">
          <p className="ct-section-title">Trip Details</p>

          <div className="ct-field">
            <label className="ct-label">Trip Name *</label>
            <input
              className={`ct-input${errors.name ? ' ct-error' : ''}`}
              type="text"
              placeholder="e.g. Goa Beach Vacation"
              value={form.name}
              onChange={e => set('name', e.target.value)}
            />
            {errors.name && <span className="ct-err">{errors.name}</span>}
          </div>

          <div className="ct-field">
            <label className="ct-label">Destination *</label>
            <input
              className={`ct-input${errors.destination ? ' ct-error' : ''}`}
              type="text"
              placeholder="e.g. Goa, Paris, Dubai"
              value={form.destination}
              onChange={e => set('destination', e.target.value)}
              onBlur={fetchWeather}
            />
            {errors.destination && <span className="ct-err">{errors.destination}</span>}
            {wxLoading && (
              <div className="ct-weather" style={{ color: '#9ca3af' }}>
                ⏳ Fetching weather…
              </div>
            )}
            {wx && !wxLoading && (
              <div className="ct-weather" style={{ color: wx.color, borderLeftColor: wx.color }}>
                {wx.icon} {wx.label} weather — list will be optimized accordingly
              </div>
            )}
          </div>

          <div className="ct-row">
            <div className="ct-field">
              <label className="ct-label">Travel Date *</label>
              <input
                className={`ct-input${errors.travel_date ? ' ct-error' : ''}`}
                type="date"
                min={today}
                value={form.travel_date}
                onChange={e => { set('travel_date', e.target.value); fetchWeather(); }}
                style={{ colorScheme: 'dark' }}
              />
              {errors.travel_date && <span className="ct-err">{errors.travel_date}</span>}
            </div>
            <div className="ct-field">
              <label className="ct-label">Duration (days) *</label>
              <input
                className={`ct-input${errors.duration_days ? ' ct-error' : ''}`}
                type="number" min="1" max="365"
                placeholder="e.g. 7"
                value={form.duration_days}
                onChange={e => set('duration_days', e.target.value)}
              />
              {errors.duration_days && <span className="ct-err">{errors.duration_days}</span>}
            </div>
          </div>
        </div>

        {/* ── Trip Type ─────────────────────────────────────────────────────── */}
        <div className="ct-section">
          <p className="ct-section-title">Trip Type *</p>
          <div className="ct-type-grid">
            {TRIP_TYPES.map(t => (
              <label
                key={t.value}
                className={`ct-type-opt${form.trip_type === t.value ? ' selected' : ''}`}
              >
                <input
                  type="radio" name="trip_type" value={t.value}
                  checked={form.trip_type === t.value}
                  onChange={e => set('trip_type', e.target.value)}
                  style={{ display: 'none' }}
                />
                <div className="ct-type-card">
                  <span className="ct-type-emoji">{t.emoji}</span>
                  <div className="ct-type-label">{t.label}</div>
                  <div className="ct-type-desc">{t.desc}</div>
                </div>
              </label>
            ))}
          </div>
          {errors.trip_type && <span className="ct-err">{errors.trip_type}</span>}
        </div>

        {/* ── Luggage Limits ────────────────────────────────────────────────── */}
        <div className="ct-section">
          <p className="ct-section-title">Luggage Limits</p>

          <div className="ct-field">
            <label className="ct-label">Airline *</label>
            <select
              className={`ct-input${errors.airline ? ' ct-error' : ''}`}
              value={form.airline}
              onChange={e => handleAirline(e.target.value)}
            >
              <option value="">Select airline…</option>
              {Object.entries(airlinePresets).map(([k, v]) => (
                <option key={k} value={k}>
                  {k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  {' '}— {v.cabin}kg cabin / {v.checked}kg checked
                </option>
              ))}
              <option value="custom">Custom</option>
            </select>
            {errors.airline && <span className="ct-err">{errors.airline}</span>}
            <span style={{ color: 'var(--text-3)', fontSize: '0.78rem', marginTop: 2 }}>
              Airline selection auto-fills the weight limits below
            </span>
          </div>

          <div className="ct-row">
            <div className="ct-field">
              <label className="ct-label">Cabin Limit (kg) *</label>
              <input
                className={`ct-input${errors.weight_limit_cabin ? ' ct-error' : ''}`}
                type="number" min="0" step="0.5"
                placeholder="e.g. 7"
                value={form.weight_limit_cabin}
                onChange={e => set('weight_limit_cabin', e.target.value)}
              />
              {errors.weight_limit_cabin && <span className="ct-err">{errors.weight_limit_cabin}</span>}
            </div>
            <div className="ct-field">
              <label className="ct-label">Checked Limit (kg)</label>
              <input
                className="ct-input"
                type="number" min="0" step="0.5"
                placeholder="0 if none"
                value={form.weight_limit_checked}
                onChange={e => set('weight_limit_checked', e.target.value)}
              />
            </div>
          </div>
        </div>

        {submitError && (
          <div className="ct-form-error">⚠ {submitError}</div>
        )}

        <button type="submit" disabled={submitting} className="ct-submit">
          {submitting ? 'Creating…' : '🚀 Optimize My Packing'}
        </button>
      </form>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, TrendingUp, MapPin, Calendar } from 'lucide-react';
import { getAllTrips, deleteTrip } from '../api/tripApi';
import TripCard from '../components/TripCard';

export default function Dashboard() {
  const [trips, setTrips]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadTrips(); }, []);

  const loadTrips = async () => {
    try {
      const res = await getAllTrips();
      setTrips(res.data || []);
    } catch { /* toast shown by interceptor */ }
    finally  { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this trip? This cannot be undone.')) return;
    try {
      await deleteTrip(id);
      setTrips(prev => prev.filter(t => t.id !== id));
    } catch { /* toast shown */ }
  };

  /* ── Loading ──────────────────────────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="db-loading">
        <div className="db-spinner" />
        Loading your trips…
      </div>
    );
  }

  /* ── Empty state ──────────────────────────────────────────────────────────── */
  if (trips.length === 0) {
    return (
      <div className="dashboard-wrap">
        <div className="db-header">
          <div className="db-header-title">
            <h1 className="gradient-text">PackSmart</h1>
            <p>Optimize every gram, maximize every adventure</p>
          </div>
          <Link to="/trip/new" className="db-new-btn">
            <Plus size={18} /> Plan Your First Trip
          </Link>
        </div>

        <div className="db-empty">
          <span className="db-empty-icon">✈️</span>
          <h2>No trips yet</h2>
          <p>Create your first smart packing list — powered by advanced algorithms</p>
          <Link to="/trip/new" className="btn-primary" style={{ marginTop: 8 }}>
            <Plus size={16} /> Create Trip
          </Link>
        </div>
      </div>
    );
  }

  /* ── Trips dashboard ──────────────────────────────────────────────────────── */
  const stats = {
    total:        trips.length,
    destinations: new Set(trips.map(t => t.destination)).size,
    days:         trips.reduce((s, t) => s + t.duration_days, 0),
  };

  return (
    <div className="dashboard-wrap">
      {/* Header */}
      <div className="db-header">
        <div className="db-header-title">
          <h1 className="gradient-text">PackSmart</h1>
          <p>Optimize every gram, maximize every adventure</p>
        </div>
        <Link to="/trip/new" className="db-new-btn">
          <Plus size={18} /> New Trip
        </Link>
      </div>

      {/* Stats row */}
      <div className="db-stats">
        <div className="db-stat-card">
          <div className="db-stat-icon"><TrendingUp size={20} /></div>
          <div>
            <p className="db-stat-label">Total Trips</p>
            <p className="db-stat-value">{stats.total}</p>
          </div>
        </div>
        <div className="db-stat-card">
          <div className="db-stat-icon"><MapPin size={20} /></div>
          <div>
            <p className="db-stat-label">Destinations</p>
            <p className="db-stat-value">{stats.destinations}</p>
          </div>
        </div>
        <div className="db-stat-card">
          <div className="db-stat-icon"><Calendar size={20} /></div>
          <div>
            <p className="db-stat-label">Total Days</p>
            <p className="db-stat-value">{stats.days}</p>
          </div>
        </div>
      </div>

      {/* Trips grid */}
      <p className="db-trips-label">Your Trips — {stats.total}</p>
      <div className="db-grid">
        {trips.map(trip => (
          <TripCard key={trip.id} trip={trip} onDelete={handleDelete} />
        ))}
      </div>
    </div>
  );
}

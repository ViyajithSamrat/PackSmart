import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Package, Calendar, MapPin, ArrowRight } from 'lucide-react';

const EMOJI = {
  beach: '🏖️', trek: '🧗', business: '💼', winter: '❄️', general: '🗺️',
};

export default function TripCard({ trip, onDelete }) {
  const travelDate = new Date(trip.travel_date);
  const daysUntil  = Math.ceil((travelDate - new Date()) / 864e5);
  const dateStr    = travelDate.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  const airlineLabel = trip.airline
    ? trip.airline.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
    : 'Custom';

  return (
    <div className="tc">
      {/* Header */}
      <div className="tc-header">
        <div className="tc-left">
          <span className="tc-emoji">{EMOJI[trip.trip_type] ?? '🗺️'}</span>
          <div style={{ minWidth: 0 }}>
            <p className="tc-name">{trip.name}</p>
            <p className="tc-dest">
              <MapPin size={12} />
              {trip.destination}
            </p>
          </div>
        </div>
        <button
          className="tc-del"
          onClick={() => onDelete(trip.id)}
          title="Delete trip"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Divider */}
      <div className="tc-divider" />

      {/* Meta */}
      <div className="tc-meta">
        <div className="tc-meta-row">
          <Calendar size={13} />
          <span>{dateStr}</span>
          {daysUntil > 0 && (
            <span className="tc-days-badge">In {daysUntil}d</span>
          )}
        </div>
        <div className="tc-meta-row">
          <Package size={13} />
          <span>{trip.duration_days} {trip.duration_days === 1 ? 'day' : 'days'}</span>
        </div>
      </div>

      {/* Airline & weight */}
      <div className="tc-footer">
        <span className="tc-airline-pill">{airlineLabel}</span>
        {trip.weight_limit_cabin != null && (
          <span className="tc-weight">
            {trip.weight_limit_cabin}kg cabin
            {trip.weight_limit_checked > 0 && ` / ${trip.weight_limit_checked}kg checked`}
          </span>
        )}
      </div>

      {/* CTA */}
      <Link to={`/pack/${trip.id}`} className="tc-btn">
        Pack Now <ArrowRight size={15} />
      </Link>
    </div>
  );
}

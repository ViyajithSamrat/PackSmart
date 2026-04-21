import { useParams, Link } from 'react-router-dom';

export default function TripDetails() {
  const { id } = useParams();
  return (
    <div className="min-h-screen pt-24 flex items-center justify-center">
      <div className="glass-card p-10 text-center max-w-md mx-4">
        <div className="text-5xl mb-4">🗺️</div>
        <h1 className="font-display text-2xl font-bold gradient-text mb-2">Trip Details</h1>
        <p className="text-slate-400 mb-6">Trip #{id} details page — coming soon.</p>
        <Link to="/" className="btn-primary">← Back to Dashboard</Link>
      </div>
    </div>
  );
}

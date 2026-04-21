import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function Home() {
  const [trips, setTrips] = useState([]);

  useEffect(() => {
    api.get('/trips/').then(res => setTrips(res.data)).catch(console.error);
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-gray-900 mb-6">Upcoming Trips</h1>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {trips.map(trip => (
          <Link key={trip.id} to={`/trip/${trip.id}`} className="block block p-6 bg-white rounded-lg shadow hover:bg-gray-50">
            <h3 className="text-xl font-semibold mb-2">{trip.name}</h3>
            <p className="text-gray-600 mb-4">{trip.destination} • {trip.duration_days} Days</p>
            <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
              {trip.trip_type}
            </span>
          </Link>
        ))}
        {trips.length === 0 && (
          <p className="text-gray-500 col-span-3">No trips found. <Link to="/trip/new" className="text-indigo-600 hover:text-indigo-500">Create one!</Link></p>
        )}
      </div>
    </div>
  );
}

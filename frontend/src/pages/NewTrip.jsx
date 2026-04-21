import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function NewTrip() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    destination: '',
    trip_type: 'general',
    duration_days: 1,
    travel_date: new Date().toISOString().split('T')[0],
    airline: '',
    weight_limit_cabin: 7.0,
    weight_limit_checked: 20.0
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/trips/', formData);
      navigate(`/trip/${res.data.id}`);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow">
      <h2 className="text-2xl font-bold mb-6">Plan a New Trip</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700">Trip Name</label>
          <input type="text" required className="mt-1 block w-full rounded-md border-gray-300 border p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Destination</label>
            <input type="text" required className="mt-1 block w-full rounded-md border-gray-300 border p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" value={formData.destination} onChange={e => setFormData({...formData, destination: e.target.value})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Type</label>
            <select className="mt-1 block w-full rounded-md border-gray-300 border p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" value={formData.trip_type} onChange={e => setFormData({...formData, trip_type: e.target.value})}>
              <option value="beach">Beach</option>
              <option value="trek">Trek</option>
              <option value="business">Business</option>
              <option value="winter">Winter</option>
              <option value="general">General</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Duration (Days)</label>
            <input type="number" min="1" required className="mt-1 block w-full rounded-md border-gray-300 border p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" value={formData.duration_days} onChange={e => setFormData({...formData, duration_days: parseInt(e.target.value)})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Travel Date</label>
            <input type="date" required className="mt-1 block w-full rounded-md border-gray-300 border p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" value={formData.travel_date} onChange={e => setFormData({...formData, travel_date: e.target.value})} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Airline</label>
          <input type="text" required className="mt-1 block w-full rounded-md border-gray-300 border p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" value={formData.airline} onChange={e => setFormData({...formData, airline: e.target.value})} />
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Cabin Weight Limit (kg)</label>
            <input type="number" step="0.1" required className="mt-1 block w-full rounded-md border-gray-300 border p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" value={formData.weight_limit_cabin} onChange={e => setFormData({...formData, weight_limit_cabin: parseFloat(e.target.value)})} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Checked Weight Limit (kg)</label>
            <input type="number" step="0.1" required className="mt-1 block w-full rounded-md border-gray-300 border p-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" value={formData.weight_limit_checked} onChange={e => setFormData({...formData, weight_limit_checked: parseFloat(e.target.value)})} />
          </div>
        </div>
        <button type="submit" className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
          Create Trip
        </button>
      </form>
    </div>
  );
}

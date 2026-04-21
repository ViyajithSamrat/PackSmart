import api from './axiosInstance';

export const createTrip  = (data)   => api.post('/trips', data);
export const getAllTrips = ()       => api.get('/trips');
export const getTripById = (id)     => api.get(`/trips/${id}`);
export const updateTrip  = (id, data) => api.put(`/trips/${id}`, data);
export const deleteTrip  = (id)     => api.delete(`/trips/${id}`);
export const getAirlines = ()       => api.get('/trips/airlines');

export default api;

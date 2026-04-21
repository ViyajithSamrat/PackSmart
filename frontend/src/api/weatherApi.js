import api from './axiosInstance';

export const getWeather = (city, date) =>
  api.get(`/weather`, { params: { city, date } });

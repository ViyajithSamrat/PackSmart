import api from './axiosInstance';

export const getAlgorithmInfo = () =>
  api.get(`/algorithm/algorithm-info`);

export const getAlgorithmComparison = (tripId) =>
  api.get(`/algorithm/compare/${tripId}`);

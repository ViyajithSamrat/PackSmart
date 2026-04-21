import api from './axiosInstance';

export const BASE_URL = api.defaults.baseURL;

export const runPacking = (tripId) =>
  api.post(`/pack/${tripId}`);

export const getPackingResult = (tripId) =>
  api.get(`/pack/${tripId}/result`);

export const getPackingSummary = (tripId) =>
  api.get(`/pack/${tripId}/summary`);

export const toggleItem = (tripId, itemId, included, bagType) =>
  api.patch(`/pack/${tripId}/item/${itemId}`, {
    included,
    ...(bagType ? { bag_type: bagType } : {}),
  });

export const createItem = (itemData) => 
  api.post(`/items/`, itemData);

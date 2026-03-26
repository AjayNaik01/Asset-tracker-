import { apiFetch } from './apiClient';
import type { Location } from '../types';

export const locationService = {
  getLocations: (token: string) =>
    apiFetch('/locations', { token }),

  createLocation: (token: string, data: Partial<Location>) =>
    apiFetch('/locations', { method: 'POST', token, body: JSON.stringify(data) }),

  updateLocation: (token: string, id: string, data: Partial<Location>) =>
    apiFetch(`/locations/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),

  deleteLocation: (token: string, id: string) =>
    apiFetch(`/locations/${id}`, { method: 'DELETE', token }),
};

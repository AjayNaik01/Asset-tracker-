import { apiFetch } from './apiClient';
import type { Asset } from '../types';

export const assetService = {
  getAssets: (token: string, params: { page?: number; limit?: number; search?: string }) =>
    apiFetch('/assets', { token, params }),

  createAsset: (token: string, data: Partial<Asset>) =>
    apiFetch('/assets', { method: 'POST', token, body: JSON.stringify(data) }),

  updateAsset: (token: string, id: string, data: Partial<Asset>) =>
    apiFetch(`/assets/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),

  deleteAsset: (token: string, id: string) =>
    apiFetch(`/assets/${id}`, { method: 'DELETE', token }),

  scanAsset: (token: string, qrCode: string) =>
    apiFetch(`/assets/scan/${qrCode}`, { token }),

  getAssetHistory: (token: string, id: string) =>
    apiFetch(`/assets/${id}/history`, { token }),
};

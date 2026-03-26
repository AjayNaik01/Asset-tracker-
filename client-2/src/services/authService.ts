import { apiFetch } from './apiClient';
import type { User, LoginCredentials } from '../types';

export const authService = {
  login: (credentials: LoginCredentials) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),

  getUsers: (token: string) =>
    apiFetch('/users', { token }),

  createUser: (token: string, data: Partial<User>) =>
    apiFetch('/users', { method: 'POST', token, body: JSON.stringify(data) }),

  updateUser: (token: string, id: string, data: Partial<User>) =>
    apiFetch(`/users/${id}`, { method: 'PUT', token, body: JSON.stringify(data) }),

  deleteUser: (token: string, id: string) =>
    apiFetch(`/users/${id}`, { method: 'DELETE', token }),

  updateUserRole: (token: string, id: string, role: string) =>
    apiFetch(`/users/${id}/role`, { method: 'PUT', token, body: JSON.stringify({ role }) }),

  updateUserStatus: (token: string, id: string, isActive: boolean) =>
    apiFetch(`/users/${id}/status`, { method: 'PUT', token, body: JSON.stringify({ isActive }) }),
};

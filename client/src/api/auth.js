import { request } from './client.js';

export const registerRequest = (values) => request('/api/auth/register', { method: 'POST', body: values });
export const loginRequest = (values) => request('/api/auth/login', { method: 'POST', body: values });
export const fetchMe = (signal) => request('/api/auth/me', { signal });

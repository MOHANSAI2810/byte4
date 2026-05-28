// Byte — shared API client
const API_BASE = '/api';

export function getToken() {
  return localStorage.getItem('byte_token');
}

export function getUser() {
  return JSON.parse(localStorage.getItem('byte_user') || 'null');
}

export function setAuth(token, user) {
  localStorage.setItem('byte_token', token);
  localStorage.setItem('byte_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('byte_token');
  localStorage.removeItem('byte_user');
}

export async function api(method, path, body) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const options = {
    method,
    headers,
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(API_BASE + path, options);
  const data = await res.json();
  
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  
  return data;
}

export function requireLogin(role) {
  const user = getUser();
  const token = getToken();
  
  if (!token || !user) {
    return false;
  }
  
  if (role && user.role !== role) {
    return false;
  }
  
  return user;
}

export function logout() {
  clearAuth();
  window.location.replace('/');
}

export function complianceClass(pct) {
  if (pct >= 75) return { text: 'text-secondary', badge: 'bg-secondary-container text-on-secondary-container', bar: 'bg-secondary', label: 'On Track' };
  if (pct >= 40) return { text: 'text-tertiary-fixed-variant', badge: 'bg-tertiary-fixed text-on-tertiary-fixed-variant', bar: 'bg-tertiary-fixed-dim', label: 'Attention' };
  return { text: 'text-error', badge: 'bg-error-container text-on-error-container', bar: 'bg-error', label: 'Critical' };
}

export function initials(name) {
  if (!name) return '';
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

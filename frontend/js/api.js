// Byte — shared API client
const API_BASE = '/api';

function getToken() { return localStorage.getItem('byte_token'); }
function getUser() { return JSON.parse(localStorage.getItem('byte_user') || 'null'); }
function setAuth(token, user) {
  localStorage.setItem('byte_token', token);
  localStorage.setItem('byte_user', JSON.stringify(user));
}
function clearAuth() {
  localStorage.removeItem('byte_token');
  localStorage.removeItem('byte_user');
}

async function api(method, path, body) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function requireLogin(role) {
  const user = getUser();
  const token = getToken();
  if (!token || !user) { window.location.href = '/'; return false; }
  if (role && user.role !== role) {
    window.location.href = user.role === 'admin' ? '/admin-dashboard.html' : '/staff-dashboard.html';
    return false;
  }
  return user;
}

function logout() {
  clearAuth();
  window.location.href = '/';
}

function complianceClass(pct) {
  if (pct >= 75) return { text: 'text-secondary', badge: 'bg-secondary-container text-on-secondary-container', bar: 'bg-secondary', label: 'On Track' };
  if (pct >= 40) return { text: 'text-tertiary-fixed-variant', badge: 'bg-tertiary-fixed text-on-tertiary-fixed-variant', bar: 'bg-tertiary-fixed-dim', label: 'Attention' };
  return { text: 'text-error', badge: 'bg-error-container text-on-error-container', bar: 'bg-error', label: 'Critical' };
}

function initials(name) {
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

// Render top nav
function renderNav(role) {
  const user = getUser();
  const switchHref = role === 'admin' ? '/staff-dashboard.html' : '/admin-dashboard.html';
  const switchLabel = role === 'admin' ? '→ Staff view' : '→ Admin view';
  return `
    <header class="bg-indigo-950 text-white text-sm font-medium h-[52px] border-b border-white/10 shadow-sm flex items-center justify-between px-6 w-full sticky top-0 z-50">
      <div class="flex items-center gap-3">
        <span class="material-symbols-outlined text-white">school</span>
        <span class="text-xl font-black text-white tracking-tight">Byte</span>
        <span class="text-xs px-2 py-0.5 rounded-full text-indigo-300" style="background:rgba(255,255,255,0.1)">${role === 'admin' ? 'Admin' : 'Staff'}</span>
      </div>
      <div class="flex items-center gap-4">
        <span class="text-sm text-slate-300">${user ? user.name : ''}</span>
        <a href="${switchHref}" class="text-xs text-indigo-300 hover:text-white px-3 py-1.5 rounded-lg transition-colors" style="background:rgba(255,255,255,0.08)">${switchLabel}</a>
        <button onclick="logout()" class="text-xs text-indigo-400 hover:text-white transition-colors">Logout</button>
      </div>
    </header>`;
}

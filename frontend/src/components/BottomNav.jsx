import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { logout } from '../services/api';

export default function BottomNav({ role }) {
  const location = useLocation();
  const path = location.pathname;

  if (role === 'admin') {
    return (
      <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center py-2 bg-white/90 backdrop-blur-md border-t border-slate-100 shadow-sm z-50">
        <Link to="/admin-dashboard" className={`flex flex-col items-center text-[10px] font-bold gap-0.5 ${path === '/admin-dashboard' ? 'text-primary' : 'text-slate-400'}`}>
          <span className="material-symbols-outlined text-xl" style={path === '/admin-dashboard' ? { fontVariationSettings: "'FILL' 1" } : {}}>dashboard</span>
          Dashboard
        </Link>
        <Link to="/school-select" className={`flex flex-col items-center text-[10px] font-bold gap-0.5 ${path.includes('/school') ? 'text-primary' : 'text-slate-400'}`}>
          <span className="material-symbols-outlined text-xl" style={path.includes('/school') ? { fontVariationSettings: "'FILL' 1" } : {}}>corporate_fare</span>
          Schools
        </Link>
        <button onClick={logout} className="flex flex-col items-center text-slate-400 text-[10px] font-bold gap-0.5">
          <span className="material-symbols-outlined text-xl">logout</span>
          Logout
        </button>
      </nav>
    );
  }

  return (
    <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center py-2 bg-white/90 backdrop-blur-md border-t border-slate-100 shadow-sm z-50">
      <Link to="/staff-dashboard" className={`flex flex-col items-center text-[10px] font-bold gap-0.5 ${path === '/staff-dashboard' ? 'text-primary' : 'text-slate-400'}`}>
        <span className="material-symbols-outlined text-xl" style={path === '/staff-dashboard' ? { fontVariationSettings: "'FILL' 1" } : {}}>home</span>
        Home
      </Link>
      <button onClick={logout} className="flex flex-col items-center text-slate-400 text-[10px] font-bold gap-0.5">
        <span className="material-symbols-outlined text-xl">logout</span>
        Logout
      </button>
    </nav>
  );
}

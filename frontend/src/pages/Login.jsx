import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setAuth, getUser, getToken } from '../services/api';

export default function Login() {
  const [role, setRole] = useState('staff'); // 'staff' | 'admin'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const user = getUser();
    if (user && getToken()) {
      navigate('/school-select');
    }
  }, [navigate]);

  const fillCreds = (demoEmail, demoPwd, demoRole) => {
    setEmail(demoEmail);
    setPassword(demoPwd);
    setRole(demoRole);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await api('POST', '/auth/login', { email, password });
      
      // Ensure the user role matches the selected tab
      if (data.user.role !== role) {
        throw new Error(`Invalid credentials for ${role} login.`);
      }

      setAuth(data.token, data.user);
      navigate('/school-select');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-background min-h-screen flex items-center justify-center font-sans">
      <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-10 fade-up">
          <div className="text-5xl font-black text-primary tracking-tight mb-2">Byte</div>
          <p className="text-on-surface-variant text-sm font-medium">Student Assessment Platform · Beyond Education</p>
        </div>
        
        <div className="bg-white rounded-3xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-surface-variant fade-up" style={{animationDelay: '100ms'}}>
          <div className="flex bg-surface-container-low p-1 rounded-xl mb-8 relative">
            <button 
              onClick={() => { setRole('staff'); setError(''); }}
              className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all z-10 ${role === 'staff' ? 'text-primary' : 'text-outline hover:text-on-surface-variant'}`}
            >
              Staff Login
            </button>
            <button 
              onClick={() => { setRole('admin'); setError(''); }}
              className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all z-10 ${role === 'admin' ? 'text-primary' : 'text-outline hover:text-on-surface-variant'}`}
            >
              Admin Login
            </button>
            <div 
              className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-white rounded-lg shadow-sm transition-transform duration-300 ease-in-out border border-surface-variant"
              style={{ transform: role === 'admin' ? 'translateX(calc(100% + 4px))' : 'translateX(0)' }}
            />
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-bold text-primary block mb-2">{role === 'staff' ? 'Staff Email' : 'Admin Email'}</label>
              <input 
                type="email" 
                placeholder={role === 'staff' ? 'staff@byte.in' : 'admin@byte.in'}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border-2 border-surface-variant rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all font-medium text-primary placeholder:text-outline"
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-bold text-primary block">Password</label>
                <a href="#" className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors">Forgot password?</a>
              </div>
              <input 
                type="password" 
                placeholder="••••••••" 
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border-2 border-surface-variant rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all font-medium text-primary placeholder:text-outline"
              />
            </div>
            {error && (
              <div className="bg-error-container/50 border border-error/20 rounded-xl p-3 animate-pulse">
                <p className="text-error text-sm font-semibold">{error}</p>
              </div>
            )}
            <button 
              type="submit" 
              disabled={loading}
              className="w-full font-bold py-3.5 rounded-xl text-sm text-white transition-all transform active:scale-[0.98] mt-4 flex justify-center items-center gap-2"
              style={{ background: 'linear-gradient(135deg, #070235, #1e1b4b)', boxShadow: '0 4px 14px 0 rgba(7, 2, 53, 0.39)' }}
            >
              {loading ? (
                <span className="material-symbols-outlined animate-spin" style={{fontSize: '20px'}}>autorenew</span>
              ) : 'Sign In'}
            </button>
          </form>
          
          <div className="mt-8 pt-6 border-t border-surface-variant/50">
            <p className="text-[10px] text-outline font-black uppercase tracking-wider text-center mb-4">Demo accounts</p>
            <div className="space-y-2.5">
              <button 
                onClick={() => fillCreds('admin@byte.in', 'admin123', 'admin')} 
                type="button"
                className="w-full text-left rounded-xl p-3.5 transition-all border-2 border-transparent hover:border-indigo-200 bg-indigo-50 group flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-indigo-950 text-sm group-hover:text-indigo-700 transition-colors">Admin Access</p>
                  <p className="text-indigo-600/70 text-xs font-medium">admin@byte.in</p>
                </div>
                <span className="material-symbols-outlined text-indigo-400">admin_panel_settings</span>
              </button>
              <button 
                onClick={() => fillCreds('priya@byte.in', 'staff123', 'staff')} 
                type="button"
                className="w-full text-left rounded-xl p-3.5 transition-all border-2 border-surface-variant hover:border-primary/20 bg-white group flex items-center justify-between"
              >
                <div>
                  <p className="font-bold text-primary text-sm group-hover:text-secondary transition-colors">Staff Access</p>
                  <p className="text-on-surface-variant text-xs font-medium">priya@byte.in</p>
                </div>
                <span className="material-symbols-outlined text-outline">badge</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, requireLogin, logout, initials } from '../services/api';

const AV_COLORS = ['av-0', 'av-1', 'av-2', 'av-3', 'av-4'];
const TARGET = 20;

export default function SchoolSelection() {
  const [user, setUser] = useState(null);
  const [schools, setSchools] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('alpha');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const loggedInUser = requireLogin();
    if (!loggedInUser) {
      navigate('/');
      return;
    }
    setUser(loggedInUser);

    api('GET', '/schools')
      .then((data) => {
        setSchools(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError(true);
        setLoading(false);
      });
  }, [navigate]);

  const calcCompliance = (school) => {
    if (!school.totalStudents || school.totalStudents === 0) return 0;
    return Math.min(100, Math.round((school.totalAssessments / (school.totalStudents * TARGET)) * 100));
  };

  const complianceColor = (pct) => {
    if (pct >= 75) return { bar: '#006c4a', badge: 'bg-emerald-50 text-emerald-700', label: 'On Track' };
    if (pct >= 40) return { bar: '#d97706', badge: 'bg-amber-50 text-amber-700', label: 'Attention' };
    return { bar: '#ba1a1a', badge: 'bg-red-50 text-red-600', label: 'Critical' };
  };

  const filteredSchools = schools.filter(
    (s) => s.name.toLowerCase().includes(search.toLowerCase()) || (s.city || '').toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => {
    if (sort === 'alpha') return a.name.localeCompare(b.name);
    if (sort === 'compliance') return calcCompliance(b) - calcCompliance(a);
    if (sort === 'pending') return b.totalStudents - a.totalStudents;
    return 0;
  });

  const openSchool = (schoolId) => {
    const dest = user && user.role === 'admin'
      ? `/admin-dashboard?schoolId=${schoolId}`
      : `/staff-dashboard?schoolId=${schoolId}`;
    navigate(dest);
  };

  return (
    <div className="bg-[#f4f3f8] min-h-screen pb-24 font-sans">
      <div className="hero-header px-4 pt-5 pb-10" style={{
        background: 'linear-gradient(135deg, #070235 0%, #1a1560 40%, #0d0a4a 70%, #050220 100%)',
        position: 'relative', overflow: 'hidden'
      }}>
        <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.06)_1px,transparent_1px)]" style={{ backgroundSize: '24px 24px' }}></div>
        <div className="max-w-2xl mx-auto relative z-10">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-lg">school</span>
              </div>
              <span className="text-white font-black text-xl tracking-tight">Byte</span>
            </div>
            <div className="flex items-center gap-3">
              <button className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors relative">
                <span className="material-symbols-outlined text-white text-sm">notifications</span>
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-400 rounded-full border border-white/20"></span>
              </button>
              <div 
                onClick={logout}
                className="w-9 h-9 rounded-full bg-indigo-400/40 border border-white/20 flex items-center justify-center text-white text-xs font-black cursor-pointer hover:bg-indigo-400/60 transition-colors"
                title="Logout"
              >
                {user ? initials(user.name) : ''}
              </div>
            </div>
          </div>

          <div className="mb-6 fade-up">
            <p className="text-indigo-300 text-sm font-semibold mb-1">Good morning 👋</p>
            <h1 className="text-white text-3xl font-black leading-tight">Welcome back, {user ? user.name.split(' ')[0] : ''}</h1>
            <p className="text-indigo-300/80 text-sm mt-1">Select a school to continue</p>
          </div>

          <div className="relative fade-up" style={{animationDelay: '100ms'}}>
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-indigo-300 text-lg">search</span>
            <input 
              type="text" 
              placeholder="Search school name or city…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/10 border border-white/15 text-white placeholder-indigo-300/60 text-sm font-medium backdrop-blur-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-400/50" 
            />
          </div>
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-4 -mt-5">
        <div className="flex items-center justify-between mb-4 fade-up" style={{animationDelay: '200ms'}}>
          <p className="text-xs font-semibold text-on-surface-variant">
            {loading ? 'Loading…' : `${filteredSchools.length} school${filteredSchools.length !== 1 ? 's' : ''}`}
          </p>
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-surface-variant shadow-sm">
            {['alpha', 'compliance', 'pending'].map((t) => (
              <button 
                key={t}
                onClick={() => setSort(t)}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${sort === t ? 'bg-[#070235] text-white' : 'text-on-surface-variant hover:bg-surface-variant/50'}`}
              >
                {t === 'alpha' ? 'A–Z' : t === 'compliance' ? 'Compliance ↓' : 'Pending ↓'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {loading ? (
            <>
              <div className="bg-white rounded-2xl border-1.5 border-[#e8e5ef] p-5"><div className="shimmer h-24 w-full"></div></div>
              <div className="bg-white rounded-2xl border-1.5 border-[#e8e5ef] p-5"><div className="shimmer h-24 w-full"></div></div>
            </>
          ) : error ? (
            <div className="bg-error-container border border-red-100 rounded-2xl p-6 text-center">
              <span className="material-symbols-outlined text-3xl text-on-error-container mb-2 block">error</span>
              <p className="text-on-error-container font-semibold text-sm">Failed to load schools</p>
              <button onClick={() => window.location.reload()} className="mt-3 text-xs font-bold text-on-error-container underline">Try again</button>
            </div>
          ) : filteredSchools.length === 0 ? (
            <div className="text-center py-16 fade-up">
              <span className="material-symbols-outlined text-5xl text-outline mb-3 block">search_off</span>
              <p className="text-on-surface-variant font-semibold">No schools match your search</p>
              <p className="text-sm text-outline mt-1">Try a different name or city</p>
            </div>
          ) : (
            filteredSchools.map((school, i) => {
              const pct = calcCompliance(school);
              const col = complianceColor(pct);
              const avCls = AV_COLORS[i % AV_COLORS.length];
              const ini = initials(school.name);

              return (
                <div key={school.id} className="bg-white rounded-2xl border-2 border-surface-variant hover:border-indigo-300 hover:shadow-lg transition-all duration-300 overflow-hidden fade-up" style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="p-5 pb-4">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl ${avCls} flex items-center justify-center text-white font-black text-sm flex-shrink-0`}>{ini}</div>
                        <div>
                          <h2 className="font-black text-primary text-base leading-tight">{school.name}</h2>
                          <p className="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1">
                            <span className="material-symbols-outlined text-sm">location_on</span>
                            {school.city || '—'}{school.board ? ' · ' + school.board : ''}
                          </p>
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full flex-shrink-0 ${col.badge}`}>{col.label}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-4">
                      <div className="bg-[#f4f3f8] rounded-xl p-2.5 flex flex-col gap-1">
                        <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wide">Students</span>
                        <span className="text-base font-black text-primary">{school.totalStudents ? school.totalStudents.toLocaleString() : 0}</span>
                      </div>
                      <div className="bg-[#f4f3f8] rounded-xl p-2.5 flex flex-col gap-1">
                        <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wide">Assessments</span>
                        <span className="text-base font-black text-primary">{school.totalAssessments ? school.totalAssessments.toLocaleString() : 0}</span>
                      </div>
                      <div className="bg-[#f4f3f8] rounded-xl p-2.5 flex flex-col gap-1">
                        <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wide">Year</span>
                        <span className="text-sm font-black text-primary truncate">{school.year ? school.year.label : '—'}</span>
                      </div>
                    </div>

                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-on-surface-variant">Assessment Compliance</span>
                      <span className="text-xs font-black" style={{ color: col.bar }}>{pct}%</span>
                    </div>
                    <div className="bg-[#ede9f6] rounded-full height-[6px] overflow-hidden mb-5">
                      <div className="h-1.5 rounded-full transition-all duration-1000 ease-out" style={{ width: `${pct}%`, background: col.bar }}></div>
                    </div>

                    <div className="flex gap-2">
                      <button 
                        onClick={() => openSchool(school.id)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-95"
                        style={{ background: '#070235' }}
                      >
                        <span className="material-symbols-outlined text-base">arrow_forward</span>
                        Open Dashboard
                      </button>
                    </div>
                  </div>
                  <div className="px-5 py-3 bg-surface-container-low border-t border-surface-variant flex items-center justify-between">
                    <span className="text-[10px] text-on-surface-variant font-medium flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm">calendar_today</span>
                      {school.year ? `${school.year.start_date.slice(0, 4)}–${school.year.end_date.slice(0, 4)}` : 'No active year'}
                    </span>
                    <span className="text-[10px] text-on-surface-variant font-medium flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm">group</span>
                      {school.totalStudents || 0} active students
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}

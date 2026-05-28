import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, requireLogin, logout, initials } from '../services/api';
import BottomNav from '../components/BottomNav';

const AV = ['av-0', 'av-1', 'av-2', 'av-3', 'av-4'];

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [schools, setSchools] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('alpha');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const loggedInUser = requireLogin('admin');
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

  const calcCompliance = (s) => {
    if (!s.totalStudents) return 0;
    return Math.min(100, Math.round((s.totalAssessments / (s.totalStudents * 20)) * 100));
  };

  const cmeta = (pct) => {
    if (pct >= 75) return { bar: '#006c4a', badge: 'bg-emerald-50 text-emerald-700', label: 'On Track' };
    if (pct >= 40) return { bar: '#d97706', badge: 'bg-amber-50 text-amber-700', label: 'Attention' };
    return { bar: '#ba1a1a', badge: 'bg-red-50 text-red-600', label: 'Critical' };
  };

  const totalStudents = schools.reduce((s, x) => s + x.totalStudents, 0);
  const totalAssessments = schools.reduce((s, x) => s + x.totalAssessments, 0);
  const avgCompliance = schools.length
    ? Math.round(schools.reduce((s, x) => s + calcCompliance(x), 0) / schools.length)
    : 0;

  const filteredSchools = schools.filter(
    (s) => s.name.toLowerCase().includes(search.toLowerCase()) || (s.city || '').toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => {
    if (sort === 'compliance') return calcCompliance(b) - calcCompliance(a);
    if (sort === 'students') return b.totalStudents - a.totalStudents;
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="pb-24 font-sans bg-background">
      <div className="dash-header px-4 pt-5 pb-10">
        <div className="grid-overlay"></div>
        <div className="max-w-3xl mx-auto relative z-10">
          <div className="flex items-center justify-between mb-7">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-lg">school</span>
              </div>
              <span className="text-white font-black text-xl tracking-tight">Byte</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-indigo-300" style={{ background: 'rgba(255,255,255,0.1)' }}>
                Admin
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                <span className="material-symbols-outlined text-white text-base">notifications</span>
              </button>
              <div
                onClick={logout}
                className="w-9 h-9 rounded-full bg-indigo-500/40 border border-white/20 flex items-center justify-center text-white text-xs font-black cursor-pointer hover:bg-indigo-500/60 transition-colors"
                title="Logout"
              >
                {user ? initials(user.name) : ''}
              </div>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-indigo-300 text-sm font-semibold mb-1">Admin Overview</p>
            <h1 className="text-white text-3xl font-black">Welcome, {user ? user.name.split(' ')[0] : 'Admin'}</h1>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="metric-card cursor-pointer hover:bg-white/20 transition-all" onClick={() => navigate('/students')}>
              <p className="text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">group</span> My Students</p>
              <p className="text-white text-2xl font-black">{loading ? '-' : totalStudents.toLocaleString()}</p>
            </div>
            <div className="metric-card">
              <p className="text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">corporate_fare</span> Schools</p>
              <p className="text-white text-2xl font-black">{loading ? '-' : schools.length}</p>
            </div>
            <div className="metric-card">
              <p className="text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">assignment</span> Assessments</p>
              <p className="text-white text-2xl font-black">{loading ? '-' : totalAssessments.toLocaleString()}</p>
            </div>
            <div className="metric-card">
              <p className="text-indigo-300 text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">check_circle</span> Compliance</p>
              <p className="text-2xl font-black" style={{ color: avgCompliance >= 75 ? '#4ade80' : avgCompliance >= 40 ? '#fbbf24' : '#f87171' }}>
                {loading ? '-' : `${avgCompliance}%`}
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-4 -mt-4 pb-8 space-y-6">
        
        {/* NEW: Weekly Tracking & Assessment Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 fade-up">
          <div className="bg-white rounded-2xl p-5 border border-surface-variant shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-primary text-sm flex items-center gap-2"><span className="material-symbols-outlined text-indigo-500">calendar_month</span> Weekly Progress</h3>
              <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">Week 34/52</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 flex-shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#ede9f6" strokeWidth="4" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#006c4a" strokeWidth="4" strokeDasharray="65, 100" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center font-black text-sm text-primary">65%</div>
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-on-surface-variant">Completed</span>
                  <span className="font-black text-primary">34</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-on-surface-variant">Pending</span>
                  <span className="font-black text-primary">18</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-surface-variant shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-black text-primary text-sm flex items-center gap-2"><span className="material-symbols-outlined text-indigo-500">analytics</span> Assessment Tracking</h3>
            </div>
            <div className="mb-2 flex justify-between items-baseline">
              <span className="text-3xl font-black text-primary">28</span>
              <span className="text-xs font-bold text-on-surface-variant">/ 40 Total</span>
            </div>
            <div className="bg-[#ede9f6] rounded-full h-2 mb-3 overflow-hidden">
              <div className="bg-[#006c4a] h-full rounded-full" style={{width: '70%'}}></div>
            </div>
            <div className="flex justify-between text-[10px] font-bold">
              <span className="text-emerald-600">70% Completed</span>
              <span className="text-amber-600">12 Pending</span>
            </div>
          </div>
        </div>

        {/* NEW: Skill Tracking Cards */}
        <div>
          <h2 className="text-sm font-black text-primary mb-3">Skill Compliance Tracker</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {name: 'Music', pct: 85, icon: 'music_note'},
              {name: 'Sports', pct: 45, icon: 'sports_soccer'},
              {name: 'Library', pct: 92, icon: 'menu_book'},
              {name: 'Arts', pct: 20, icon: 'palette'}
            ].map(skill => {
              const col = cmeta(skill.pct);
              return (
                <div key={skill.name} className="bg-white rounded-xl p-4 border border-surface-variant hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer group">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-3 transition-colors ${col.badge}`} style={{background: col.bar, color: 'white'}}>
                    <span className="material-symbols-outlined text-sm">{skill.icon}</span>
                  </div>
                  <h3 className="font-bold text-primary text-sm group-hover:text-indigo-600 transition-colors">{skill.name}</h3>
                  <p className="text-[10px] text-on-surface-variant font-semibold mt-0.5">{skill.pct}% Compliant</p>
                </div>
              )
            })}
            <div className="bg-surface-container-low rounded-xl p-4 border-2 border-dashed border-outline-variant hover:border-indigo-400 hover:bg-indigo-50 transition-all cursor-pointer flex flex-col items-center justify-center text-center group">
              <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-indigo-500">add</span>
              </div>
              <h3 className="font-bold text-primary text-xs">Add Skill</h3>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-8 mb-4 fade-up">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-lg">search</span>
            <input
              type="text"
              placeholder="Search school or city…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-variant bg-white text-sm font-medium focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20 transition-all shadow-sm"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="border border-surface-variant rounded-xl px-4 py-3 text-sm font-bold text-primary bg-white focus:outline-none focus:border-indigo-400 shadow-sm cursor-pointer"
          >
            <option value="alpha">A–Z</option>
            <option value="compliance">Compliance ↓</option>
            <option value="students">Students ↓</option>
          </select>
        </div>

        <div className="space-y-4">
          {loading ? (
            <>
              <div className="school-card p-5"><div className="shimmer h-32"></div></div>
              <div className="school-card p-5"><div className="shimmer h-32"></div></div>
            </>
          ) : error ? (
            <div className="school-card p-8 text-center text-on-surface-variant">
              <p className="font-semibold text-error">Failed to load schools</p>
              <button onClick={() => window.location.reload()} className="text-xs text-primary mt-2 underline">Retry</button>
            </div>
          ) : filteredSchools.length === 0 ? (
            <div className="text-center py-16 text-on-surface-variant">
              <span className="material-symbols-outlined text-5xl block mb-2">search_off</span>
              <p className="font-semibold">No schools match your search</p>
            </div>
          ) : (
            filteredSchools.map((school, i) => {
              const pct = calcCompliance(school);
              const cm = cmeta(pct);
              const av = AV[i % AV.length];
              const ini = initials(school.name);

              return (
                <div key={school.id} className="bg-white rounded-2xl border-2 border-surface-variant hover:border-indigo-300 hover:shadow-lg transition-all duration-300 overflow-hidden fade-up" style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="p-5">
                    <div className="flex items-start gap-3 mb-4">
                      <div className={`w-12 h-12 rounded-xl ${av} flex items-center justify-center text-white font-black text-sm flex-shrink-0`}>{ini}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h2 className="font-black text-primary text-base leading-tight">{school.name}</h2>
                            <p className="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1">
                              <span className="material-symbols-outlined text-sm align-middle">location_on</span>
                              {school.city || '—'}{school.board ? ' · ' + school.board : ''}
                            </p>
                          </div>
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full flex-shrink-0 ${cm.badge}`}>{cm.label}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                      <div className="bg-[#f4f3f8] rounded-xl p-2.5 flex flex-col gap-1">
                        <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wide">Students</span>
                        <span className="text-base font-black text-primary">{school.totalStudents}</span>
                      </div>
                      <div className="bg-[#f4f3f8] rounded-xl p-2.5 flex flex-col gap-1">
                        <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wide">Assessments</span>
                        <span className="text-base font-black text-primary">{school.totalAssessments.toLocaleString()}</span>
                      </div>
                      <div className="bg-[#f4f3f8] rounded-xl p-2.5 flex flex-col gap-1">
                        <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wide">Compliance</span>
                        <span className="text-base font-black" style={{ color: cm.bar }}>{pct}%</span>
                      </div>
                    </div>

                    <div className="bg-[#ede9f6] rounded-full height-[6px] overflow-hidden mb-5">
                      <div className="h-1.5 rounded-full transition-all duration-1000 ease-out" style={{ width: `${pct}%`, background: cm.bar }}></div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => navigate(`/admin-grade?schoolId=${school.id}`)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold text-white hover:opacity-90 active:scale-95 transition-all"
                        style={{ background: '#070235' }}
                      >
                        <span className="material-symbols-outlined text-base">arrow_forward</span>
                        View Grades
                      </button>
                      <button
                        onClick={() => navigate('/school-select')}
                        className="px-4 py-2.5 rounded-xl text-sm font-bold text-primary border-2 border-surface-variant hover:bg-surface-variant/20 hover:border-primary/30 transition-colors"
                      >
                        <span className="material-symbols-outlined text-base">swap_horiz</span>
                      </button>
                    </div>
                  </div>

                  <div className="px-5 py-3 bg-surface-container-low border-t border-surface-variant flex justify-between items-center">
                    <span className="text-[10px] text-on-surface-variant font-medium flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm">event</span>
                      {school.year ? school.year.start_date.slice(0, 10) : '—'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
      <BottomNav role="admin" />
    </div>
  );
}

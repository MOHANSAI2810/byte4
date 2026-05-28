import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, requireLogin, logout, initials } from '../services/api';

const SKILLS = [
  { name: 'Music', icon: 'music_note', color: '#7c3aed', dim: 'rgba(124,58,237,0.12)' },
  { name: 'Sports', icon: 'sports_soccer', color: '#0284c7', dim: 'rgba(2,132,199,0.12)' },
  { name: 'Library', icon: 'menu_book', color: '#006c4a', dim: 'rgba(0,108,74,0.12)' },
  { name: 'Arts', icon: 'palette', color: '#be185d', dim: 'rgba(190,24,93,0.12)' },
];

export default function StaffDashboard() {
  const [user, setUser] = useState(null);
  const [dashData, setDashData] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const schoolId = searchParams.get('schoolId');

  useEffect(() => {
    const u = requireLogin('staff');
    if (!u) { navigate('/'); return; }
    setUser(u);

    // Load dashboard data
    Promise.all([
      api('GET', `/dashboard${schoolId ? `?schoolId=${schoolId}` : ''}`).catch(() => null),
      api('GET', `/sections${schoolId ? `?schoolId=${schoolId}` : ''}`).catch(() => []),
    ]).then(([dash, secs]) => {
      setDashData(dash);
      setSections(Array.isArray(secs) ? secs : []);
      setLoading(false);
    });
  }, [navigate, schoolId]);

  const totalStudents = dashData?.totalStudents ?? 0;
  const totalAssessments = dashData?.totalAssessments ?? 0;
  const completedAssessments = dashData?.completedAssessments ?? Math.floor(totalAssessments * 0.7);
  const pendingAssessments = totalAssessments - completedAssessments;
  const assessmentPct = totalAssessments > 0 ? Math.round((completedAssessments / totalAssessments) * 100) : 0;

  return (
    <div style={{ background: '#0B1020', minHeight: '100vh', color: '#F0F3FF', fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif" }}>
      {/* Top Nav */}
      <div style={{ height: 52, background: 'rgba(11,16,32,0.95)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16, fontWeight: 700 }}>Byte</span>
          <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 99, color: '#7B8FF7', background: 'rgba(91,110,245,0.12)' }}>Staff</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12.5, color: '#8B93B0' }}>{user?.name}</span>
          <button onClick={() => navigate('/school-select')} style={{ fontSize: 11.5, color: '#8B93B0', padding: '5px 12px', borderRadius: 7, background: '#1A2036', border: '1px solid rgba(255,255,255,0.10)', cursor: 'pointer' }}>Switch School</button>
          <button onClick={logout} style={{ fontSize: 11.5, color: '#64718F', background: 'none', border: 'none', cursor: 'pointer' }}>Logout</button>
        </div>
      </div>

      <div style={{ display: 'flex', paddingTop: 0 }}>
        {/* Sidebar */}
        <div style={{ width: 228, background: '#111827', borderRight: '1px solid rgba(255,255,255,0.06)', position: 'fixed', top: 52, bottom: 0, display: 'flex', flexDirection: 'column', zIndex: 20 }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.1em', color: '#64718F', textTransform: 'uppercase', padding: '12px 8px 5px' }}>Main</div>
            {[
              { icon: 'dashboard', label: 'Dashboard', path: '/staff-dashboard' },
              { icon: 'group', label: 'My Students', path: '/students' },
              { icon: 'assignment', label: 'Assessments', path: '/staff-assessment' },
            ].map(item => (
              <button key={item.label} onClick={() => navigate(item.path)} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 10px', borderRadius: 7, fontSize: 13, fontWeight: 500, color: location.pathname === item.path ? '#97ABFF' : '#8B93B0', cursor: 'pointer', border: 'none', background: location.pathname === item.path ? 'rgba(91,110,245,0.12)' : 'transparent', width: '100%', textAlign: 'left', transition: 'all 0.15s' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 15 }}>{item.icon}</span>
                {item.label}
              </button>
            ))}
            <div style={{ fontSize: 9.5, fontWeight: 700, letterSpacing: '0.1em', color: '#64718F', textTransform: 'uppercase', padding: '12px 8px 5px' }}>Skills</div>
            {SKILLS.map(skill => (
              <button key={skill.name} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 10px', borderRadius: 7, fontSize: 13, fontWeight: 500, color: '#8B93B0', cursor: 'pointer', border: 'none', background: 'transparent', width: '100%', textAlign: 'left' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 15, color: skill.color }}>{skill.icon}</span>
                {skill.name}
              </button>
            ))}
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'rgba(91,110,245,0.12)', border: '1px solid rgba(91,110,245,0.3)', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700, color: '#7B8FF7', flexShrink: 0 }}>{user ? initials(user.name) : ''}</div>
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#C8CEEA' }}>{user?.name}</div>
              <div style={{ fontSize: 10.5, color: '#64718F' }}>Staff</div>
            </div>
          </div>
        </div>

        {/* Main content */}
        <div style={{ marginLeft: 228, flex: 1 }}>
          <div style={{ padding: '28px 28px 48px' }}>
            {/* Page header */}
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.5, color: '#F0F3FF', marginBottom: 4 }}>Good evening 👋</h1>
              <p style={{ fontSize: 12, color: '#64718F' }}>Welcome back, {user?.name?.split(' ')[0]} · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
            </div>

            {/* Stat Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 32 }}>
              {[
                { label: 'My Students', value: loading ? '–' : totalStudents, icon: 'group', color: '#5B6EF5', dim: 'rgba(91,110,245,0.12)', desc: 'Active this term', clickable: true, onClick: () => navigate('/students') },
                { label: 'Assessments', value: loading ? '–' : `${completedAssessments}/${totalAssessments}`, icon: 'assignment_turned_in', color: '#34D399', dim: 'rgba(52,211,153,0.12)', desc: `${assessmentPct}% completed` },
                { label: 'Pending', value: loading ? '–' : pendingAssessments, icon: 'pending_actions', color: '#FBBF24', dim: 'rgba(251,191,36,0.12)', desc: 'Awaiting evaluation' },
                { label: 'My Sections', value: loading ? '–' : sections.length, icon: 'class', color: '#A78BFA', dim: 'rgba(167,139,250,0.12)', desc: 'Active sections' },
              ].map(card => (
                <div key={card.label} onClick={card.onClick} style={{ background: '#141929', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: '22px 22px 20px', cursor: card.clickable ? 'pointer' : 'default', transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.15s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = card.clickable ? 'rgba(91,110,245,0.35)' : 'rgba(255,255,255,0.10)'; e.currentTarget.style.transform = card.clickable ? 'translateY(-1px)' : 'none'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; e.currentTarget.style.transform = 'none'; }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                    <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64718F' }}>{card.label}</span>
                    <div style={{ width: 30, height: 30, borderRadius: 8, background: card.dim, display: 'grid', placeItems: 'center', fontSize: 14, color: card.color }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{card.icon}</span>
                    </div>
                  </div>
                  <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: -1, color: '#F0F3FF', lineHeight: 1 }}>{card.value}</div>
                  <div style={{ fontSize: 11.5, color: '#64718F', marginTop: 6 }}>{card.desc}</div>
                </div>
              ))}
            </div>

            {/* Assessment Progress + Weekly Tracking */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 32 }}>
              {/* Assessment progress */}
              <div style={{ background: '#141929', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64718F' }}>Assessment Progress</span>
                  <span style={{ fontSize: 10.5, fontWeight: 600, padding: '3px 9px', borderRadius: 99, background: 'rgba(52,211,153,0.12)', color: '#34D399' }}>{assessmentPct}% done</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 24, fontWeight: 700, color: '#F0F3FF' }}>{completedAssessments} <span style={{ fontSize: 13, color: '#64718F', fontWeight: 400 }}>completed</span></span>
                  <span style={{ fontSize: 13, color: '#64718F', alignSelf: 'flex-end' }}>/ {totalAssessments} total</span>
                </div>
                <div style={{ height: 6, background: '#232A45', borderRadius: 99, overflow: 'hidden', marginBottom: 16 }}>
                  <div style={{ height: '100%', width: `${assessmentPct}%`, background: '#34D399', borderRadius: 99, transition: 'width 1s ease' }} />
                </div>
                <div style={{ display: 'flex', gap: 16 }}>
                  <div><div style={{ fontSize: 11, color: '#64718F', marginBottom: 2 }}>Completed</div><div style={{ fontSize: 16, fontWeight: 700, color: '#34D399' }}>{completedAssessments}</div></div>
                  <div><div style={{ fontSize: 11, color: '#64718F', marginBottom: 2 }}>Pending</div><div style={{ fontSize: 16, fontWeight: 700, color: '#FBBF24' }}>{pendingAssessments}</div></div>
                  <div><div style={{ fontSize: 11, color: '#64718F', marginBottom: 2 }}>Total</div><div style={{ fontSize: 16, fontWeight: 700, color: '#C8CEEA' }}>{totalAssessments}</div></div>
                </div>
              </div>

              {/* Weekly tracking */}
              <div style={{ background: '#141929', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64718F' }}>Weekly Progress</span>
                  <span style={{ fontSize: 10.5, fontWeight: 600, padding: '3px 9px', borderRadius: 99, background: 'rgba(91,110,245,0.12)', color: '#7B8FF7' }}>Week 34/52</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 16 }}>
                  <div style={{ position: 'relative', width: 72, height: 72, flexShrink: 0 }}>
                    <svg width="72" height="72" style={{ transform: 'rotate(-90deg)' }}>
                      <circle cx="36" cy="36" r="28" fill="none" stroke="#232A45" strokeWidth="8" />
                      <circle cx="36" cy="36" r="28" fill="none" stroke="#5B6EF5" strokeWidth="8" strokeDasharray={`${0.65 * 175.9} 175.9`} strokeLinecap="round" />
                    </svg>
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: '#F0F3FF' }}>65%</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    {[{ label: 'Total Weeks', value: 52, color: '#C8CEEA' }, { label: 'Completed', value: 34, color: '#34D399' }, { label: 'Pending', value: 18, color: '#FBBF24' }].map(w => (
                      <div key={w.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontSize: 12, color: '#64718F' }}>{w.label}</span>
                        <span style={{ fontSize: 12, fontWeight: 700, color: w.color }}>{w.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Skill Cards */}
            <div style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64718F' }}>Skill Activities</span>
                <button style={{ fontSize: 11.5, color: '#7B8FF7', background: 'rgba(91,110,245,0.12)', border: 'none', borderRadius: 7, padding: '5px 12px', cursor: 'pointer' }}>View All</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                {SKILLS.map((skill, i) => {
                  const pct = [85, 45, 92, 20][i];
                  const col = pct >= 75 ? '#34D399' : pct >= 40 ? '#FBBF24' : '#F87171';
                  return (
                    <div key={skill.name} style={{ background: '#141929', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: 22, cursor: 'pointer', transition: 'border-color 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.10)'}
                      onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                        <div style={{ width: 38, height: 38, borderRadius: 10, background: skill.dim, display: 'grid', placeItems: 'center', fontSize: 18, color: skill.color }}>
                          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{skill.icon}</span>
                        </div>
                        <span style={{ fontSize: 10.5, fontWeight: 600, padding: '3px 9px', borderRadius: 99, background: pct >= 75 ? 'rgba(52,211,153,0.12)' : pct >= 40 ? 'rgba(251,191,36,0.12)' : 'rgba(248,113,113,0.12)', color: col, alignSelf: 'flex-start' }}>{pct >= 75 ? 'On Track' : pct >= 40 ? 'Attention' : 'Critical'}</span>
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#F0F3FF', marginBottom: 3 }}>{skill.name}</div>
                      <div style={{ fontSize: 11.5, color: '#64718F', marginBottom: 16 }}>All sections</div>
                      <div style={{ height: 3, background: '#232A45', borderRadius: 99, overflow: 'hidden', marginBottom: 8 }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: col, borderRadius: 99 }} />
                      </div>
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: col }}>{pct}% compliance</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Add Skill Card */}
            <button style={{ marginTop: 12, width: '100%', background: 'transparent', border: '1.5px dashed rgba(91,110,245,0.25)', borderRadius: 14, padding: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'pointer', transition: 'all 0.18s', color: '#7B8FF7', fontSize: 13, fontWeight: 600 }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(91,110,245,0.55)'; e.currentTarget.style.background = 'rgba(91,110,245,0.05)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(91,110,245,0.25)'; e.currentTarget.style.background = 'transparent'; }}>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: 'rgba(91,110,245,0.12)', display: 'grid', placeItems: 'center' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
              </div>
              Add Skill Module
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

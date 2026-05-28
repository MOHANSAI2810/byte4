import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, requireLogin, logout, initials } from '../services/api';

export default function Students() {
  const [user, setUser] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const schoolId = searchParams.get('schoolId');

  useEffect(() => {
    const u = requireLogin();
    if (!u) { navigate('/'); return; }
    setUser(u);
    api('GET', `/students${schoolId ? `?schoolId=${schoolId}` : ''}`)
      .then(data => { setStudents(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [navigate, schoolId]);

  const grades = ['All', ...new Set(students.map(s => s.grade).filter(Boolean))].sort();
  const sections = ['All', ...new Set(students.map(s => s.section).filter(Boolean))].sort();

  const filtered = students.filter(s => {
    const q = search.toLowerCase();
    const matchSearch = !q || s.name?.toLowerCase().includes(q) || s.studentId?.toLowerCase().includes(q);
    const matchGrade = gradeFilter === 'All' || s.grade === gradeFilter;
    const matchSection = sectionFilter === 'All' || s.section === sectionFilter;
    return matchSearch && matchGrade && matchSection;
  });

  return (
    <div style={{ background: '#f4f3f8', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ background: 'linear-gradient(150deg, #070235 0%, #0e0a4a 45%, #070235 100%)', padding: '20px 16px 40px', position: 'relative', overflow: 'hidden' }}>
        <div className="grid-overlay" />
        <div style={{ maxWidth: 860, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button onClick={() => navigate(-1)} style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span className="material-symbols-outlined" style={{ color: 'white', fontSize: 18 }}>arrow_back</span>
              </button>
              <span style={{ color: 'white', fontWeight: 800, fontSize: 20 }}>My Students</span>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: 20, padding: '4px 14px', color: 'white', fontSize: 12, fontWeight: 600 }}>
              {loading ? '–' : `${filtered.length} students`}
            </div>
          </div>

          {/* Search */}
          <div style={{ position: 'relative' }}>
            <span className="material-symbols-outlined" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'rgba(165,180,252,0.7)', fontSize: 18 }}>search</span>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name or ID…"
              style={{ width: '100%', padding: '14px 16px 14px 44px', borderRadius: 16, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', color: 'white', fontSize: 14, fontWeight: 500, outline: 'none' }}
            />
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: '-20px auto 0', padding: '0 16px 80px' }}>
        {/* Filters */}
        <div style={{ background: 'white', borderRadius: 16, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 8, flexWrap: 'wrap', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#47464f', alignSelf: 'center', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Grade:</span>
          {grades.map(g => (
            <button key={g} onClick={() => setGradeFilter(g)} style={{ padding: '5px 12px', borderRadius: 99, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', background: gradeFilter === g ? '#070235' : '#f1ecf2', color: gradeFilter === g ? 'white' : '#47464f', transition: 'all 0.15s' }}>
              {g}
            </button>
          ))}
          <span style={{ width: 1, background: '#e5e1e6', margin: '0 4px' }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: '#47464f', alignSelf: 'center', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Section:</span>
          {sections.map(s => (
            <button key={s} onClick={() => setSectionFilter(s)} style={{ padding: '5px 12px', borderRadius: 99, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', background: sectionFilter === s ? '#070235' : '#f1ecf2', color: sectionFilter === s ? 'white' : '#47464f', transition: 'all 0.15s' }}>
              {s}
            </button>
          ))}
        </div>

        {/* Student list */}
        <div style={{ background: 'white', borderRadius: 20, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
          {loading ? (
            <div style={{ padding: 24 }}>
              {[1, 2, 3].map(i => <div key={i} className="shimmer" style={{ height: 64, marginBottom: 8 }} />)}
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 16px' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#787680', display: 'block', marginBottom: 8 }}>search_off</span>
              <p style={{ fontWeight: 600, color: '#47464f' }}>No students found</p>
              <p style={{ fontSize: 13, color: '#787680', marginTop: 4 }}>Try adjusting your search or filters</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e8e5ef' }}>
                  {['Student', 'Grade', 'Section', 'Assessments', 'Action'].map(h => (
                    <th key={h} style={{ padding: '12px 16px', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#787680', textAlign: 'left', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((student, i) => {
                  const ini = initials(student.name || '?');
                  const avColors = ['#070235', '#006c4a', '#7c3aed', '#b45309', '#be185d'];
                  const col = avColors[i % avColors.length];
                  return (
                    <tr key={student.id} style={{ borderBottom: '1px solid #f1ecf2', cursor: 'pointer', transition: 'background 0.12s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f6f2f7'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      onClick={() => navigate(`/student-detail?studentId=${student.id}`)}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 36, height: 36, borderRadius: '50%', background: col, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{ini}</div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: '#070235' }}>{student.name}</div>
                            <div style={{ fontSize: 11, color: '#787680', marginTop: 1 }}>ID: {student.studentId || student.id}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 13, color: '#47464f', fontWeight: 500 }}>{student.grade || '–'}</td>
                      <td style={{ padding: '14px 16px', fontSize: 13, color: '#47464f', fontWeight: 500 }}>{student.section || '–'}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#070235' }}>{student.assessmentCount ?? 0}</div>
                        <div style={{ height: 3, background: '#ede9f6', borderRadius: 99, width: 72, marginTop: 6, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${Math.min(100, ((student.assessmentCount ?? 0) / 20) * 100)}%`, background: '#006c4a', borderRadius: 99 }} />
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <button onClick={e => { e.stopPropagation(); navigate(`/student-detail?studentId=${student.id}`); }} style={{ padding: '5px 12px', borderRadius: 8, background: '#f1ecf2', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#070235', display: 'flex', alignItems: 'center', gap: 4 }}>
                          View <span className="material-symbols-outlined" style={{ fontSize: 14 }}>chevron_right</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

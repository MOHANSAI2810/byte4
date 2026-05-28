import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, requireLogin, initials } from '../services/api';

export default function StaffAssessment() {
  const [user, setUser] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const schoolId = searchParams.get('schoolId');

  useEffect(() => {
    const u = requireLogin('staff');
    if (!u) { navigate('/'); return; }
    setUser(u);
    
    // Mock assessments for now, would fetch from API normally
    setAssessments([
      { id: '1', title: 'Mid-term Math Assessment', subject: 'Math', date: '2026-05-10', status: 'Completed', students: 30 },
      { id: '2', title: 'Science Lab Evaluation', subject: 'Science', date: '2026-05-18', status: 'Pending', students: 28 },
      { id: '3', title: 'English Reading Test', subject: 'English', date: '2026-05-25', status: 'Upcoming', students: 30 }
    ]);
    setLoading(false);
  }, [navigate, schoolId]);

  return (
    <div style={{ background: '#0B1020', minHeight: '100vh', color: '#F0F3FF', fontFamily: "'Lexend', sans-serif" }}>
      {/* Top Nav */}
      <div style={{ height: 52, background: 'rgba(11,16,32,0.95)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16, fontWeight: 700 }}>Byte</span>
          <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 99, color: '#7B8FF7', background: 'rgba(91,110,245,0.12)' }}>Staff</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12.5, color: '#8B93B0' }}>{user?.name}</span>
          <button onClick={() => navigate(-1)} style={{ fontSize: 11.5, color: '#8B93B0', padding: '5px 12px', borderRadius: 7, background: '#1A2036', border: '1px solid rgba(255,255,255,0.10)', cursor: 'pointer' }}>Back</button>
        </div>
      </div>

      <div style={{ padding: '40px 28px', maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5, color: '#F0F3FF', marginBottom: 6 }}>Assessments</h1>
            <p style={{ fontSize: 13, color: '#64718F' }}>Manage and evaluate student assessments</p>
          </div>
          <button style={{ background: '#5B6EF5', color: 'white', border: 'none', borderRadius: 8, padding: '10px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            Create Assessment
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 30 }}>
            {assessments.map(a => (
              <div key={a.id} style={{ background: '#141929', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: 22 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 99, 
                          background: a.status === 'Completed' ? 'rgba(52,211,153,0.12)' : a.status === 'Pending' ? 'rgba(251,191,36,0.12)' : 'rgba(167,139,250,0.12)',
                          color: a.status === 'Completed' ? '#34D399' : a.status === 'Pending' ? '#FBBF24' : '#A78BFA'
                      }}>
                          {a.status}
                      </span>
                      <span className="material-symbols-outlined" style={{ color: '#64718F', fontSize: 20 }}>more_vert</span>
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: '#F0F3FF', marginBottom: 4 }}>{a.title}</h3>
                  <div style={{ fontSize: 12, color: '#8B93B0', marginBottom: 16 }}>{a.subject} • {a.date}</div>
                  
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="material-symbols-outlined" style={{ color: '#64718F', fontSize: 16 }}>group</span>
                          <span style={{ fontSize: 12, color: '#64718F' }}>{a.students} Students</span>
                      </div>
                      <button style={{ background: 'transparent', border: 'none', color: '#7B8FF7', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                          View Details
                      </button>
                  </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

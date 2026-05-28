import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, requireLogin } from '../services/api';

export default function AdminGrade() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const u = requireLogin('admin');
    if (!u) { navigate('/'); return; }
    setUser(u);
    setLoading(false);
  }, [navigate]);

  return (
    <div style={{ background: '#0B1020', minHeight: '100vh', color: '#F0F3FF', fontFamily: "'Lexend', sans-serif" }}>
      {/* Top Nav */}
      <div style={{ height: 52, background: 'rgba(11,16,32,0.95)', backdropFilter: 'blur(16px)', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16, fontWeight: 700 }}>Byte</span>
          <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 99, color: '#34D399', background: 'rgba(52,211,153,0.12)' }}>Admin</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12.5, color: '#8B93B0' }}>{user?.name}</span>
          <button onClick={() => navigate('/admin-dashboard')} style={{ fontSize: 11.5, color: '#8B93B0', padding: '5px 12px', borderRadius: 7, background: '#1A2036', border: '1px solid rgba(255,255,255,0.10)', cursor: 'pointer' }}>Back</button>
        </div>
      </div>

      <div style={{ padding: '40px 28px', maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5, color: '#F0F3FF', marginBottom: 6 }}>Grading & Compliance</h1>
            <p style={{ fontSize: 13, color: '#64718F' }}>Overview of all school grading and assessments</p>
          </div>
        </div>

        <div style={{ background: '#141929', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 14, padding: '40px', textAlign: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 48, color: '#5B6EF5', marginBottom: 16 }}>assignment_turned_in</span>
            <h2 style={{ fontSize: 18, fontWeight: 600, color: '#F0F3FF', marginBottom: 8 }}>Grading Module</h2>
            <p style={{ fontSize: 13, color: '#64718F', maxWidth: 400, margin: '0 auto' }}>
              The grading and compliance features are currently being synchronized with the new framework. All school assessment data will appear here shortly.
            </p>
        </div>
      </div>
    </div>
  );
}

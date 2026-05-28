import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import SchoolSelection from './pages/SchoolSelection';
import AdminDashboard from './pages/AdminDashboard';
import StaffDashboard from './pages/StaffDashboard';
import Students from './pages/Students';
import StaffAssessment from './pages/StaffAssessment';
import AdminGrade from './pages/AdminGrade';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/school-select" element={<SchoolSelection />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/staff-dashboard" element={<StaffDashboard />} />
        <Route path="/students" element={<Students />} />
        <Route path="/staff-assessment" element={<StaffAssessment />} />
        <Route path="/admin-grade" element={<AdminGrade />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

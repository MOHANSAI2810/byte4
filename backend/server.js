require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'byte-secret-key-2024';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ─────────────────────────────────────────────────────────────
// AUTH ROUTES
// ─────────────────────────────────────────────────────────────

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  const user = db.prepare(`
    SELECT id, name, email, password, role FROM users WHERE email = ? AND is_active = 1
  `).get(email);

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const validPassword = bcrypt.compareSync(password, user.password);
  if (!validPassword) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
});

// Get current user
app.get('/api/auth/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.prepare(`
      SELECT id, name, email, role FROM users WHERE id = ? AND is_active = 1
    `).get(decoded.id);
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Auth middleware
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ─────────────────────────────────────────────────────────────
// SCHOOLS ROUTES
// ─────────────────────────────────────────────────────────────

// Get all schools
app.get('/api/schools', authenticate, (req, res) => {
  const schools = db.prepare(`
    SELECT s.*, 
      (SELECT COUNT(*) FROM students st 
       JOIN sections sec ON st.section_id = sec.id 
       JOIN grades g ON sec.grade_id = g.id 
       JOIN academic_years ay ON g.academic_year_id = ay.id 
       WHERE ay.school_id = s.id AND ay.is_active = 1) as totalStudents,
      (SELECT COUNT(*) FROM assessments a 
       JOIN students st ON a.student_id = st.id 
       JOIN sections sec ON st.section_id = sec.id 
       JOIN grades g ON sec.grade_id = g.id 
       JOIN academic_years ay ON g.academic_year_id = ay.id 
       WHERE ay.school_id = s.id) as totalAssessments
    FROM schools s
  `).all();
  res.json(schools);
});

// Get grades for a school
app.get('/api/schools/:id/grades', authenticate, (req, res) => {
  const schoolId = req.params.id;
  const activeYear = db.prepare(`
    SELECT id FROM academic_years WHERE school_id = ? AND is_active = 1
  `).get(schoolId);
  
  if (!activeYear) {
    return res.json({ grades: [] });
  }

  const grades = db.prepare(`
    SELECT g.* FROM grades g WHERE g.academic_year_id = ?
  `).all(activeYear.id);
  
  res.json({ grades });
});

// Get sections for a grade
app.get('/api/schools/:schoolId/grades/:gradeId/sections', authenticate, (req, res) => {
  const { schoolId, gradeId } = req.params;
  
  const sections = db.prepare(`
    SELECT s.*, 
      (SELECT COUNT(*) FROM students WHERE section_id = s.id AND is_active = 1) as studentCount
    FROM sections s WHERE s.grade_id = ?
  `).all(gradeId);
  
  const activities = db.prepare(`
    SELECT a.* FROM activities a WHERE a.school_id = ? AND a.is_active = 1
  `).all(schoolId);
  
  // Calculate compliance for each section and activity
  const sectionCompliance = {};
  sections.forEach(sec => {
    sectionCompliance[sec.id] = {};
    activities.forEach(act => {
      const result = db.prepare(`
        SELECT COUNT(*) as count FROM assessments a
        JOIN students st ON a.student_id = st.id
        WHERE st.section_id = ? AND a.activity_id = ?
      `).get(sec.id, act.id);
      const target = db.prepare(`SELECT min_assessments FROM compliance_targets WHERE activity_id = ?`).get(act.id);
      const targetVal = target ? target.min_assessments : 20;
      const studentCount = sec.studentCount || 1;
      const pct = Math.min(100, Math.round((result.count / (studentCount * targetVal)) * 100));
      sectionCompliance[sec.id][act.name] = pct;
    });
  });
  
  res.json({ sections, activities, sectionCompliance });
});

// Get students in a section
app.get('/api/schools/:schoolId/grades/:gradeId/sections/:sectionId/students', authenticate, (req, res) => {
  const { sectionId } = req.params;
  
  const students = db.prepare(`
    SELECT id, name, roll_number FROM students WHERE section_id = ? AND is_active = 1
  `).all(sectionId);
  
  const activities = db.prepare(`
    SELECT a.* FROM activities a WHERE a.school_id = (SELECT school_id FROM academic_years ay 
      JOIN grades g ON ay.id = g.academic_year_id 
      JOIN sections s ON g.id = s.grade_id WHERE s.id = ?) AND a.is_active = 1
  `).all(sectionId);
  
  const target = db.prepare(`SELECT min_assessments FROM compliance_targets LIMIT 1`).get();
  const targetVal = target ? target.min_assessments : 20;
  
  const studentsWithCounts = students.map(st => {
    const actCounts = {};
    let total = 0;
    activities.forEach(act => {
      const count = db.prepare(`
        SELECT COUNT(*) as c FROM assessments WHERE student_id = ? AND activity_id = ?
      `).get(st.id, act.id).c;
      actCounts[act.name] = count;
      total += count;
    });
    return { ...st, actCounts, total };
  });
  
  res.json({ students: studentsWithCounts, activities, target: targetVal });
});

// ─────────────────────────────────────────────────────────────
// ASSESSMENTS ROUTES
// ─────────────────────────────────────────────────────────────

// Get student assessments
app.get('/api/assessments/students/:studentId', authenticate, (req, res) => {
  const { studentId } = req.params;
  
  const student = db.prepare(`
    SELECT st.*, s.label as section_label, g.label as grade_label 
    FROM students st
    JOIN sections s ON st.section_id = s.id
    JOIN grades g ON s.grade_id = g.id
    WHERE st.id = ?
  `).get(studentId);
  
  const assessments = db.prepare(`
    SELECT a.*, act.name as activity_name, u.name as staff_name
    FROM assessments a
    JOIN activities act ON a.activity_id = act.id
    JOIN users u ON a.assessed_by = u.id
    WHERE a.student_id = ?
    ORDER BY a.assessed_date DESC
  `).all(studentId);
  
  const activities = db.prepare(`
    SELECT DISTINCT act.* FROM activities act
    JOIN assessments a ON act.id = a.activity_id
    WHERE a.student_id = ?
  `).all(studentId);
  
  const actCounts = {};
  activities.forEach(act => {
    actCounts[act.name] = assessments.filter(a => a.activity_name === act.name).length;
  });
  
  res.json({ student, assessments, activities, actCounts });
});

// Create assessment
app.post('/api/assessments', authenticate, (req, res) => {
  const { student_id, activity_id, assessed_date, score, comment } = req.body;
  
  if (!student_id || !activity_id || !assessed_date || score === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  if (![0, 25, 50, 75, 100].includes(score)) {
    return res.status(400).json({ error: 'Invalid score. Must be 0, 25, 50, 75, or 100' });
  }
  
  // Check for duplicate
  const existing = db.prepare(`
    SELECT id FROM assessments WHERE student_id = ? AND activity_id = ? AND assessed_date = ?
  `).get(student_id, activity_id, assessed_date);
  
  if (existing) {
    return res.status(400).json({ error: 'Assessment already exists for this student, activity, and date' });
  }
  
  // Calculate week number
  const date = new Date(assessed_date);
  const startDate = new Date('2024-06-01');
  const diffDays = Math.floor((date - startDate) / (1000 * 60 * 60 * 24));
  const weekNumber = Math.max(1, Math.min(40, Math.floor(diffDays / 7) + 1));
  
  const result = db.prepare(`
    INSERT INTO assessments (student_id, activity_id, assessed_by, assessed_date, week_number, score, comment)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(student_id, activity_id, req.user.id, assessed_date, weekNumber, score, comment || '');
  
  res.status(201).json({ id: result.lastInsertRowid });
});

// Get staff assignments
app.get('/api/assessments/staff/assignments', authenticate, (req, res) => {
  const assignments = db.prepare(`
    SELECT sa.*, a.name as activity_name, s.label as section_label, g.label as grade_label, sc.name as school_name
    FROM staff_assignments sa
    JOIN activities a ON sa.activity_id = a.id
    JOIN sections s ON sa.section_id = s.id
    JOIN grades g ON s.grade_id = g.id
    JOIN academic_years ay ON g.academic_year_id = ay.id
    JOIN schools sc ON ay.school_id = sc.id
    WHERE sa.user_id = ?
  `).all(req.user.id);
  
  res.json(assignments);
});

// Get students for staff section
app.get('/api/assessments/staff/sections/:sectionId/students', authenticate, (req, res) => {
  const { sectionId } = req.params;
  const { activityId } = req.query;
  
  const students = db.prepare(`
    SELECT id, name, roll_number FROM students WHERE section_id = ? AND is_active = 1
  `).all(sectionId);
  
  const studentsWithCounts = students.map(st => {
    const count = db.prepare(`
      SELECT COUNT(*) as c FROM assessments WHERE student_id = ? AND activity_id = ?
    `).get(st.id, activityId).c;
    return { ...st, assessmentCount: count };
  });
  
  res.json(studentsWithCounts);
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve frontend pages
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.get('/:page.html', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', `${req.params.page}.html`));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Unhandled Error]', err.message);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`BYTE server running → http://localhost:${PORT}`);
});
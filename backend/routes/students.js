const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// GET /api/students/:id — get single student with full details
router.get('/:id', requireAuth, (req, res) => {
  const student = db.prepare(`
    SELECT st.*, sec.label as section_label, sec.id as section_id,
           g.label as grade_label, g.id as grade_id, g.grade_number,
           ay.label as year_label, ay.id as year_id,
           s.name as school_name, s.id as school_id
    FROM students st
    JOIN sections sec ON st.section_id = sec.id
    JOIN grades g ON sec.grade_id = g.id
    JOIN academic_years ay ON g.academic_year_id = ay.id
    JOIN schools s ON ay.school_id = s.id
    WHERE st.id = ? AND st.is_active = 1
  `).get(req.params.id);

  if (!student) return res.status(404).json({ error: 'Student not found' });
  res.json(student);
});

// GET /api/students/section/:sectionId — all students in a section
router.get('/section/:sectionId', requireAuth, (req, res) => {
  const students = db.prepare(`
    SELECT * FROM students
    WHERE section_id = ? AND is_active = 1
    ORDER BY roll_number
  `).all(req.params.sectionId);
  res.json(students);
});

// POST /api/students — add a new student (admin only)
router.post('/', requireAdmin, (req, res) => {
  const { section_id, name, roll_number } = req.body;
  if (!section_id || !name || !roll_number) {
    return res.status(400).json({ error: 'section_id, name, and roll_number are required' });
  }

  // Check roll number not already taken in this section
  const existing = db.prepare(`
    SELECT id FROM students WHERE section_id = ? AND roll_number = ? AND is_active = 1
  `).get(section_id, roll_number);
  if (existing) {
    return res.status(400).json({ error: `Roll number ${roll_number} already exists in this section` });
  }

  const result = db.prepare(`
    INSERT INTO students (section_id, name, roll_number) VALUES (?, ?, ?)
  `).run(section_id, name, roll_number);

  res.status(201).json({ id: result.lastInsertRowid, message: 'Student added successfully' });
});

// POST /api/students/bulk — bulk import students for a section (admin only)
router.post('/bulk', requireAdmin, (req, res) => {
  const { section_id, students } = req.body;
  if (!section_id || !Array.isArray(students) || !students.length) {
    return res.status(400).json({ error: 'section_id and students array are required' });
  }

  const insert = db.prepare(`
    INSERT OR IGNORE INTO students (section_id, name, roll_number) VALUES (?, ?, ?)
  `);

  const insertMany = db.transaction((rows) => {
    let count = 0;
    for (const row of rows) {
      if (!row.name || !row.roll_number) continue;
      insert.run(section_id, row.name.trim(), row.roll_number.trim());
      count++;
    }
    return count;
  });

  const count = insertMany(students);
  res.status(201).json({ message: `${count} students imported successfully` });
});

// PUT /api/students/:id — update student details (admin only)
router.put('/:id', requireAdmin, (req, res) => {
  const { name, roll_number } = req.body;
  if (!name && !roll_number) {
    return res.status(400).json({ error: 'Provide at least name or roll_number to update' });
  }

  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  db.prepare(`
    UPDATE students SET
      name = COALESCE(?, name),
      roll_number = COALESCE(?, roll_number)
    WHERE id = ?
  `).run(name || null, roll_number || null, req.params.id);

  res.json({ message: 'Student updated successfully' });
});

// DELETE /api/students/:id — soft delete (admin only)
router.delete('/:id', requireAdmin, (req, res) => {
  const student = db.prepare('SELECT * FROM students WHERE id = ?').get(req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  db.prepare('UPDATE students SET is_active = 0 WHERE id = ?').run(req.params.id);
  res.json({ message: 'Student deactivated. Their assessment history is preserved.' });
});

// GET /api/students/:id/summary — assessment summary per activity
router.get('/:id/summary', requireAuth, (req, res) => {
  const student = db.prepare(`
    SELECT st.*, sec.label as section_label, g.label as grade_label, s.name as school_name
    FROM students st
    JOIN sections sec ON st.section_id = sec.id
    JOIN grades g ON sec.grade_id = g.id
    JOIN academic_years ay ON g.academic_year_id = ay.id
    JOIN schools s ON ay.school_id = s.id
    WHERE st.id = ?
  `).get(req.params.id);

  if (!student) return res.status(404).json({ error: 'Student not found' });

  const activities = db.prepare(`
    SELECT act.* FROM activities act
    JOIN schools s ON act.school_id = s.id
    JOIN academic_years ay ON ay.school_id = s.id
    JOIN grades g ON g.academic_year_id = ay.id
    JOIN sections sec ON sec.grade_id = g.id
    WHERE sec.id = ? AND act.is_active = 1
  `).all(student.section_id);

  const summary = activities.map(act => {
    const assessments = db.prepare(`
      SELECT a.*, u.name as staff_name
      FROM assessments a
      JOIN users u ON a.assessed_by = u.id
      WHERE a.student_id = ? AND a.activity_id = ?
      ORDER BY a.assessed_date DESC
    `).all(req.params.id, act.id);

    const scores = assessments.map(a => a.score);
    const avg = scores.length ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : 0;
    const target = db.prepare(`
      SELECT ct.min_assessments FROM compliance_targets ct
      JOIN academic_years ay ON ct.academic_year_id = ay.id
      JOIN grades g ON g.academic_year_id = ay.id
      JOIN sections sec ON sec.grade_id = g.id
      WHERE sec.id = ? AND ct.activity_id = ?
    `).get(student.section_id, act.id);

    return {
      activity: act.name,
      activity_id: act.id,
      count: assessments.length,
      target: target ? target.min_assessments : 20,
      averageScore: avg,
      lastAssessed: assessments[0] ? assessments[0].assessed_date : null,
    };
  });

  res.json({ student, summary });
});

module.exports = router;

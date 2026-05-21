const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// GET /api/schools — list all schools with summary stats
router.get('/', requireAuth, (req, res) => {
  const schools = db.prepare('SELECT * FROM schools').all();
  const result = schools.map(school => {
    const year = db.prepare('SELECT * FROM academic_years WHERE school_id = ? AND is_active = 1').get(school.id);
    if (!year) return { ...school, year: null, totalStudents: 0, totalAssessments: 0 };

    const totalStudents = db.prepare(`
      SELECT COUNT(*) as cnt FROM students st
      JOIN sections sec ON st.section_id = sec.id
      JOIN grades g ON sec.grade_id = g.id
      WHERE g.academic_year_id = ? AND st.is_active = 1
    `).get(year.id).cnt;

    const totalAssessments = db.prepare(`
      SELECT COUNT(*) as cnt FROM assessments a
      JOIN students st ON a.student_id = st.id
      JOIN sections sec ON st.section_id = sec.id
      JOIN grades g ON sec.grade_id = g.id
      WHERE g.academic_year_id = ?
    `).get(year.id).cnt;

    return { ...school, year, totalStudents, totalAssessments };
  });
  res.json(result);
});

// GET /api/schools/:schoolId/grades — grades with compliance
router.get('/:schoolId/grades', requireAuth, (req, res) => {
  const year = db.prepare('SELECT * FROM academic_years WHERE school_id = ? AND is_active = 1').get(req.params.schoolId);
  if (!year) return res.json([]);

  const grades = db.prepare('SELECT * FROM grades WHERE academic_year_id = ? ORDER BY grade_number').all(year.id);
  const activities = db.prepare('SELECT * FROM activities WHERE school_id = ? AND is_active = 1').all(req.params.schoolId);
  const targets = db.prepare('SELECT * FROM compliance_targets WHERE academic_year_id = ?').all(year.id);
  const targetMap = {};
  targets.forEach(t => { targetMap[t.activity_id] = t.min_assessments; });

  const result = grades.map(grade => {
    const sections = db.prepare('SELECT * FROM sections WHERE grade_id = ?').all(grade.id);
    const studentIds = sections.flatMap(sec =>
      db.prepare('SELECT id FROM students WHERE section_id = ? AND is_active = 1').all(sec.id).map(s => s.id)
    );
    const sectionCount = sections.length;
    const studentCount = studentIds.length;

    const libActivity = activities.find(a => a.name === 'Library');
    let compliancePct = 0;
    if (libActivity && studentIds.length > 0) {
      const target = targetMap[libActivity.id] || 20;
      const totalDone = studentIds.reduce((sum, sid) => {
        const cnt = db.prepare('SELECT COUNT(*) as cnt FROM assessments WHERE student_id = ? AND activity_id = ?').get(sid, libActivity.id).cnt;
        return sum + cnt;
      }, 0);
      compliancePct = Math.round((totalDone / (studentIds.length * target)) * 100);
    }

    return { ...grade, sectionCount, studentCount, compliancePct };
  });
  res.json({ year, grades: result, activities });
});

// GET /api/schools/:schoolId/grades/:gradeId/sections
router.get('/:schoolId/grades/:gradeId/sections', requireAuth, (req, res) => {
  const sections = db.prepare('SELECT * FROM sections WHERE grade_id = ? ORDER BY label').all(req.params.gradeId);
  const year = db.prepare(`
    SELECT ay.* FROM academic_years ay
    JOIN grades g ON g.academic_year_id = ay.id
    WHERE g.id = ?
  `).get(req.params.gradeId);
  const activities = db.prepare('SELECT * FROM activities WHERE school_id = ? AND is_active = 1').all(req.params.schoolId);
  const targets = db.prepare('SELECT * FROM compliance_targets WHERE academic_year_id = ?').all(year.id);
  const targetMap = {};
  targets.forEach(t => { targetMap[t.activity_id] = t.min_assessments; });

  const result = sections.map(sec => {
    const students = db.prepare('SELECT id FROM students WHERE section_id = ? AND is_active = 1').all(sec.id);
    const studentCount = students.length;
    const activityCompliance = {};
    for (const act of activities) {
      const target = targetMap[act.id] || 20;
      const totalDone = students.reduce((sum, s) => {
        return sum + db.prepare('SELECT COUNT(*) as cnt FROM assessments WHERE student_id = ? AND activity_id = ?').get(s.id, act.id).cnt;
      }, 0);
      activityCompliance[act.name] = studentCount > 0 ? Math.round((totalDone / (studentCount * target)) * 100) : 0;
    }
    return { ...sec, studentCount, activityCompliance };
  });
  res.json({ sections: result, activities });
});

// GET /api/schools/:schoolId/grades/:gradeId/sections/:sectionId/students
router.get('/:schoolId/grades/:gradeId/sections/:sectionId/students', requireAuth, (req, res) => {
  const students = db.prepare('SELECT * FROM students WHERE section_id = ? AND is_active = 1 ORDER BY roll_number').all(req.params.sectionId);
  const activities = db.prepare('SELECT * FROM activities WHERE school_id = ? AND is_active = 1').all(req.params.schoolId);

  const result = students.map(st => {
    const actCounts = {};
    let total = 0;
    for (const act of activities) {
      const cnt = db.prepare('SELECT COUNT(*) as cnt FROM assessments WHERE student_id = ? AND activity_id = ?').get(st.id, act.id).cnt;
      actCounts[act.name] = cnt;
      total += cnt;
    }
    return { ...st, actCounts, total };
  });

  const year = db.prepare(`
    SELECT ay.* FROM academic_years ay
    JOIN grades g ON g.academic_year_id = ay.id
    WHERE g.id = ?
  `).get(req.params.gradeId);
  const targets = db.prepare('SELECT * FROM compliance_targets WHERE academic_year_id = ?').all(year.id);
  const targetMap = {};
  targets.forEach(t => { targetMap[t.activity_id] = t.min_assessments; });

  const activityCompliance = {};
  for (const act of activities) {
    const target = targetMap[act.id] || 20;
    const totalDone = students.reduce((sum, s) => {
      return sum + db.prepare('SELECT COUNT(*) as cnt FROM assessments WHERE student_id = ? AND activity_id = ?').get(s.id, act.id).cnt;
    }, 0);
    activityCompliance[act.name] = students.length > 0 ? Math.round((totalDone / (students.length * target)) * 100) : 0;
  }

  res.json({ students: result, activities, activityCompliance, target: 20 });
});

// ─────────────────────────────────────────────────────────────
// NEW ROUTES
// ─────────────────────────────────────────────────────────────

// POST /api/schools/:schoolId/activities — add a new activity
router.post('/:schoolId/activities', requireAuth, requireAdmin, (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Activity name is required' });

  const schoolId = req.params.schoolId;

  // Check duplicate
  const existing = db.prepare('SELECT id FROM activities WHERE school_id = ? AND LOWER(name) = LOWER(?)').get(schoolId, name.trim());
  if (existing) return res.status(409).json({ error: 'An activity with this name already exists' });

  const result = db.prepare('INSERT INTO activities (school_id, name) VALUES (?, ?)').run(schoolId, name.trim());

  // Also add compliance target for active academic year
  const year = db.prepare('SELECT * FROM academic_years WHERE school_id = ? AND is_active = 1').get(schoolId);
  if (year) {
    db.prepare('INSERT OR IGNORE INTO compliance_targets (academic_year_id, activity_id, min_assessments) VALUES (?, ?, 20)')
      .run(year.id, result.lastInsertRowid);
  }

  res.json({ id: result.lastInsertRowid, name: name.trim(), school_id: schoolId });
});

// POST /api/schools/:schoolId/grades — add a new grade
router.post('/:schoolId/grades', requireAuth, requireAdmin, (req, res) => {
  const { grade_number } = req.body;
  if (!grade_number) return res.status(400).json({ error: 'Grade number is required' });

  const schoolId = req.params.schoolId;
  const year = db.prepare('SELECT * FROM academic_years WHERE school_id = ? AND is_active = 1').get(schoolId);
  if (!year) return res.status(404).json({ error: 'No active academic year found' });

  // Check duplicate
  const existing = db.prepare('SELECT id FROM grades WHERE academic_year_id = ? AND grade_number = ?').get(year.id, grade_number);
  if (existing) return res.status(409).json({ error: `Grade ${grade_number} already exists`, gradeId: existing.id });

  const result = db.prepare('INSERT INTO grades (academic_year_id, grade_number, label) VALUES (?, ?, ?)')
    .run(year.id, grade_number, `Grade ${grade_number}`);

  res.json({ id: result.lastInsertRowid, grade_number, label: `Grade ${grade_number}`, academic_year_id: year.id });
});

// POST /api/schools/:schoolId/grades/:gradeId/sections — add a new section
router.post('/:schoolId/grades/:gradeId/sections', requireAuth, requireAdmin, (req, res) => {
  const { label } = req.body;
  if (!label || !label.trim()) return res.status(400).json({ error: 'Section label is required' });

  const gradeId = req.params.gradeId;

  // Verify grade exists
  const grade = db.prepare('SELECT * FROM grades WHERE id = ?').get(gradeId);
  if (!grade) return res.status(404).json({ error: 'Grade not found' });

  // Check duplicate
  const existing = db.prepare('SELECT id FROM sections WHERE grade_id = ? AND UPPER(label) = UPPER(?)').get(gradeId, label.trim());
  if (existing) return res.status(409).json({ error: `Section ${label.toUpperCase()} already exists in this grade` });

  const result = db.prepare('INSERT INTO sections (grade_id, label) VALUES (?, ?)').run(gradeId, label.trim().toUpperCase());

  res.json({ id: result.lastInsertRowid, grade_id: gradeId, label: label.trim().toUpperCase(), grade_number: grade.grade_number, grade_label: grade.label });
});

module.exports = router;
const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function getCompliancePct(studentIds, activityId, target) {
  if (!studentIds.length) return 0;
  const total = studentIds.reduce((sum, sid) => {
    return sum + db.prepare(
      'SELECT COUNT(*) as cnt FROM assessments WHERE student_id = ? AND activity_id = ?'
    ).get(sid, activityId).cnt;
  }, 0);
  return Math.round((total / (studentIds.length * target)) * 100);
}

function getStatus(pct) {
  if (pct >= 75) return 'on_track';
  if (pct >= 40) return 'partial';
  return 'behind';
}

// ─── ROUTES ───────────────────────────────────────────────────────────────────

// GET /api/compliance/school/:schoolId
// Full school-level compliance summary across all grades, sections, activities
router.get('/school/:schoolId', requireAuth, (req, res) => {
  const year = db.prepare(
    'SELECT * FROM academic_years WHERE school_id = ? AND is_active = 1'
  ).get(req.params.schoolId);
  if (!year) return res.status(404).json({ error: 'No active academic year found' });

  const activities = db.prepare(
    'SELECT * FROM activities WHERE school_id = ? AND is_active = 1'
  ).all(req.params.schoolId);

  const targets = db.prepare(
    'SELECT * FROM compliance_targets WHERE academic_year_id = ?'
  ).all(year.id);
  const targetMap = {};
  targets.forEach(t => { targetMap[t.activity_id] = t.min_assessments; });

  const grades = db.prepare(
    'SELECT * FROM grades WHERE academic_year_id = ? ORDER BY grade_number'
  ).all(year.id);

  const result = grades.map(grade => {
    const sections = db.prepare('SELECT * FROM sections WHERE grade_id = ?').all(grade.id);

    const gradeSummary = sections.map(sec => {
      const students = db.prepare(
        'SELECT id FROM students WHERE section_id = ? AND is_active = 1'
      ).all(sec.id);
      const studentIds = students.map(s => s.id);

      const activityBreakdown = activities.map(act => {
        const target = targetMap[act.id] || 20;
        const pct = getCompliancePct(studentIds, act.id, target);
        return {
          activity: act.name,
          activity_id: act.id,
          target,
          compliancePct: pct,
          status: getStatus(pct),
        };
      });

      const overallPct = activityBreakdown.length
        ? Math.round(activityBreakdown.reduce((s, a) => s + a.compliancePct, 0) / activityBreakdown.length)
        : 0;

      return {
        section_id: sec.id,
        section_label: sec.label,
        studentCount: studentIds.length,
        activities: activityBreakdown,
        overallPct,
        status: getStatus(overallPct),
      };
    });

    const gradeOverall = gradeSummary.length
      ? Math.round(gradeSummary.reduce((s, sec) => s + sec.overallPct, 0) / gradeSummary.length)
      : 0;

    return {
      grade_id: grade.id,
      grade_label: grade.label,
      grade_number: grade.grade_number,
      sections: gradeSummary,
      overallPct: gradeOverall,
      status: getStatus(gradeOverall),
    };
  });

  const schoolOverall = result.length
    ? Math.round(result.reduce((s, g) => s + g.overallPct, 0) / result.length)
    : 0;

  res.json({
    school_id: parseInt(req.params.schoolId),
    year: year.label,
    overallPct: schoolOverall,
    status: getStatus(schoolOverall),
    grades: result,
  });
});

// GET /api/compliance/section/:sectionId
// Detailed compliance for one section — per student, per activity
router.get('/section/:sectionId', requireAuth, (req, res) => {
  const students = db.prepare(
    'SELECT * FROM students WHERE section_id = ? AND is_active = 1 ORDER BY roll_number'
  ).all(req.params.sectionId);

  const year = db.prepare(`
    SELECT ay.* FROM academic_years ay
    JOIN grades g ON g.academic_year_id = ay.id
    JOIN sections sec ON sec.grade_id = g.id
    WHERE sec.id = ?
  `).get(req.params.sectionId);

  const schoolId = db.prepare(`
    SELECT s.id FROM schools s
    JOIN academic_years ay ON ay.school_id = s.id
    JOIN grades g ON g.academic_year_id = ay.id
    JOIN sections sec ON sec.grade_id = g.id
    WHERE sec.id = ?
  `).get(req.params.sectionId);

  const activities = db.prepare(
    'SELECT * FROM activities WHERE school_id = ? AND is_active = 1'
  ).all(schoolId.id);

  const targets = db.prepare(
    'SELECT * FROM compliance_targets WHERE academic_year_id = ?'
  ).all(year.id);
  const targetMap = {};
  targets.forEach(t => { targetMap[t.activity_id] = t.min_assessments; });

  // Per-student breakdown
  const studentBreakdown = students.map(st => {
    const actBreakdown = activities.map(act => {
      const target = targetMap[act.id] || 20;
      const count = db.prepare(
        'SELECT COUNT(*) as cnt FROM assessments WHERE student_id = ? AND activity_id = ?'
      ).get(st.id, act.id).cnt;
      const pct = Math.round((count / target) * 100);
      return { activity: act.name, count, target, pct, status: getStatus(pct) };
    });
    const total = actBreakdown.reduce((s, a) => s + a.count, 0);
    return { ...st, activities: actBreakdown, total };
  });

  // Section-level per activity
  const studentIds = students.map(s => s.id);
  const sectionActivity = activities.map(act => {
    const target = targetMap[act.id] || 20;
    const pct = getCompliancePct(studentIds, act.id, target);
    return { activity: act.name, compliancePct: pct, status: getStatus(pct) };
  });

  res.json({ students: studentBreakdown, sectionActivity });
});

// GET /api/compliance/weekly/:schoolId?week=N
// How many assessments were submitted in a given week vs expected
router.get('/weekly/:schoolId', requireAuth, (req, res) => {
  const weekNum = parseInt(req.query.week) || 1;

  const year = db.prepare(
    'SELECT * FROM academic_years WHERE school_id = ? AND is_active = 1'
  ).get(req.params.schoolId);
  if (!year) return res.status(404).json({ error: 'No active academic year found' });

  const activities = db.prepare(
    'SELECT * FROM activities WHERE school_id = ? AND is_active = 1'
  ).all(req.params.schoolId);

  const allStudentCount = db.prepare(`
    SELECT COUNT(*) as cnt FROM students st
    JOIN sections sec ON st.section_id = sec.id
    JOIN grades g ON sec.grade_id = g.id
    WHERE g.academic_year_id = ? AND st.is_active = 1
  `).get(year.id).cnt;

  const weeklySubmissions = db.prepare(`
    SELECT COUNT(*) as cnt FROM assessments a
    JOIN students st ON a.student_id = st.id
    JOIN sections sec ON st.section_id = sec.id
    JOIN grades g ON sec.grade_id = g.id
    WHERE g.academic_year_id = ? AND a.week_number = ?
  `).get(year.id, weekNum).cnt;

  // Expected: at least 1 assessment per student per activity per week
  const expected = allStudentCount * activities.length;
  const pct = expected > 0 ? Math.round((weeklySubmissions / expected) * 100) : 0;

  // Breakdown by activity
  const byActivity = activities.map(act => {
    const submitted = db.prepare(`
      SELECT COUNT(*) as cnt FROM assessments a
      JOIN students st ON a.student_id = st.id
      JOIN sections sec ON st.section_id = sec.id
      JOIN grades g ON sec.grade_id = g.id
      WHERE g.academic_year_id = ? AND a.week_number = ? AND a.activity_id = ?
    `).get(year.id, weekNum, act.id).cnt;
    return { activity: act.name, submitted, expected: allStudentCount, pct: Math.round((submitted/allStudentCount)*100) };
  });

  res.json({ week: weekNum, submitted: weeklySubmissions, expected, pct, status: getStatus(pct), byActivity });
});

// GET /api/compliance/targets/:yearId — list all targets
router.get('/targets/:yearId', requireAdmin, (req, res) => {
  const targets = db.prepare(`
    SELECT ct.*, act.name as activity_name
    FROM compliance_targets ct
    JOIN activities act ON ct.activity_id = act.id
    WHERE ct.academic_year_id = ?
  `).all(req.params.yearId);
  res.json(targets);
});

// PUT /api/compliance/targets — update a target (admin only)
router.put('/targets', requireAdmin, (req, res) => {
  const { academic_year_id, activity_id, min_assessments } = req.body;
  if (!academic_year_id || !activity_id || !min_assessments) {
    return res.status(400).json({ error: 'academic_year_id, activity_id, min_assessments required' });
  }
  db.prepare(`
    INSERT INTO compliance_targets (academic_year_id, activity_id, min_assessments)
    VALUES (?, ?, ?)
    ON CONFLICT(academic_year_id, activity_id) DO UPDATE SET min_assessments = excluded.min_assessments
  `).run(academic_year_id, activity_id, min_assessments);
  res.json({ message: 'Target updated successfully' });
});

// GET /api/compliance/flagged/:schoolId — students with critically low compliance
router.get('/flagged/:schoolId', requireAdmin, (req, res) => {
  const year = db.prepare(
    'SELECT * FROM academic_years WHERE school_id = ? AND is_active = 1'
  ).get(req.params.schoolId);
  if (!year) return res.json([]);

  const activities = db.prepare(
    'SELECT * FROM activities WHERE school_id = ? AND is_active = 1'
  ).all(req.params.schoolId);

  const targets = db.prepare(
    'SELECT * FROM compliance_targets WHERE academic_year_id = ?'
  ).all(year.id);
  const targetMap = {};
  targets.forEach(t => { targetMap[t.activity_id] = t.min_assessments; });

  const students = db.prepare(`
    SELECT st.*, sec.label as section_label, g.label as grade_label
    FROM students st
    JOIN sections sec ON st.section_id = sec.id
    JOIN grades g ON sec.grade_id = g.id
    WHERE g.academic_year_id = ? AND st.is_active = 1
  `).all(year.id);

  const flagged = students.filter(st => {
    return activities.some(act => {
      const target = targetMap[act.id] || 20;
      const count = db.prepare(
        'SELECT COUNT(*) as cnt FROM assessments WHERE student_id = ? AND activity_id = ?'
      ).get(st.id, act.id).cnt;
      return Math.round((count / target) * 100) < 40;
    });
  }).map(st => {
    const actBreakdown = activities.map(act => {
      const target = targetMap[act.id] || 20;
      const count = db.prepare(
        'SELECT COUNT(*) as cnt FROM assessments WHERE student_id = ? AND activity_id = ?'
      ).get(st.id, act.id).cnt;
      return { activity: act.name, count, target, pct: Math.round((count / target) * 100) };
    });
    return { ...st, activities: actBreakdown };
  });

  res.json(flagged);
});

module.exports = router;

const express = require('express');
const router = express.Router();
const db = require('../db');
const supabase = require('../supabase');
const { requireAuth } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Multer — memory storage (we pipe straight to Supabase, no disk writes)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB per file
  fileFilter: (req, file, cb) => {
    const allowed = /\.(jpe?g|png|webp|gif|bmp|mp4|mov|webm|avi|mp3|wav|m4a|aac|ogg)$/i;
    cb(null, allowed.test(path.extname(file.originalname)));
  }
});

// ─────────────────────────────────────────────────────────
// POST /api/assessments/upload  — upload media to Supabase Storage
// ─────────────────────────────────────────────────────────
router.post('/upload', requireAuth, upload.array('files', 20), async (req, res) => {
  if (!req.files || req.files.length === 0)
    return res.status(400).json({ error: 'No files received' });

  const results = [];

  for (const file of req.files) {
    const ext      = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    const folder   = file.mimetype.startsWith('image') ? 'images'
                   : file.mimetype.startsWith('video') ? 'videos'
                   : 'audio';
    const filePath = `${req.user.id}/${folder}/${safeName}`;

    const { error } = await supabase.storage
      .from('assessment-media')
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false
      });

    if (error) {
      console.error('Supabase upload error:', error.message);
      continue; // skip failed file, don't abort entire batch
    }

    const { data: urlData } = supabase.storage
      .from('assessment-media')
      .getPublicUrl(filePath);

    results.push({
      originalName: file.originalname,
      url: urlData.publicUrl,
      type: file.mimetype,
      folder
    });
  }

  if (results.length === 0)
    return res.status(500).json({ error: 'All file uploads failed' });

  res.json({ files: results });
});

// ─────────────────────────────────────────────────────────
// GET /api/assessments/students/:studentId
// ─────────────────────────────────────────────────────────
router.get('/students/:studentId', requireAuth, async (req, res) => {
  const student = db.prepare(`
    SELECT st.*, sec.label as section_label, g.label as grade_label, s.name as school_name
    FROM students st
    JOIN sections sec ON st.section_id = sec.id
    JOIN grades g ON sec.grade_id = g.id
    JOIN academic_years ay ON g.academic_year_id = ay.id
    JOIN schools s ON ay.school_id = s.id
    WHERE st.id = ?
  `).get(req.params.studentId);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  const { data: assessments, error } = await supabase
    .from('assessments')
    .select('*')
    .eq('student_id', req.params.studentId)
    .order('assessed_date', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });

  const activities = db.prepare(`
    SELECT act.* FROM activities act
    JOIN schools s ON act.school_id = s.id
    JOIN academic_years ay ON ay.school_id = s.id
    JOIN grades g ON g.academic_year_id = ay.id
    JOIN sections sec ON sec.grade_id = g.id
    WHERE sec.id = ? AND act.is_active = 1
  `).all(student.section_id);

  const actCounts = {};
  for (const act of activities) {
    actCounts[act.name] = assessments.filter(a => a.activity_id == act.id).length;
  }

  res.json({ student, assessments, activities, actCounts, target: 20 });
});

// ─────────────────────────────────────────────────────────
// POST /api/assessments — submit new assessment
// ─────────────────────────────────────────────────────────
router.post('/', requireAuth, async (req, res) => {
  const { student_id, activity_id, assessed_date, score, comment,
          skill_category, status, media } = req.body;

  if (![0, 25, 50, 75, 100].includes(Number(score)))
    return res.status(400).json({ error: 'Score must be 0, 25, 50, 75, or 100' });

  if (Number(score) > 50 && (!comment || comment.trim().length < 80))
    return res.status(400).json({ error: `Scores above 50 require a comment of at least 80 characters. You have ${(comment || '').trim().length}.` });

  if (assessed_date > new Date().toISOString().slice(0, 10))
    return res.status(400).json({ error: 'Assessment date cannot be in the future.' });

  const { data: existing } = await supabase
    .from('assessments')
    .select('id')
    .eq('student_id', student_id)
    .eq('activity_id', activity_id)
    .eq('assessed_date', assessed_date)
    .eq('assessed_by', req.user.id)
    .maybeSingle();

  if (existing)
    return res.status(400).json({ error: 'You already submitted an assessment for this student today.' });

  if (comment && comment.trim().length > 20) {
    const { data: prevComments } = await supabase
      .from('assessments')
      .select('comment')
      .eq('student_id', student_id)
      .eq('activity_id', activity_id)
      .eq('assessed_by', req.user.id)
      .order('assessed_date', { ascending: false })
      .limit(5);

    const newTrimmed = comment.trim().toLowerCase().slice(0, 30);
    const tooSimilar = (prevComments || []).some(p =>
      p.comment && p.comment.trim().toLowerCase().slice(0, 30) === newTrimmed
    );
    if (tooSimilar)
      return res.status(400).json({ error: 'This comment looks too similar to a previous entry. Please write a fresh observation.' });
  }

  const year = db.prepare(`
    SELECT ay.* FROM academic_years ay
    JOIN grades g ON g.academic_year_id = ay.id
    JOIN sections sec ON sec.grade_id = g.id
    JOIN students st ON st.section_id = sec.id
    WHERE st.id = ?
  `).get(student_id);

  const startDate  = new Date(year ? year.start_date : '2024-06-01');
  const entryDate  = new Date(assessed_date);
  const week_number = Math.max(1, Math.ceil((entryDate - startDate) / (7 * 86400000)));

  // media is { images: [], videos: [], audio: [] } — store as JSON
  const mediaJson = media ? JSON.stringify(media) : null;

  const { data, error } = await supabase
    .from('assessments')
    .insert([{
      student_id,
      activity_id,
      assessed_by: req.user.id,
      assessed_date,
      week_number,
      score: Number(score),
      comment: comment || '',
      skill_category: skill_category || '',
      status: status || 'submitted',
      media: mediaJson          // ← new column (see Step 3)
    }])
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  res.status(201).json({ id: data.id, message: 'Assessment saved successfully.' });
});

// ─────────────────────────────────────────────────────────
// GET /api/assessments/staff/assignments
// ─────────────────────────────────────────────────────────
router.get('/staff/assignments', requireAuth, (req, res) => {
  const assignments = db.prepare(`
    SELECT sa.*, act.name as activity_name, sec.label as section_label,
           g.label as grade_label, g.id as grade_id, g.grade_number,
           s.name as school_name, s.id as school_id
    FROM staff_assignments sa
    JOIN activities act ON sa.activity_id = act.id
    JOIN sections sec ON sa.section_id = sec.id
    JOIN grades g ON sec.grade_id = g.id
    JOIN academic_years ay ON g.academic_year_id = ay.id
    JOIN schools s ON ay.school_id = s.id
    WHERE sa.user_id = ?
    ORDER BY g.grade_number, sec.label
  `).all(req.user.id);

  res.json(assignments);
});

// ─────────────────────────────────────────────────────────
// GET /api/assessments/staff/sections/:sectionId/students
// ─────────────────────────────────────────────────────────
router.get('/staff/sections/:sectionId/students', requireAuth, (req, res) => {
  const { activityId } = req.query;
  const students = db.prepare(`
    SELECT * FROM students WHERE section_id = ? AND is_active = 1 ORDER BY roll_number
  `).all(req.params.sectionId);

  const result = students.map(st => {
    const cnt = activityId
      ? db.prepare('SELECT COUNT(*) as cnt FROM assessments WHERE student_id = ? AND activity_id = ?').get(st.id, activityId).cnt
      : 0;
    return { ...st, assessmentCount: cnt };
  }).sort((a, b) => a.assessmentCount - b.assessmentCount);

  res.json(result);
});

// ─────────────────────────────────────────────────────────
// GET /api/assessments/by-student/:studentId
// ─────────────────────────────────────────────────────────
router.get('/by-student/:studentId', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('assessments')
    .select('*')
    .eq('student_id', req.params.studentId)
    .eq('assessed_by', req.user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data || null);
});

// ─────────────────────────────────────────────────────────
// PATCH /api/assessments/:id
// ─────────────────────────────────────────────────────────
router.patch('/:id', requireAuth, async (req, res) => {
  const { skill_category, score, comment, status, assessed_date } = req.body;
  const { data, error } = await supabase
    .from('assessments')
    .update({ skill_category, score, comment, status, assessed_date })
    .eq('id', req.params.id)
    .eq('assessed_by', req.user.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ─────────────────────────────────────────────────────────
// DELETE /api/assessments/:id
// ─────────────────────────────────────────────────────────
router.delete('/:id', requireAuth, async (req, res) => {
  const { error } = await supabase
    .from('assessments')
    .delete()
    .eq('id', req.params.id)
    .eq('assessed_by', req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ message: 'Assessment deleted.' });
});

module.exports = router;
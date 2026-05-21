const { getDb } = require('../db');
const { evaluateWithClaude } = require('../services/evaluationService');
const path = require('path');

// ─────────────────────────────────────────────
// POST /api/students/:studentId/evaluations
// Upload files + kick off AI evaluation
// ─────────────────────────────────────────────
async function createEvaluation(req, res) {
  try {
    const { studentId } = req.params;
    const { subject, exam_type, total_marks, exam_date, school_id } = req.body;

    // Validate required fields
    if (!subject || !exam_type || !total_marks || !exam_date) {
      return res.status(400).json({ error: 'Missing required fields: subject, exam_type, total_marks, exam_date' });
    }

    // Validate all 3 files were uploaded
    const files = req.files;
    if (!files.question_paper || !files.answer_sheet || !files.evaluation_key) {
      return res.status(400).json({ error: 'All 3 files are required: question_paper, answer_sheet, evaluation_key' });
    }

    const questionPaperPath = files.question_paper[0].path;
    const answerSheetPath   = files.answer_sheet[0].path;
    const evaluationKeyPath = files.evaluation_key[0].path;

    const db = getDb();

    // Insert a pending record first so we can return immediately
    const insert = db.prepare(`
      INSERT INTO paper_evaluations
        (student_id, school_id, subject, exam_type, exam_date, total_marks,
         question_paper_path, answer_sheet_path, evaluation_key_path, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'processing')
    `);

    const info = insert.run(
      studentId,
      school_id || 1,
      subject,
      exam_type,
      exam_date,
      parseInt(total_marks),
      questionPaperPath,
      answerSheetPath,
      evaluationKeyPath
    );

    const evaluationId = info.lastInsertRowid;

    // Run AI evaluation asynchronously — don't make the teacher wait
    runAiEvaluation(evaluationId, {
      questionPaperPath,
      answerSheetPath,
      evaluationKeyPath,
      subject,
      examType: exam_type,
      totalMarks: parseInt(total_marks)
    }).catch(err => {
      console.error(`[Evaluation ${evaluationId}] AI failed:`, err.message);
    });

    return res.status(202).json({
      message: 'Files uploaded. AI evaluation is running.',
      evaluation_id: evaluationId,
      status: 'processing'
    });

  } catch (err) {
    console.error('[createEvaluation]', err);
    return res.status(500).json({ error: 'Server error', detail: err.message });
  }
}

// ─────────────────────────────────────────────
// Background job: call Claude, save result
// ─────────────────────────────────────────────
async function runAiEvaluation(evaluationId, params) {
  const db = getDb();

  try {
    const result = await evaluateWithClaude(params);

    const update = db.prepare(`
      UPDATE paper_evaluations SET
        obtained_marks   = ?,
        percentage       = ?,
        grade            = ?,
        question_results = ?,
        ai_insights      = ?,
        ai_suggestion    = ?,
        status           = 'completed',
        updated_at       = datetime('now')
      WHERE id = ?
    `);

    update.run(
      result.obtained_marks,
      result.percentage,
      result.grade,
      JSON.stringify(result.question_results),
      JSON.stringify(result.ai_insights),
      result.ai_suggestion,
      evaluationId
    );

    console.log(`[Evaluation ${evaluationId}] Completed — ${result.obtained_marks}/${params.totalMarks} (${result.grade})`);

  } catch (err) {
    db.prepare(`
      UPDATE paper_evaluations SET status = 'failed', updated_at = datetime('now') WHERE id = ?
    `).run(evaluationId);
    throw err;
  }
}

// ─────────────────────────────────────────────
// GET /api/students/:studentId/evaluations/:id
// Poll for result after submission
// ─────────────────────────────────────────────
function getEvaluation(req, res) {
  try {
    const { studentId, id } = req.params;
    const db = getDb();

    const row = db.prepare(`
      SELECT * FROM paper_evaluations WHERE id = ? AND student_id = ?
    `).get(id, studentId);

    if (!row) {
      return res.status(404).json({ error: 'Evaluation not found' });
    }

    // Parse JSON fields
    const evaluation = {
      ...row,
      question_results: row.question_results ? JSON.parse(row.question_results) : [],
      ai_insights:      row.ai_insights      ? JSON.parse(row.ai_insights)      : []
    };

    return res.json(evaluation);

  } catch (err) {
    console.error('[getEvaluation]', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

// ─────────────────────────────────────────────
// GET /api/students/:studentId/evaluations
// List all evaluations for a student
// ─────────────────────────────────────────────
function listEvaluations(req, res) {
  try {
    const { studentId } = req.params;
    const db = getDb();

    const rows = db.prepare(`
      SELECT id, subject, exam_type, exam_date, total_marks,
             obtained_marks, percentage, grade, status, created_at
      FROM paper_evaluations
      WHERE student_id = ?
      ORDER BY exam_date DESC, created_at DESC
    `).all(studentId);

    return res.json(rows);

  } catch (err) {
    console.error('[listEvaluations]', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

// ─────────────────────────────────────────────
// DELETE /api/students/:studentId/evaluations/:id
// ─────────────────────────────────────────────
function deleteEvaluation(req, res) {
  try {
    const { studentId, id } = req.params;
    const db = getDb();

    const result = db.prepare(`
      DELETE FROM paper_evaluations WHERE id = ? AND student_id = ?
    `).run(id, studentId);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Evaluation not found' });
    }

    return res.json({ message: 'Deleted successfully' });

  } catch (err) {
    console.error('[deleteEvaluation]', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

module.exports = {
  createEvaluation,
  getEvaluation,
  listEvaluations,
  deleteEvaluation
};

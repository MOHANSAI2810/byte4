const express = require('express');
const router = express.Router({ mergeParams: true }); // mergeParams to access :studentId

const { uploadEvaluationFiles } = require('../middleware/uploadMiddleware');
const {
  createEvaluation,
  getEvaluation,
  listEvaluations,
  deleteEvaluation
} = require('../controllers/evaluationController');

// All routes are nested under /api/students/:studentId/evaluations

// List all evaluations for a student
router.get('/', listEvaluations);

// Upload files + start AI evaluation
router.post('/', uploadEvaluationFiles, createEvaluation);

// Get a single evaluation (use this to poll for result)
router.get('/:id', getEvaluation);

// Delete an evaluation
router.delete('/:id', deleteEvaluation);

module.exports = router;

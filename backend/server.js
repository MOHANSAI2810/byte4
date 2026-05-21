require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const evaluationRoutes = require('./routes/evaluations');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Serve uploaded files (so frontend can preview them)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ──────────────────────────────────

// Paper Evaluation — nested under students
app.use('/api/students/:studentId/evaluations', evaluationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Global error handler ─────────────────────
app.use((err, req, res, next) => {
  // Multer file size / type errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File too large. Max 20 MB per file.' });
  }
  console.error('[Unhandled Error]', err.message);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ── Start ────────────────────────────────────
app.listen(PORT, () => {
  console.log(`BYTE server running → http://localhost:${PORT}`);
});

-- Paper Evaluations Table
CREATE TABLE IF NOT EXISTS paper_evaluations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  school_id INTEGER NOT NULL,
  subject TEXT NOT NULL,
  exam_type TEXT NOT NULL,         -- 'unit_test' | 'quarterly' | 'half_yearly' | 'annual'
  exam_date TEXT NOT NULL,
  total_marks INTEGER NOT NULL,
  obtained_marks INTEGER,
  percentage REAL,
  grade TEXT,                      -- 'Excellent' | 'Good' | 'Average' | 'Needs Work'
  status TEXT DEFAULT 'pending',   -- 'pending' | 'processing' | 'completed' | 'failed'

  -- file paths (stored relative to /uploads/evaluations/)
  question_paper_path TEXT,
  answer_sheet_path TEXT,
  evaluation_key_path TEXT,

  -- AI output (stored as JSON strings)
  question_results TEXT,           -- JSON array of per-question results
  ai_insights TEXT,                -- JSON array of insight strings
  ai_suggestion TEXT,              -- plain text suggestion

  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Index for fast student lookups
CREATE INDEX IF NOT EXISTS idx_evaluations_student
  ON paper_evaluations(student_id);

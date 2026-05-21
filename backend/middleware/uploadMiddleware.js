const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'evaluations');

// Make sure the upload folder exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const studentId = req.params.studentId || 'unknown';
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    // e.g. student_42_question_paper_1716201600000.pdf
    cb(null, `student_${studentId}_${file.fieldname}_${timestamp}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${ext} is not allowed`), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 } // 20 MB per file
});

// Expect exactly these 3 field names from the frontend FormData
const uploadEvaluationFiles = upload.fields([
  { name: 'question_paper', maxCount: 1 },
  { name: 'answer_sheet',   maxCount: 1 },
  { name: 'evaluation_key', maxCount: 1 }
]);

module.exports = { uploadEvaluationFiles };

const fs = require('fs');
const path = require('path');

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = 'claude-opus-4-5';

/**
 * Read a file and convert to base64 for Claude's vision input
 */
function fileToBase64(filePath) {
  const buffer = fs.readFileSync(filePath);
  return buffer.toString('base64');
}

/**
 * Get media type from file extension
 */
function getMediaType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    '.pdf':  'application/pdf',
    '.jpg':  'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png':  'image/png',
    '.webp': 'image/webp'
  };
  return map[ext] || 'application/pdf';
}

/**
 * Build a content block for Claude (image or document)
 */
function buildFileBlock(filePath) {
  const mediaType = getMediaType(filePath);
  const data = fileToBase64(filePath);

  if (mediaType === 'application/pdf') {
    return {
      type: 'document',
      source: { type: 'base64', media_type: 'application/pdf', data }
    };
  } else {
    return {
      type: 'image',
      source: { type: 'base64', media_type: mediaType, data }
    };
  }
}

/**
 * Main evaluation function
 * Sends all 3 files to Claude and gets structured JSON back
 */
async function evaluateWithClaude({ questionPaperPath, answerSheetPath, evaluationKeyPath, subject, examType, totalMarks }) {
  const systemPrompt = `You are an expert school teacher and paper evaluator.
You will be given:
1. A question paper
2. A student's answer sheet
3. An evaluation key / model answer / rubric

Your job is to carefully evaluate the student's answers against the evaluation key and return a structured JSON result.

IMPORTANT: Respond ONLY with valid JSON. No explanation, no markdown, no code fences. Just raw JSON.

The JSON must follow this exact structure:
{
  "obtained_marks": <number>,
  "percentage": <number, 2 decimal places>,
  "grade": "<Excellent|Good|Average|Needs Work>",
  "question_results": [
    {
      "question_number": <number>,
      "topic": "<short topic name>",
      "max_marks": <number>,
      "obtained_marks": <number>,
      "status": "<correct|partial|incorrect>",
      "feedback": "<one sentence feedback>"
    }
  ],
  "ai_insights": [
    {
      "type": "<strength|weakness|observation|trend>",
      "text": "<insight text>"
    }
  ],
  "ai_suggestion": "<2-3 sentence actionable suggestion for the teacher>"
}

Grade scale: Excellent = 90%+, Good = 70-89%, Average = 50-69%, Needs Work = below 50%.`;

  const userContent = [
    {
      type: 'text',
      text: `Please evaluate this student's paper.\n\nSubject: ${subject}\nExam Type: ${examType}\nTotal Marks: ${totalMarks}\n\nDocument 1 below is the QUESTION PAPER:`
    },
    buildFileBlock(questionPaperPath),
    { type: 'text', text: 'Document 2 below is the STUDENT\'S ANSWER SHEET:' },
    buildFileBlock(answerSheetPath),
    { type: 'text', text: 'Document 3 below is the EVALUATION KEY / MODEL ANSWER:' },
    buildFileBlock(evaluationKeyPath),
    {
      type: 'text',
      text: `Now evaluate the student's answers against the key. Return ONLY the JSON result as described.`
    }
  ];

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userContent }]
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Claude API error: ${response.status} — ${err}`);
  }

  const data = await response.json();
  const rawText = data.content.map(b => b.text || '').join('').trim();

  // Strip any accidental markdown fences
  const clean = rawText.replace(/```json|```/g, '').trim();

  let result;
  try {
    result = JSON.parse(clean);
  } catch (e) {
    throw new Error(`Failed to parse Claude response as JSON: ${clean}`);
  }

  return result;
}

module.exports = { evaluateWithClaude };

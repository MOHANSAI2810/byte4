/**
 * BYTE — Paper Evaluation API client
 * Drop this in your frontend/js/ folder and include it in paper-evaluation.html
 *
 * Usage:
 *   const api = new EvaluationAPI(studentId);
 *   await api.submit(formElement);
 */

class EvaluationAPI {
  constructor(studentId) {
    this.studentId = studentId;
    this.baseUrl = `/api/students/${studentId}/evaluations`;
  }

  /**
   * Submit all 3 files + exam details.
   * Calls onProgress(message) while polling for result.
   * Returns the completed evaluation object.
   */
  async submit(formData, { onProgress } = {}) {
    // Step 1: Upload files and start evaluation
    onProgress?.('Uploading files...');

    const res = await fetch(this.baseUrl, {
      method: 'POST',
      body: formData   // FormData with question_paper, answer_sheet, evaluation_key + fields
      // NOTE: Do NOT set Content-Type header — browser sets it with the boundary automatically
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Upload failed');
    }

    const { evaluation_id } = await res.json();
    onProgress?.('Files uploaded. AI is evaluating...');

    // Step 2: Poll every 3 seconds until status is completed or failed
    const result = await this.poll(evaluation_id, onProgress);
    return result;
  }

  /**
   * Poll GET /evaluations/:id until status != 'processing'
   */
  async poll(evaluationId, onProgress, maxAttempts = 30) {
    for (let i = 0; i < maxAttempts; i++) {
      await sleep(3000);

      const res = await fetch(`${this.baseUrl}/${evaluationId}`);
      const data = await res.json();

      if (data.status === 'completed') {
        onProgress?.('Evaluation complete!');
        return data;
      }

      if (data.status === 'failed') {
        throw new Error('AI evaluation failed. Please try again.');
      }

      const elapsed = (i + 1) * 3;
      onProgress?.(`AI is evaluating... (${elapsed}s)`);
    }

    throw new Error('Evaluation timed out. Please check back later.');
  }

  /** Fetch all past evaluations for this student */
  async list() {
    const res = await fetch(this.baseUrl);
    if (!res.ok) throw new Error('Failed to load evaluations');
    return res.json();
  }

  /** Fetch a single evaluation by ID */
  async get(evaluationId) {
    const res = await fetch(`${this.baseUrl}/${evaluationId}`);
    if (!res.ok) throw new Error('Evaluation not found');
    return res.json();
  }

  /** Delete an evaluation */
  async delete(evaluationId) {
    const res = await fetch(`${this.baseUrl}/${evaluationId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete');
    return res.json();
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}


// ── Wire up the Run button in paper-evaluation.html ──────────────

document.addEventListener('DOMContentLoaded', () => {
  const runBtn = document.querySelector('.eval-btn');
  if (!runBtn) return;

  // Get studentId from the URL: /pages/paper-evaluation.html?studentId=42
  const params = new URLSearchParams(window.location.search);
  const studentId = params.get('studentId');
  if (!studentId) {
    console.warn('No studentId in URL. API calls will not work.');
    return;
  }

  const api = new EvaluationAPI(studentId);

  runBtn.addEventListener('click', async () => {
    const formData = new FormData();

    // Files
    const qpFile = document.getElementById('input-qp')?.files[0];
    const asFile = document.getElementById('input-as')?.files[0];
    const ekFile = document.getElementById('input-ek')?.files[0];

    if (!qpFile || !asFile || !ekFile) {
      alert('Please upload all 3 files before running evaluation.');
      return;
    }

    formData.append('question_paper', qpFile);
    formData.append('answer_sheet',   asFile);
    formData.append('evaluation_key', ekFile);

    // Exam details
    const subject    = document.querySelector('select[name="subject"]')?.value;
    const exam_type  = document.querySelector('select[name="exam_type"]')?.value;
    const total_marks = document.querySelector('input[name="total_marks"]')?.value;
    const exam_date  = document.querySelector('input[name="exam_date"]')?.value;

    formData.append('subject',     subject    || 'Mathematics');
    formData.append('exam_type',   exam_type  || 'quarterly');
    formData.append('total_marks', total_marks || '50');
    formData.append('exam_date',   exam_date  || new Date().toISOString().split('T')[0]);

    runBtn.disabled = true;

    try {
      const result = await api.submit(formData, {
        onProgress: (msg) => {
          runBtn.innerHTML = `⟳ ${msg}`;
        }
      });

      // Render the result into the page
      renderResult(result);

      runBtn.innerHTML = '✓ Evaluation Complete';
      runBtn.style.background = 'var(--green)';

    } catch (err) {
      alert(err.message);
      runBtn.disabled = false;
      runBtn.innerHTML = '✦ Run AI Evaluation';
    }
  });
});

/**
 * Take the evaluation result object and update the DOM.
 * Customize this to match your HTML structure.
 */
function renderResult(evaluation) {
  // Score
  const scoreNum = document.querySelector('.score-num');
  const scoreTotal = document.querySelector('.score-total');
  const scorePct = document.querySelector('.score-pct');

  if (scoreNum) scoreNum.textContent = evaluation.obtained_marks;
  if (scoreTotal) scoreTotal.textContent = `out of ${evaluation.total_marks}`;
  if (scorePct) scorePct.textContent = `${evaluation.percentage}% · ${evaluation.grade}`;

  // Question results
  const qContainer = document.querySelector('.question-rows');
  if (qContainer && evaluation.question_results?.length) {
    qContainer.innerHTML = evaluation.question_results.map(q => {
      const pct = (q.obtained_marks / q.max_marks) * 100;
      const color = q.status === 'correct' ? 'var(--green)' : q.status === 'partial' ? 'var(--amber)' : 'var(--red)';
      return `
        <div class="question-row">
          <div class="q-num">Q${q.question_number}</div>
          <div class="q-content">
            <div class="q-text">${q.topic}</div>
            <div class="q-feedback">${q.feedback}</div>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%; background:${color};"></div></div>
          </div>
          <div class="q-marks">
            <div class="q-score" style="color:${color};">${q.obtained_marks}</div>
            <div class="q-max">/ ${q.max_marks}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  // AI Insights
  const insightsContainer = document.querySelector('.insights-list');
  if (insightsContainer && evaluation.ai_insights?.length) {
    const colorMap = { strength: 'var(--green)', weakness: 'var(--red)', observation: 'var(--amber)', trend: 'var(--blue)' };
    insightsContainer.innerHTML = evaluation.ai_insights.map(ins => `
      <div class="insight-row">
        <div class="dot" style="background:${colorMap[ins.type] || 'var(--blue)'};"></div>
        <span>${ins.text}</span>
      </div>
    `).join('');
  }

  // Suggestion
  const suggestionBox = document.querySelector('.suggestion-box span');
  if (suggestionBox && evaluation.ai_suggestion) {
    suggestionBox.textContent = evaluation.ai_suggestion;
  }
}

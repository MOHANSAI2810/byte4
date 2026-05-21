import { useState } from 'react'

// ── CSS ──────────────────────────────────────────────────────────────────────
const CSS = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg-primary: #0d1117;
    --bg-secondary: #161b22;
    --bg-card: #1c2128;
    --bg-hover: #21262d;
    --border: rgba(255,255,255,0.1);
    --border-accent: rgba(255,255,255,0.15);
    --text-primary: #e6edf3;
    --text-secondary: #8b949e;
    --text-muted: #6e7681;
    --blue: #388bfd;
    --blue-bg: #1f3a5c;
    --green: #3fb950;
    --green-bg: #1a3028;
    --amber: #d29922;
    --amber-bg: #3d2a00;
    --red: #f85149;
    --red-bg: #3d1a1a;
    --purple: #a371f7;
    --purple-bg: #2d1f4e;
    --teal: #39c5cf;
    --teal-bg: #0d2f33;
    --radius: 8px;
    --radius-lg: 12px;
    --sidebar-w: 220px;
  }
  html, body, #root { height: 100%; }
  body {
    background: var(--bg-primary);
    color: var(--text-primary);
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
    font-size: 14px;
    line-height: 1.5;
  }
  .topbar {
    position: fixed; top: 0; left: 0; right: 0; height: 52px;
    background: var(--bg-secondary);
    border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 20px 0 0; z-index: 100;
  }
  .topbar-left {
    display: flex; align-items: center; width: var(--sidebar-w);
    padding: 0 20px; border-right: 1px solid var(--border); height: 100%;
  }
  .logo-icon {
    width: 32px; height: 32px; background: var(--blue-bg);
    border-radius: var(--radius); display: flex; align-items: center;
    justify-content: center; font-size: 16px; margin-right: 10px; flex-shrink: 0;
  }
  .logo { font-size: 18px; font-weight: 700; letter-spacing: -0.5px; }
  .logo-school { font-size: 11px; color: var(--text-muted); margin-top: 1px; }
  .topbar-right { display: flex; align-items: center; gap: 14px; }
  .topbar-badge { font-size: 11px; background: var(--blue-bg); color: var(--blue); padding: 2px 8px; border-radius: 20px; }
  .user-pill { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-secondary); }
  .user-avatar {
    width: 28px; height: 28px; border-radius: 50%; background: var(--purple-bg);
    color: var(--purple); display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-weight: 600;
  }
  .btn-logout { font-size: 12px; color: var(--text-muted); background: none; border: none; cursor: pointer; }
  .btn-logout:hover { color: var(--text-primary); }
  .layout { display: flex; margin-top: 52px; min-height: calc(100vh - 52px); }
  .sidebar {
    width: var(--sidebar-w); background: var(--bg-secondary);
    border-right: 1px solid var(--border);
    position: fixed; top: 52px; bottom: 0; left: 0;
    overflow-y: auto; padding: 20px 12px;
    display: flex; flex-direction: column;
  }
  .nav-label {
    font-size: 10px; font-weight: 600; letter-spacing: 0.08em;
    color: var(--text-muted); text-transform: uppercase;
    padding: 0 8px; margin-bottom: 6px; margin-top: 16px;
  }
  .nav-label:first-child { margin-top: 0; }
  .nav-item {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 10px; border-radius: var(--radius);
    font-size: 13px; color: var(--text-secondary);
    cursor: pointer; text-decoration: none;
    transition: background 0.15s, color 0.15s; border: none; background: none; width: 100%;
  }
  .nav-item:hover { background: var(--bg-hover); color: var(--text-primary); }
  .nav-item.active { background: var(--bg-hover); color: var(--text-primary); }
  .nav-icon { width: 16px; text-align: center; font-size: 15px; flex-shrink: 0; }
  .sidebar-footer { margin-top: auto; padding-top: 16px; border-top: 1px solid var(--border); }
  .sidebar-user { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: var(--radius); }
  .sidebar-user-info .name { font-size: 13px; font-weight: 500; }
  .sidebar-user-info .role { font-size: 11px; color: var(--text-muted); }
  .main { margin-left: var(--sidebar-w); flex: 1; padding: 28px 32px; max-width: 1100px; }
  .breadcrumb { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); margin-bottom: 16px; }
  .breadcrumb span.sep { color: var(--text-muted); }
  .breadcrumb span.current { color: var(--text-primary); }
  .breadcrumb button { background: none; border: none; color: var(--text-secondary); cursor: pointer; font-size: 12px; padding: 0; }
  .breadcrumb button:hover { color: var(--blue); }
  .page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; }
  .page-title { font-size: 24px; font-weight: 600; margin-bottom: 4px; }
  .page-subtitle { font-size: 13px; color: var(--text-secondary); }
  .student-badge {
    display: flex; align-items: center; gap: 10px;
    background: var(--bg-card); border: 1px solid var(--border);
    border-radius: var(--radius-lg); padding: 10px 16px; flex-shrink: 0;
  }
  .student-avatar {
    width: 36px; height: 36px; border-radius: 50%; background: var(--purple-bg);
    color: var(--purple); display: flex; align-items: center; justify-content: center;
    font-size: 13px; font-weight: 600;
  }
  .student-info .name { font-size: 14px; font-weight: 500; }
  .student-info .meta { font-size: 12px; color: var(--text-secondary); }
  .tabs { display: flex; border-bottom: 1px solid var(--border); margin-bottom: 24px; overflow-x: auto; }
  .tab {
    padding: 10px 16px; font-size: 13px; color: var(--text-secondary);
    cursor: pointer; border-bottom: 2px solid transparent; margin-bottom: -1px;
    white-space: nowrap; background: none; border-top: none; border-left: none; border-right: none;
    transition: color 0.15s;
  }
  .tab:hover { color: var(--text-primary); }
  .tab.active { color: var(--blue); border-bottom-color: var(--blue); }
  .step-bar {
    display: flex; align-items: center; margin-bottom: 22px;
    background: var(--bg-card); border: 1px solid var(--border);
    border-radius: var(--radius-lg); padding: 14px 20px;
  }
  .step { display: flex; align-items: center; gap: 8px; }
  .step-num {
    width: 24px; height: 24px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-weight: 600; flex-shrink: 0;
  }
  .step.done .step-num { background: var(--green-bg); color: var(--green); }
  .step.active .step-num { background: var(--blue-bg); color: var(--blue); border: 1px solid var(--blue); }
  .step.pending .step-num { background: var(--bg-hover); color: var(--text-muted); }
  .step-label { font-size: 12px; }
  .step.done .step-label { color: var(--green); }
  .step.active .step-label { color: var(--blue); font-weight: 500; }
  .step.pending .step-label { color: var(--text-muted); }
  .step-line { flex: 1; height: 1px; background: var(--border); margin: 0 10px; }
  .step-line.done { background: var(--green); opacity: 0.4; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
  .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; margin-bottom: 16px; }
  .grid-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 20px; }
  .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
  .card-title { font-size: 10px; font-weight: 600; letter-spacing: 0.08em; color: var(--text-secondary); text-transform: uppercase; }
  .badge { font-size: 11px; padding: 3px 10px; border-radius: 20px; font-weight: 500; white-space: nowrap; }
  .badge-green { background: var(--green-bg); color: var(--green); }
  .badge-amber { background: var(--amber-bg); color: var(--amber); }
  .badge-blue { background: var(--blue-bg); color: var(--blue); }
  .badge-red { background: var(--red-bg); color: var(--red); }
  .badge-purple { background: var(--purple-bg); color: var(--purple); }
  .badge-teal { background: var(--teal-bg); color: var(--teal); }
  .upload-zone {
    border: 1.5px dashed var(--border-accent); border-radius: var(--radius);
    padding: 24px 16px; text-align: center; cursor: pointer;
    transition: border-color 0.2s, background 0.2s;
  }
  .upload-zone:hover { border-color: var(--blue); background: rgba(56,139,253,0.04); }
  .upload-icon-wrap {
    width: 42px; height: 42px; border-radius: var(--radius);
    display: flex; align-items: center; justify-content: center;
    margin: 0 auto 10px; font-size: 20px;
  }
  .uz-label { font-size: 13px; font-weight: 500; margin-bottom: 3px; }
  .uz-sub { font-size: 11px; color: var(--text-muted); margin-bottom: 10px; }
  .btn-upload {
    background: none; border: 1px solid var(--border-accent); color: var(--blue);
    padding: 5px 14px; border-radius: var(--radius); font-size: 12px;
    cursor: pointer; transition: background 0.15s;
  }
  .btn-upload:hover { background: var(--blue-bg); }
  .uploaded-file {
    display: flex; align-items: center; gap: 10px;
    background: var(--bg-hover); border: 1px solid var(--border);
    border-radius: var(--radius); padding: 9px 12px; margin-top: 10px;
  }
  .file-icon { width: 30px; height: 30px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 14px; flex-shrink: 0; }
  .file-name { font-size: 12px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .file-meta { font-size: 11px; color: var(--text-muted); margin-top: 1px; }
  .uz-tip { margin-top: 10px; font-size: 11px; color: var(--text-muted); padding: 8px 10px; background: var(--bg-hover); border-radius: 6px; line-height: 1.5; }
  .exam-meta-row { display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-end; }
  .form-field label { display: block; font-size: 11px; color: var(--text-muted); margin-bottom: 5px; letter-spacing: 0.04em; text-transform: uppercase; }
  .form-field select, .form-field input {
    background: var(--bg-hover); border: 1px solid var(--border);
    color: var(--text-primary); padding: 7px 10px;
    border-radius: var(--radius); font-size: 13px; outline: none; transition: border-color 0.15s;
  }
  .form-field select:focus, .form-field input:focus { border-color: var(--blue); }
  .form-field input[type="number"] { width: 80px; }
  .form-field input[type="date"] { width: 150px; }
  .all-ready {
    display: flex; align-items: center; gap: 8px; padding: 8px 14px;
    background: var(--green-bg); border: 1px solid rgba(63,185,80,0.2);
    border-radius: var(--radius); font-size: 12px; color: var(--green); margin-left: auto;
  }
  .eval-btn {
    width: 100%; border: none; padding: 12px;
    border-radius: var(--radius); font-size: 14px; font-weight: 500;
    cursor: pointer; margin-top: 16px;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    transition: background 0.15s, transform 0.1s;
  }
  .eval-btn:disabled { opacity: 0.7; cursor: not-allowed; }
  .eval-btn .eta { font-size: 11px; opacity: 0.75; background: rgba(0,0,0,0.2); padding: 2px 8px; border-radius: 20px; }
  .results-grid { display: grid; grid-template-columns: auto 1fr; gap: 24px; align-items: start; }
  .score-panel { text-align: center; padding: 16px 20px; background: var(--bg-hover); border-radius: var(--radius-lg); min-width: 150px; }
  .score-circle {
    width: 80px; height: 80px; border-radius: 50%; border: 3px solid var(--green);
    display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 0 auto 12px;
  }
  .score-num { font-size: 22px; font-weight: 700; color: var(--green); }
  .score-total { font-size: 10px; color: var(--text-muted); }
  .score-pct { font-size: 13px; font-weight: 600; color: var(--green); margin-bottom: 12px; }
  .stat-mini { text-align: center; padding: 10px 6px; background: var(--bg-card); border-radius: var(--radius); }
  .stat-mini .val { font-size: 18px; font-weight: 700; margin-bottom: 1px; }
  .stat-mini .lbl { font-size: 10px; color: var(--text-muted); }
  .question-row { display: flex; align-items: flex-start; gap: 10px; padding: 11px 0; border-bottom: 1px solid var(--border); }
  .question-row:last-child { border-bottom: none; }
  .q-num { width: 26px; height: 26px; min-width: 26px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 600; background: var(--bg-hover); color: var(--text-secondary); }
  .q-content { flex: 1; }
  .q-text { font-size: 13px; margin-bottom: 3px; }
  .q-feedback { font-size: 12px; color: var(--text-secondary); }
  .progress-bar { height: 4px; background: var(--bg-hover); border-radius: 10px; overflow: hidden; margin-top: 6px; }
  .progress-fill { height: 100%; border-radius: 10px; }
  .q-marks { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; min-width: 48px; }
  .q-score { font-size: 14px; font-weight: 600; }
  .q-max { font-size: 11px; color: var(--text-muted); }
  .insight-row { display: flex; align-items: flex-start; gap: 10px; padding: 7px 0; font-size: 13px; line-height: 1.5; border-bottom: 1px solid var(--border); }
  .insight-row:last-of-type { border-bottom: none; }
  .dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; margin-top: 5px; }
  .suggestion-box { margin-top: 12px; padding: 10px 12px; background: var(--bg-hover); border-radius: var(--radius); font-size: 12px; color: var(--text-secondary); line-height: 1.6; border-left: 3px solid var(--blue); }
  .past-item { display: flex; align-items: center; gap: 10px; padding: 10px; background: var(--bg-hover); border-radius: var(--radius); }
  .past-score { width: 36px; height: 36px; border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
  .mb-16 { margin-bottom: 16px; }
  .gap-col { display: flex; flex-direction: column; gap: 8px; }
  .placeholder-page { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 60vh; gap: 12px; color: var(--text-muted); }
  .placeholder-page .ph-icon { font-size: 48px; opacity: 0.4; }
  .placeholder-page h2 { font-size: 20px; color: var(--text-secondary); }
  .placeholder-page p { font-size: 13px; }
  .error-box { margin-top: 12px; padding: 12px 14px; background: var(--red-bg); border: 1px solid rgba(248,81,73,0.3); border-radius: var(--radius); font-size: 13px; color: var(--red); line-height: 1.6; }
  .api-key-banner {
    display: flex; align-items: center; gap: 12px; padding: 12px 16px;
    background: var(--amber-bg); border: 1px solid rgba(210,153,34,0.3);
    border-radius: var(--radius); margin-bottom: 16px; font-size: 13px;
  }
  .api-key-banner input {
    flex: 1; background: var(--bg-hover); border: 1px solid var(--border);
    color: var(--text-primary); padding: 6px 10px; border-radius: var(--radius);
    font-size: 13px; outline: none; font-family: monospace;
  }
  .api-key-banner input:focus { border-color: var(--amber); }
  .api-key-banner label { font-size: 12px; color: var(--amber); white-space: nowrap; }
  .api-key-banner .save-btn {
    background: var(--amber); color: #000; border: none; padding: 6px 14px;
    border-radius: var(--radius); font-size: 12px; font-weight: 600; cursor: pointer;
    white-space: nowrap;
  }
  @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  .spinning { display: inline-block; animation: spin 1s linear infinite; }
  @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
  .pulsing { animation: pulse 1.5s ease-in-out infinite; }
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--bg-hover); border-radius: 3px; }
`

// ── Helpers ──────────────────────────────────────────────────────────────────

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function fmtSize(bytes) {
  const kb = bytes / 1024
  return kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb.toFixed(0) + ' KB'
}

function scoreColor(pct) {
  if (pct >= 80) return 'var(--green)'
  if (pct >= 50) return 'var(--amber)'
  return 'var(--red)'
}

function scoreLabel(pct) {
  if (pct >= 80) return 'Good'
  if (pct >= 60) return 'On Track'
  if (pct >= 40) return 'Average'
  return 'Needs Work'
}

function scoreBadge(pct) {
  if (pct >= 80) return 'badge-green'
  if (pct >= 60) return 'badge-blue'
  if (pct >= 40) return 'badge-amber'
  return 'badge-red'
}

// ── Topbar & Sidebar ─────────────────────────────────────────────────────────

function Topbar() {
  return (
    <div className="topbar">
      <div className="topbar-left">
        <div className="logo-icon">🎓</div>
        <div>
          <div className="logo">Byte</div>
          <div className="logo-school">Venidhi International School</div>
        </div>
      </div>
      <div className="topbar-right">
        <span className="topbar-badge">Staff</span>
        <div className="user-pill">
          <div className="user-avatar">PD</div>
          <span>Priya Devi</span>
        </div>
        <button className="btn-logout">Logout</button>
      </div>
    </div>
  )
}

function Sidebar({ activePage, setPage }) {
  const navMain = [
    { id: 'dashboard', icon: '🏠', label: 'Dashboard' },
    { id: 'grades', icon: '📚', label: 'Grades' },
    { id: 'assessments', icon: '📋', label: 'Assessments' },
    { id: 'reports', icon: '📊', label: 'Reports' },
  ]
  const navTools = [
    { id: 'ai-evaluation', icon: '🤖', label: 'AI Evaluation' },
    { id: 'holistic', icon: '🎨', label: 'Holistic' },
    { id: 'complaints', icon: '⚠️', label: 'Complaints' },
    { id: 'media', icon: '📁', label: 'Media' },
  ]
  return (
    <aside className="sidebar">
      <div className="nav-label">Main</div>
      {navMain.map(n => (
        <button key={n.id} className={`nav-item${activePage === n.id ? ' active' : ''}`} onClick={() => setPage(n.id)}>
          <span className="nav-icon">{n.icon}</span> {n.label}
        </button>
      ))}
      <div className="nav-label">Tools</div>
      {navTools.map(n => (
        <button key={n.id} className={`nav-item${activePage === n.id ? ' active' : ''}`} onClick={() => setPage(n.id)}>
          <span className="nav-icon">{n.icon}</span> {n.label}
        </button>
      ))}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="user-avatar">PD</div>
          <div className="sidebar-user-info">
            <div className="name">Priya Devi</div>
            <div className="role">Staff</div>
          </div>
        </div>
      </div>
    </aside>
  )
}

// ── Paper Evaluation Page ────────────────────────────────────────────────────

function PaperEvaluationPage() {
  const [activeTab, setActiveTab] = useState('paper-eval')
  const [evalState, setEvalState] = useState('idle') // idle | running | done | error
  const [files, setFiles] = useState({ qp: null, as: null, ek: null })
  const [subject, setSubject] = useState('Mathematics')
  const [examType, setExamType] = useState('Quarterly')
  const [totalMarks, setTotalMarks] = useState(50)
  const [examDate, setExamDate] = useState('2026-05-20')
  const [results, setResults] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('byte_anthropic_key') || '')
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [showKeyEntry, setShowKeyEntry] = useState(!localStorage.getItem('byte_anthropic_key'))

  const tabs = ['Academic Data', 'Holistic', 'Complaints', 'Paper Evaluation', 'Timeline', 'Media', 'Notes']
  const tabIds = ['academic', 'holistic', 'complaints', 'paper-eval', 'timeline', 'media', 'notes']

  function saveApiKey() {
    const key = apiKeyInput.trim()
    if (!key.startsWith('sk-ant-')) {
      setErrorMsg('Invalid API key — must start with sk-ant-')
      return
    }
    localStorage.setItem('byte_anthropic_key', key)
    setApiKey(key)
    setShowKeyEntry(false)
    setErrorMsg('')
  }

  function handleFileChange(e, key) {
    const f = e.target.files[0]
    if (f) setFiles(prev => ({ ...prev, [key]: f }))
  }

  async function runEval() {
    if (!apiKey) { setShowKeyEntry(true); return }

    const missingFiles = []
    if (!files.qp) missingFiles.push('Question Paper')
    if (!files.as) missingFiles.push("Student's Answer Sheet")
    if (!files.ek) missingFiles.push('Model Answer / Rubric')
    if (missingFiles.length) {
      setErrorMsg(`Please upload: ${missingFiles.join(', ')}`)
      return
    }

    setEvalState('running')
    setErrorMsg('')
    setResults(null)

    try {
      // Convert PDFs/images to base64
      const [qpB64, asB64, ekB64] = await Promise.all([
        toBase64(files.qp),
        toBase64(files.as),
        toBase64(files.ek),
      ])

      function mediaType(file) {
        const t = file.type
        if (t === 'application/pdf') return 'application/pdf'
        if (t === 'image/jpeg' || t === 'image/jpg') return 'image/jpeg'
        if (t === 'image/png') return 'image/png'
        if (t === 'image/webp') return 'image/webp'
        return 'application/pdf'
      }

      function docBlock(b64, file, label) {
        const mt = mediaType(file)
        if (mt === 'application/pdf') {
          return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: b64 }, title: label }
        }
        return { type: 'image', source: { type: 'base64', media_type: mt, data: b64 } }
      }

      const systemPrompt = `You are an expert school teacher evaluating a student's answer sheet.
You will receive three documents: the question paper, the student's answer sheet, and the model answer / rubric.
Evaluate each question carefully and return ONLY a valid JSON object — no markdown, no preamble, no explanation outside the JSON.

JSON schema:
{
  "totalObtained": number,
  "totalMax": number,
  "questions": [
    {
      "label": "Q1",
      "topic": "short topic name",
      "score": number,
      "max": number,
      "feedback": "one sentence feedback"
    }
  ],
  "insights": [
    { "type": "strength|warning|error|info", "text": "one insight" }
  ],
  "suggestion": "2-3 sentence actionable suggestion for the teacher"
}`

      const userContent = [
        { type: 'text', text: `Subject: ${subject}\nExam Type: ${examType}\nTotal Marks: ${totalMarks}\nDate: ${examDate}\n\nDocument 1 — Question Paper:` },
        docBlock(qpB64, files.qp, 'Question Paper'),
        { type: 'text', text: 'Document 2 — Student Answer Sheet:' },
        docBlock(asB64, files.as, "Student's Answer Sheet"),
        { type: 'text', text: 'Document 3 — Model Answer / Rubric:' },
        docBlock(ekB64, files.ek, 'Model Answer / Rubric'),
        { type: 'text', text: `Now evaluate the student's answers against the model answers and rubric. Return only the JSON object.` },
      ]

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-opus-4-5',
          max_tokens: 2000,
          system: systemPrompt,
          messages: [{ role: 'user', content: userContent }],
        }),
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err?.error?.message || `API error ${response.status}`)
      }

      const data = await response.json()
      const text = data.content.map(b => b.text || '').join('')
      const clean = text.replace(/```json|```/g, '').trim()
      const parsed = JSON.parse(clean)
      setResults(parsed)
      setEvalState('done')
    } catch (err) {
      setEvalState('error')
      setErrorMsg(err.message || 'Something went wrong. Please try again.')
    }
  }

  const uploadCards = [
    { key: 'qp', label: 'Question Paper', step: 'Step 1', badge: 'badge-teal', icon: '📃', color: 'var(--teal)', bg: 'var(--teal-bg)', tip: 'AI uses this to understand question structure, marks distribution, and expected answer depth.' },
    { key: 'as', label: "Student's Answer Sheet", step: 'Step 2', badge: 'badge-amber', icon: '📝', color: 'var(--amber)', bg: 'var(--amber-bg)', tip: 'Supports handwritten scanned sheets (JPG/PNG) and typed PDFs.' },
    { key: 'ek', label: 'Model Answer / Rubric', step: 'Step 3', badge: 'badge-blue', icon: '🔑', color: 'var(--blue)', bg: 'var(--blue-bg)', tip: 'Include marking scheme or rubric for partial credit and subjective answers.' },
  ]

  const allUploaded = files.qp && files.as && files.ek

  // Derived stats from results
  const correct = results?.questions?.filter(q => q.score === q.max).length ?? 0
  const wrong = results?.questions?.filter(q => q.score === 0).length ?? 0
  const partial = (results?.questions?.length ?? 0) - correct - wrong
  const pct = results ? Math.round((results.totalObtained / results.totalMax) * 100) : 0

  const insightColorMap = { strength: 'var(--green)', warning: 'var(--amber)', error: 'var(--red)', info: 'var(--blue)' }

  const pastEvals = [
    { pct: '76%', sbg: 'var(--green-bg)', sc: 'var(--green)', subject: 'Q3 Mathematics', meta: 'Quarterly · 38/50 · Today', badge: 'badge-green', label: 'Good' },
    { pct: '68%', sbg: 'var(--amber-bg)', sc: 'var(--amber)', subject: 'Q2 Mathematics', meta: 'Quarterly · 34/50 · 3 months ago', badge: 'badge-amber', label: 'Average' },
    { pct: '82%', sbg: 'var(--green-bg)', sc: 'var(--green)', subject: 'Q3 Science', meta: 'Quarterly · 41/50 · Last week', badge: 'badge-green', label: 'Good' },
    { pct: '54%', sbg: 'var(--red-bg)', sc: 'var(--red)', subject: 'Unit Test 2 — English', meta: 'Unit Test · 27/50 · 6 weeks ago', badge: 'badge-red', label: 'Needs Work' },
  ]

  return (
    <main className="main">
      {/* API Key Banner */}
      {showKeyEntry && (
        <div className="api-key-banner">
          <span>🔑</span>
          <label>Anthropic API Key</label>
          <input
            type="password"
            placeholder="sk-ant-api03-..."
            value={apiKeyInput}
            onChange={e => setApiKeyInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && saveApiKey()}
          />
          <button className="save-btn" onClick={saveApiKey}>Save</button>
          {apiKey && <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 12 }} onClick={() => setShowKeyEntry(false)}>Cancel</button>}
        </div>
      )}
      {!showKeyEntry && apiKey && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
          <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 11 }} onClick={() => { setShowKeyEntry(true); setApiKeyInput('') }}>
            🔑 Change API Key
          </button>
        </div>
      )}

      {/* Breadcrumb */}
      <div className="breadcrumb">
        <button>Dashboard</button><span className="sep">›</span>
        <button>Grade 3</button><span className="sep">›</span>
        <button>Section A</button><span className="sep">›</span>
        <span className="current">Aarav Sharma</span>
      </div>

      {/* Page header */}
      <div className="page-header">
        <div>
          <div className="page-title">AI Paper Evaluation</div>
          <div className="page-subtitle">Upload question paper, answer sheet, and evaluation key to auto-evaluate and extract scores</div>
        </div>
        <div className="student-badge">
          <div className="student-avatar">AS</div>
          <div className="student-info">
            <div className="name">Aarav Sharma</div>
            <div className="meta">Grade 3 · Section A · Roll A01</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {tabs.map((t, i) => (
          <button key={t} className={`tab${activeTab === tabIds[i] ? ' active' : ''}`} onClick={() => setActiveTab(tabIds[i])}>{t}</button>
        ))}
      </div>

      {/* Step bar */}
      <div className="step-bar">
        <div className={`step ${files.qp ? 'done' : 'active'}`}>
          <div className="step-num">{files.qp ? '✓' : '1'}</div>
          <div className="step-label">Question Paper</div>
        </div>
        <div className={`step-line ${files.qp ? 'done' : ''}`}></div>
        <div className={`step ${files.as ? 'done' : files.qp ? 'active' : 'pending'}`}>
          <div className="step-num">{files.as ? '✓' : '2'}</div>
          <div className="step-label">Answer Sheet</div>
        </div>
        <div className={`step-line ${files.as ? 'done' : ''}`}></div>
        <div className={`step ${files.ek ? 'done' : files.as ? 'active' : 'pending'}`}>
          <div className="step-num">{files.ek ? '✓' : '3'}</div>
          <div className="step-label">Evaluation Key</div>
        </div>
        <div className="step-line"></div>
        <div className={`step ${evalState === 'running' ? 'active' : evalState === 'done' ? 'done' : allUploaded ? 'active' : 'pending'}`}>
          <div className="step-num">{evalState === 'done' ? '✓' : evalState === 'running' ? <span className="spinning" style={{ fontSize: 10 }}>⟳</span> : '4'}</div>
          <div className="step-label">AI Evaluation</div>
        </div>
        <div className="step-line"></div>
        <div className={`step ${evalState === 'done' ? 'active' : 'pending'}`}>
          <div className="step-num">5</div>
          <div className="step-label">Results</div>
        </div>
      </div>

      {/* Upload cards */}
      <div className="grid-3">
        {uploadCards.map(uc => (
          <div className="card" key={uc.key}>
            <div className="card-header">
              <div className="card-title">{uc.label}</div>
              <span className={`badge ${uc.badge}`}>{uc.step}</span>
            </div>
            <label className="upload-zone" style={{ display: 'block' }}>
              <div className="upload-icon-wrap" style={{ background: uc.bg }}>{uc.icon}</div>
              <div className="uz-label">{uc.label}</div>
              <div className="uz-sub">JPG · PNG · PDF · WEBP</div>
              <span className="btn-upload">Drag or tap to upload</span>
              <input type="file" style={{ display: 'none' }} accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={e => handleFileChange(e, uc.key)} />
            </label>
            {files[uc.key] ? (
              <div className="uploaded-file">
                <div className="file-icon" style={{ background: uc.bg, color: uc.color }}>{uc.icon}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="file-name">{files[uc.key].name}</div>
                  <div className="file-meta">{fmtSize(files[uc.key].size)}</div>
                </div>
                <span className="badge badge-green">Ready</span>
              </div>
            ) : (
              <div className="uploaded-file" style={{ opacity: 0.5 }}>
                <div className="file-icon" style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}>📄</div>
                <div style={{ flex: 1 }}>
                  <div className="file-name" style={{ color: 'var(--text-muted)' }}>No file uploaded</div>
                  <div className="file-meta">Waiting…</div>
                </div>
                <span className="badge" style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}>Pending</span>
              </div>
            )}
            <div className="uz-tip">{uc.tip}</div>
          </div>
        ))}
      </div>

      {/* Exam details + run */}
      <div className="card mb-16">
        <div className="card-header">
          <div className="card-title">Exam Details</div>
          <span className="badge badge-blue">Required before evaluation</span>
        </div>
        <div className="exam-meta-row">
          <div className="form-field">
            <label>Subject</label>
            <select value={subject} onChange={e => setSubject(e.target.value)}>
              <option>Mathematics</option><option>Science</option><option>English</option><option>Hindi</option><option>Social Studies</option>
            </select>
          </div>
          <div className="form-field">
            <label>Exam Type</label>
            <select value={examType} onChange={e => setExamType(e.target.value)}>
              <option>Quarterly</option><option>Unit Test</option><option>Half-Yearly</option><option>Annual</option>
            </select>
          </div>
          <div className="form-field">
            <label>Total Marks</label>
            <input type="number" value={totalMarks} onChange={e => setTotalMarks(Number(e.target.value))} min="1" max="200" />
          </div>
          <div className="form-field">
            <label>Date</label>
            <input type="date" value={examDate} onChange={e => setExamDate(e.target.value)} />
          </div>
          {allUploaded && (
            <div className="all-ready"><span>✓</span> All 3 files ready</div>
          )}
        </div>

        {errorMsg && <div className="error-box">⚠️ {errorMsg}</div>}

        <button
          className="eval-btn"
          onClick={runEval}
          disabled={evalState === 'running'}
          style={{ background: evalState === 'done' ? 'var(--green)' : evalState === 'error' ? 'var(--red)' : 'var(--blue)', color: 'white' }}
        >
          {evalState === 'idle' && <>✦ Run AI Evaluation <span className="eta">~30–60 sec</span></>}
          {evalState === 'running' && <><span className="spinning">⟳</span> <span className="pulsing">Analysing with Claude…</span> <span className="eta">Please wait</span></>}
          {evalState === 'done' && <>✓ Evaluation Complete — Results Updated <span className="eta">just now</span></>}
          {evalState === 'error' && <>⚠ Retry Evaluation</>}
        </button>
      </div>

      {/* Results — show only when done */}
      {evalState === 'done' && results && (
        <>
          <div className="card mb-16">
            <div className="card-header">
              <div className="card-title">Evaluation Results</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className={`badge ${scoreBadge(pct)}`}>{scoreLabel(pct)}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>just now · {examType} {subject}</span>
              </div>
            </div>
            <div className="results-grid">
              <div className="score-panel">
                <div className="score-circle" style={{ borderColor: scoreColor(pct) }}>
                  <div className="score-num" style={{ color: scoreColor(pct) }}>{results.totalObtained}</div>
                  <div className="score-total">out of {results.totalMax}</div>
                </div>
                <div className="score-pct" style={{ color: scoreColor(pct) }}>{pct}% · {scoreLabel(pct)}</div>
                <div className="grid-stats">
                  <div className="stat-mini"><div className="val" style={{ color: 'var(--green)' }}>{correct}</div><div className="lbl">Correct</div></div>
                  <div className="stat-mini"><div className="val" style={{ color: 'var(--amber)' }}>{partial}</div><div className="lbl">Partial</div></div>
                  <div className="stat-mini"><div className="val" style={{ color: 'var(--red)' }}>{wrong}</div><div className="lbl">Wrong</div></div>
                </div>
              </div>
              <div>
                {results.questions.map((q, i) => {
                  const qpct = q.max > 0 ? Math.round((q.score / q.max) * 100) : 0
                  const col = scoreColor(qpct)
                  return (
                    <div className="question-row" key={i}>
                      <div className="q-num">{q.label}</div>
                      <div className="q-content">
                        <div className="q-text">{q.topic}</div>
                        <div className="q-feedback">{q.feedback}</div>
                        <div className="progress-bar"><div className="progress-fill" style={{ width: `${qpct}%`, background: col }}></div></div>
                      </div>
                      <div className="q-marks">
                        <div className="q-score" style={{ color: col }}>{q.score}</div>
                        <div className="q-max">/ {q.max}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <div className="card-title">AI Insights</div>
                <span className="badge badge-purple">Auto-generated</span>
              </div>
              {results.insights.map((ins, i) => (
                <div className="insight-row" key={i}>
                  <div className="dot" style={{ background: insightColorMap[ins.type] || 'var(--blue)' }}></div>
                  <span>{ins.text}</span>
                </div>
              ))}
              {results.suggestion && (
                <div className="suggestion-box">
                  <strong style={{ color: 'var(--text-primary)' }}>Suggested action:</strong> {results.suggestion}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Past Evaluations</div>
                <span style={{ fontSize: 12, color: 'var(--blue)', cursor: 'pointer' }}>View all</span>
              </div>
              <div className="gap-col">
                {pastEvals.map((p, i) => (
                  <div className="past-item" key={i}>
                    <div className="past-score" style={{ background: p.sbg, color: p.sc }}>{p.pct}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{p.subject}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.meta}</div>
                    </div>
                    <span className={`badge ${p.badge}`}>{p.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Results placeholder when not yet evaluated */}
      {evalState !== 'done' && (
        <div className="card" style={{ opacity: evalState === 'running' ? 1 : 0.4 }}>
          <div className="card-header">
            <div className="card-title">Evaluation Results</div>
            <span className="badge" style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}>
              {evalState === 'running' ? 'Processing…' : 'Awaiting evaluation'}
            </span>
          </div>
          <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            {evalState === 'running'
              ? <><span className="spinning" style={{ fontSize: 24 }}>⟳</span><br /><br />Claude is reading your documents and evaluating answers…</>
              : <>Run AI Evaluation above to see results here</>
            }
          </div>
        </div>
      )}
    </main>
  )
}

// ── Placeholder pages ────────────────────────────────────────────────────────

function PlaceholderPage({ icon, title, desc }) {
  return (
    <main className="main">
      <div className="placeholder-page">
        <div className="ph-icon">{icon}</div>
        <h2>{title}</h2>
        <p>{desc}</p>
      </div>
    </main>
  )
}

// ── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [page, setPage] = useState('ai-evaluation')

  const pageMap = {
    'dashboard':     <PlaceholderPage icon="🏠" title="Dashboard" desc="Overview coming soon" />,
    'grades':        <PlaceholderPage icon="📚" title="Grades" desc="Student grades coming soon" />,
    'assessments':   <PlaceholderPage icon="📋" title="Assessments" desc="Assessment management coming soon" />,
    'reports':       <PlaceholderPage icon="📊" title="Reports" desc="Reports coming soon" />,
    'ai-evaluation': <PaperEvaluationPage />,
    'holistic':      <PlaceholderPage icon="🎨" title="Holistic" desc="Holistic assessment coming soon" />,
    'complaints':    <PlaceholderPage icon="⚠️" title="Complaints" desc="Complaints management coming soon" />,
    'media':         <PlaceholderPage icon="📁" title="Media" desc="Media library coming soon" />,
  }

  return (
    <>
      <style>{CSS}</style>
      <Topbar />
      <div className="layout">
        <Sidebar activePage={page} setPage={setPage} />
        {pageMap[page]}
      </div>
    </>
  )
}
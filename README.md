# Byte — Student Assessment Platform
**Beyond Education | v1.0**

---

## What This Is

Byte is a full-stack web application for tracking student co-curricular assessments across Indian schools. It replaces Excel sheets with a real-time dashboard for admin and a mobile-friendly data entry interface for staff.

---

## Project Structure

```
byte/
├── backend/
│   ├── server.js          ← Express server (entry point)
│   ├── db.js              ← SQLite database + schema
│   ├── seed.js            ← Demo data seeder
│   ├── middleware/
│   │   └── auth.js        ← JWT auth middleware
│   └── routes/
│       ├── auth.js        ← Login / me endpoints
│       ├── schools.js     ← Schools, grades, sections, students
│       └── assessments.js ← Assessments + staff views
├── frontend/
│   ├── index.html                  ← Login page
│   ├── js/
│   │   └── api.js                  ← Shared API client + helpers
│   └── pages/
│       ├── admin-dashboard.html    ← Admin: school overview
│       ├── admin-grade.html        ← Admin: grade → sections
│       ├── section-detail.html     ← Admin: section + student table
│       ├── student-detail.html     ← Admin: student history
│       ├── staff-dashboard.html    ← Staff: assigned sections
│       ├── staff-section.html      ← Staff: student list for entry
│       └── assessment-entry.html   ← Staff: assessment form
├── byte.db                ← SQLite database (auto-created on seed)
├── package.json
└── README.md
```

---

## Quick Start

### 1. Install dependencies
```bash
cd byte
npm install
```

### 2. Seed the database with demo data
```bash
npm run seed
```

### 3. Start the server
```bash
npm start
```

### 4. Open the app
```
http://localhost:3000
```

---

## Demo Login Credentials

| Role  | Email              | Password   | Access                        |
|-------|--------------------|------------|-------------------------------|
| Admin | admin@byte.in      | admin123   | Full dashboard, all grades    |
| Staff | priya@byte.in      | staff123   | Library · Grade 5A & 5B       |
| Staff | raj@byte.in        | staff123   | Games · Grade 5A, 5B, 5C      |
| Staff | anita@byte.in      | staff123   | Computers · Grade 6A & 6B     |

---

## API Endpoints

### Auth
| Method | Endpoint         | Description        |
|--------|------------------|--------------------|
| POST   | /api/auth/login  | Login, returns JWT |
| GET    | /api/auth/me     | Get current user   |

### Schools
| Method | Endpoint                                                          | Description              |
|--------|-------------------------------------------------------------------|--------------------------|
| GET    | /api/schools                                                      | All schools with stats   |
| GET    | /api/schools/:id/grades                                           | Grades + compliance      |
| GET    | /api/schools/:id/grades/:gId/sections                             | Sections + compliance    |
| GET    | /api/schools/:id/grades/:gId/sections/:sId/students               | Students + counts        |

### Assessments
| Method | Endpoint                                         | Description                     |
|--------|--------------------------------------------------|---------------------------------|
| GET    | /api/assessments/students/:studentId             | Student history + activity counts |
| POST   | /api/assessments                                 | Submit new assessment           |
| GET    | /api/assessments/staff/assignments               | Staff's assigned sections       |
| GET    | /api/assessments/staff/sections/:sId/students    | Students sorted by least assessed |

---

## Business Rules Enforced

- Score must be one of: 0, 25, 50, 75, 100
- Scores above 50 require a comment of at least 80 characters
- No duplicate assessments for the same student + activity + date by the same staff
- Comment similarity check blocks copy-pasted observations
- Assessment date cannot be in the future
- Staff can only access their assigned sections

---

## Tech Stack

| Layer    | Technology                         |
|----------|------------------------------------|
| Backend  | Node.js + Express                  |
| Database | SQLite via better-sqlite3          |
| Auth     | JWT (7-day sessions)               |
| Frontend | Vanilla HTML/CSS/JS + Tailwind CSS |
| Fonts    | Lexend (Google Fonts)              |
| Icons    | Material Symbols                   |

---

## For Developers — Next Steps

1. **Switch to PostgreSQL** for production (replace better-sqlite3 with pg)
2. **Add offline sync** via Service Workers + IndexedDB for PWA support
3. **Add report generation** module (PDF export per student)
4. **Add admin setup screens** (create schools, grades, sections via UI)
5. **Host on Railway or Render** for cloud deployment

---

*Built for Beyond Education · Byte v1.0*

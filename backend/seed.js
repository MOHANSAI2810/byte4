const db = require('./db');
const bcrypt = require('bcryptjs');

console.log('Seeding Byte database...');

// Clear existing data
db.exec(`
  DELETE FROM assessments;
  DELETE FROM compliance_targets;
  DELETE FROM staff_assignments;
  DELETE FROM students;
  DELETE FROM sections;
  DELETE FROM grades;
  DELETE FROM activities;
  DELETE FROM academic_years;
  DELETE FROM schools;
  DELETE FROM users;
`);

// Users
const adminPwd  = bcrypt.hashSync('admin123', 10);
const staffPwd  = bcrypt.hashSync('staff123', 10);

const adminId = db.prepare(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`)
  .run('Ravi Menon', 'admin@byte.in', adminPwd, 'admin').lastInsertRowid;

const staff1Id = db.prepare(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`)
  .run('Priya Devi', 'priya@byte.in', staffPwd, 'staff').lastInsertRowid;

const staff2Id = db.prepare(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`)
  .run('Raj Kumar', 'raj@byte.in', staffPwd, 'staff').lastInsertRowid;

const staff3Id = db.prepare(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`)
  .run('Anita Sharma', 'anita@byte.in', staffPwd, 'staff').lastInsertRowid;

// School
const schoolId = db.prepare(`INSERT INTO schools (name, city, board) VALUES (?, ?, ?)`)
  .run('Sreenidhi International School', 'Hyderabad', 'CBSE').lastInsertRowid;

// Academic year
const yearId = db.prepare(`INSERT INTO academic_years (school_id, label, start_date, end_date, total_weeks) VALUES (?, ?, ?, ?, ?)`)
  .run(schoolId, '2024-25', '2024-06-01', '2025-03-31', 40).lastInsertRowid;

// Activities
const activities = ['Library', 'Games', 'Computers', 'Drawing'];
const actIds = {};
for (const act of activities) {
  actIds[act] = db.prepare(`INSERT INTO activities (school_id, name) VALUES (?, ?)`).run(schoolId, act).lastInsertRowid;
}

// Compliance targets (20 per activity per student)
for (const act of activities) {
  db.prepare(`INSERT INTO compliance_targets (academic_year_id, activity_id, min_assessments) VALUES (?, ?, ?)`)
    .run(yearId, actIds[act], 20);
}

// Grades 5, 6, 7
const grades = [
  { num: 5, sections: ['A', 'B', 'C'] },
  { num: 6, sections: ['A', 'B'] },
  { num: 7, sections: ['A', 'B', 'C', 'D'] },
];

const sectionIds = {};
for (const g of grades) {
  const gradeId = db.prepare(`INSERT INTO grades (academic_year_id, grade_number, label) VALUES (?, ?, ?)`)
    .run(yearId, g.num, `Grade ${g.num}`).lastInsertRowid;
  for (const sec of g.sections) {
    const secId = db.prepare(`INSERT INTO sections (grade_id, label) VALUES (?, ?)`).run(gradeId, sec).lastInsertRowid;
    sectionIds[`${g.num}-${sec}`] = secId;
  }
}

// Students data
const studentsData = {
  '5-A': ['Aarav Sharma','Priya Reddy','Mohammed Irfan','Sneha Nair','Kiran Babu','Divya Thomas','Rahul Joshi','Ananya Pillai','Sai Krishna','Meera Patel'],
  '5-B': ['Ravi Kumar','Divya Menon','Arjun Patel','Lakshmi Iyer','Sunita Rao','Vikram Singh','Pooja Nambiar','Aditya Mehta','Fatima Sheikh','Harish Babu'],
  '5-C': ['Suresh Babu','Ananya Singh','Rohan Gupta','Kavya Nair','Pranav Reddy','Deepa Pillai','Amith Kumar','Nisha Sharma','Sanjay Menon','Lavanya Iyer'],
  '6-A': ['Meera Krishnan','Aditya Rao','Fatima Sheikh','Vijay Nair','Pooja Verma','Rahul Babu','Sneha Pillai','Kiran Mehta'],
  '6-B': ['Vijay Menon','Pooja Nambiar','Arjun Kumar','Deepa Rao','Sai Sharma','Ananya Thomas'],
  '7-A': ['Rahul Verma','Deepa Pillai','Sanjay Kumar','Nisha Patel','Aarav Reddy','Priya Nair','Mohammed Iyer','Kavya Babu'],
  '7-B': ['Amith Reddy','Kavya Nair','Harish Singh','Lavanya Menon','Vikram Rao','Sunita Kumar'],
  '7-C': ['Harish Babu','Sunita Rao','Pranav Singh','Rohan Pillai','Divya Sharma','Meera Kumar','Sai Reddy'],
  '7-D': ['Vikram Mehta','Lavanya Iyer','Aditya Nair','Fatima Kumar','Suresh Verma','Ananya Menon'],
};

const studentIds = {};
for (const [key, names] of Object.entries(studentsData)) {
  const secId = sectionIds[key];
  studentIds[key] = [];
  names.forEach((name, i) => {
    const rollPrefix = key.replace('-', '');
    const sid = db.prepare(`INSERT INTO students (section_id, name, roll_number) VALUES (?, ?, ?)`)
      .run(secId, name, `${rollPrefix}${String(i+1).padStart(2,'0')}`).lastInsertRowid;
    studentIds[key].push(sid);
  });
}

// Staff assignments
// Priya -> Library for Grade 5A, 5B
db.prepare(`INSERT INTO staff_assignments (user_id, activity_id, section_id, academic_year_id) VALUES (?, ?, ?, ?)`)
  .run(staff1Id, actIds['Library'], sectionIds['5-A'], yearId);
db.prepare(`INSERT INTO staff_assignments (user_id, activity_id, section_id, academic_year_id) VALUES (?, ?, ?, ?)`)
  .run(staff1Id, actIds['Library'], sectionIds['5-B'], yearId);

// Raj -> Games for Grade 5A, 5B, 5C
for (const sec of ['5-A','5-B','5-C']) {
  db.prepare(`INSERT INTO staff_assignments (user_id, activity_id, section_id, academic_year_id) VALUES (?, ?, ?, ?)`)
    .run(staff2Id, actIds['Games'], sectionIds[sec], yearId);
}

// Anita -> Computers for Grade 6A, 6B
for (const sec of ['6-A','6-B']) {
  db.prepare(`INSERT INTO staff_assignments (user_id, activity_id, section_id, academic_year_id) VALUES (?, ?, ?, ?)`)
    .run(staff3Id, actIds['Computers'], sectionIds[sec], yearId);
}

// Seed some sample assessments for Grade 5A Library (Priya)
const insertAssessment = db.prepare(`
  INSERT INTO assessments (student_id, activity_id, assessed_by, assessed_date, week_number, score, comment)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const sampleComments = {
  100: [
    "Exceptional session. Student independently guided two classmates to find books on the same topic, demonstrating real leadership and reading enthusiasm well beyond grade level.",
    "Outstanding focus. Finished an entire chapter and gave a confident oral summary to the group. Articulate, passionate, and very engaged throughout the hour.",
    "Remarkable session today. Student took detailed notes while reading and proactively discussed key points. Shows strong analytical thinking and reading comprehension."
  ],
  75: [
    "Read two chapters of a novel and summarised the story accurately when asked. Shows strong reading comprehension and retention skills.",
    "Very focused throughout the session. Asked for book recommendations proactively after finishing the chapter. Great initiative.",
    "Showed great interest in science books today. Spent 45 minutes reading about planets and asked thoughtful questions about space exploration."
  ],
  50: [
    "Present and reading but less focused than usual today.",
    "Engaged with comics section mostly. Moderate attention overall.",
    "Improved slightly, spent some time on science magazines.",
    "Was reading a storybook today. Average engagement overall."
  ],
  25: [
    "Distracted during most of the session.",
    "Very little engagement today. Spent more time looking around than reading.",
    "Needed repeated prompting to pick up a book. Low motivation observed."
  ],
  0: [
    "Not engaged today.",
    "Student was present but did not participate in reading activity."
  ]
};

function randComment(score) {
  const arr = sampleComments[score];
  return arr[Math.floor(Math.random() * arr.length)];
}

// Generate assessments for 5A students across weeks
const weekDates = [];
for (let w = 1; w <= 12; w++) {
  const d = new Date('2024-06-10');
  d.setDate(d.getDate() + (w - 1) * 7);
  weekDates.push({ week: w, date: d.toISOString().slice(0, 10) });
}

const scores5A = [
  [75, 50, 100, 50, 75, 25, 75, 100, 50, 75, 50, 100],  // Aarav
  [25, 50, 25, 50, 0, 25, 50, 25, 50, 25, 0, 50],         // Priya
  [50, 25, 50, 0, 50, 25, 50, 50, 25, 50, 25, 50],        // Mohammed
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],                  // Sneha (zero)
  [75, 75, 50, 100, 75, 50, 75, 100, 75, 75, 50, 100],   // Kiran
  [50, 75, 75, 50, 75, 100, 75, 50, 75, 75, 100, 75],    // Divya
  [25, 0, 25, 50, 25, 0, 50, 25, 50, 25, 50, 25],         // Rahul
  [100, 75, 100, 75, 100, 100, 75, 100, 75, 100, 75, 100],// Ananya (top)
  [50, 50, 75, 50, 50, 75, 50, 50, 75, 50, 50, 75],      // Sai
  [25, 50, 25, 50, 75, 50, 50, 25, 50, 75, 50, 50],      // Meera
];

studentIds['5-A'].slice(0, 10).forEach((sid, i) => {
  const studentScores = scores5A[i] || [];
  studentScores.forEach((score, wi) => {
    if (score === 0 && i === 3) return; // Sneha has no entries
    const { week, date } = weekDates[wi];
    insertAssessment.run(sid, actIds['Library'], staff1Id, date, week, score, randComment(score));
  });
});

// Fewer assessments for 5B (to show Amber compliance)
studentIds['5-B'].slice(0, 8).forEach((sid, i) => {
  const numEntries = 4 + Math.floor(Math.random() * 5);
  for (let j = 0; j < numEntries; j++) {
    const { week, date } = weekDates[j];
    const score = [0, 25, 50, 75][Math.floor(Math.random() * 4)];
    insertAssessment.run(sid, actIds['Library'], staff1Id, date, week, score, randComment(score));
  }
});

// 5C has very few entries (Red compliance)
studentIds['5-C'].slice(0, 5).forEach((sid) => {
  const { week, date } = weekDates[0];
  insertAssessment.run(sid, actIds['Library'], staff1Id, date, week, 50, randComment(50));
});

// Grade 6 sparse data
studentIds['6-A'].slice(0, 5).forEach((sid, i) => {
  const n = 3 + i;
  for (let j = 0; j < n; j++) {
    const { week, date } = weekDates[j];
    const score = [25, 50, 75][Math.floor(Math.random() * 3)];
    insertAssessment.run(sid, actIds['Computers'], staff3Id, date, week, score, randComment(score));
  }
});

console.log('✅ Seed complete!');
console.log('');
console.log('🔐 Login credentials:');
console.log('   Admin  → admin@byte.in  / admin123');
console.log('   Staff  → priya@byte.in  / staff123  (Library, Grade 5A & 5B)');
console.log('   Staff  → raj@byte.in    / staff123  (Games, Grade 5A-5C)');
console.log('   Staff  → anita@byte.in  / staff123  (Computers, Grade 6A & 6B)');
console.log('');
console.log('🚀 Run: npm start  →  http://localhost:3000');

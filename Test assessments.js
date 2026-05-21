/**
 * Byte App — Assessment API Test Script
 * Run from project root: node test-assessments.js
 *
 * What this tests:
 *  1. Health check
 *  2. Login (get token)
 *  3. GET staff assignments
 *  4. GET students in a section
 *  5. POST a new assessment
 *  6. GET assessments for that student
 *  7. Duplicate check (should fail)
 *  8. Future date check (should fail)
 *  9. Bad score check (should fail)
 * 10. Short comment on high score (should fail)
 */

const BASE = 'http://localhost:3000/api';

// ─── CONFIGURE THESE ──────────────────────────────────────────────────────────
// Use credentials from your seed.js. Defaults below are common seed values.
const STAFF_EMAIL = 'priya@byte.in';   // Library, Grade 5A & 5B
const STAFF_PASSWORD = 'staff123';

const ADMIN_EMAIL = 'admin@byte.in';
const ADMIN_PASSWORD = 'admin123';
// ─────────────────────────────────────────────────────────────────────────────

const today = new Date().toISOString().slice(0, 10);

let passed = 0;
let failed = 0;
let token = '';
let studentId, activityId, sectionId;

function log(label, ok, detail = '') {
    const icon = ok ? '✅' : '❌';
    if (ok) passed++; else failed++;
    console.log(`  ${icon}  ${label}${detail ? ' — ' + detail : ''}`);
}

async function req(method, path, body, authToken) {
    const res = await fetch(BASE + path, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
    let data;
    try { data = await res.json(); } catch { data = {}; }
    return { status: res.status, data };
}

async function run() {
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  Byte — Assessment API Tests');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // ── 1. Health ──────────────────────────────────────────────────────────────
    console.log('[ 1 ] Health check');
    try {
        const { status, data } = await req('GET', '/health');
        log('Server is up', status === 200, data.status);
    } catch (e) {
        log('Server is up', false, `Cannot connect — is the server running? (${e.message})`);
        console.log('\n  ⚠️  Start the server first: node backend/server.js\n');
        return;
    }

    // ── 2. Login as staff ──────────────────────────────────────────────────────
    console.log('\n[ 2 ] Staff login');
    {
        const { status, data } = await req('POST', '/auth/login', {
            email: STAFF_EMAIL,
            password: STAFF_PASSWORD,
        });
        if (status === 200 && data.token) {
            token = data.token;
            log('Login succeeded', true, `role=${data.user?.role}, name=${data.user?.name}`);
        } else {
            log('Login succeeded', false, data.error || `HTTP ${status}`);
            console.log('\n  ⚠️  Check STAFF_EMAIL / STAFF_PASSWORD at the top of this file.\n');
            // Try admin as fallback
        }
    }

    if (!token) {
        console.log('  → Trying admin credentials as fallback…');
        const { status, data } = await req('POST', '/auth/login', {
            email: ADMIN_EMAIL,
            password: ADMIN_PASSWORD,
        });
        if (status === 200 && data.token) {
            token = data.token;
            log('Admin login (fallback)', true, `role=${data.user?.role}`);
        } else {
            log('Admin login (fallback)', false, 'No valid login — cannot continue');
            printSummary();
            return;
        }
    }

    // ── 3. GET staff assignments ───────────────────────────────────────────────
    console.log('\n[ 3 ] Staff assignments');
    {
        const { status, data } = await req('GET', '/assessments/staff/assignments', null, token);
        if (status === 200 && Array.isArray(data) && data.length > 0) {
            const a = data[0];
            sectionId = a.section_id;
            activityId = a.activity_id;
            log(`Got ${data.length} assignment(s)`, true,
                `First: ${a.activity_name} → ${a.grade_label} ${a.section_label} @ ${a.school_name}`);
        } else if (status === 200 && Array.isArray(data) && data.length === 0) {
            log('Got assignments', false,
                'No assignments found for this staff user — check seed data (staff_assignments table)');
            sectionId = null;
            activityId = null;
        } else {
            log('Got assignments', false, data.error || `HTTP ${status}`);
        }
    }

    // ── 4. GET students in section ─────────────────────────────────────────────
    console.log('\n[ 4 ] Students in section');
    if (sectionId && activityId) {
        const { status, data } = await req(
            'GET',
            `/assessments/staff/sections/${sectionId}/students?activityId=${activityId}`,
            null, token
        );
        if (status === 200 && Array.isArray(data) && data.length > 0) {
            studentId = data[0].id;
            log(`Got ${data.length} student(s)`, true,
                `First: ${data[0].name} (roll ${data[0].roll_number}), assessments so far: ${data[0].assessmentCount}`);
        } else if (status === 200 && data.length === 0) {
            log('Got students', false, 'Section has no active students — check seed data');
        } else {
            log('Got students', false, data.error || `HTTP ${status}`);
        }
    } else {
        log('Got students', false, 'Skipped — no sectionId/activityId from step 3');
    }

    // ── 5. GET student assessments ─────────────────────────────────────────────
    console.log('\n[ 5 ] Student assessment history');
    if (studentId) {
        const { status, data } = await req('GET', `/assessments/students/${studentId}`, null, token);
        if (status === 200 && data.student) {
            log('Fetched student record', true,
                `${data.student.name}, ${data.assessments.length} past assessments, ${data.activities.length} activities`);
        } else {
            log('Fetched student record', false, data.error || `HTTP ${status}`);
        }
    } else {
        log('Fetched student record', false, 'Skipped — no studentId from step 4');
    }

    // ── 6. POST valid assessment (score 25, no comment needed) ────────────────
    console.log('\n[ 6 ] Submit valid assessment (score=25)');
    if (studentId && activityId) {
        const { status, data } = await req('POST', '/assessments', {
            student_id: studentId,
            activity_id: activityId,
            assessed_date: today,
            score: 25,
            comment: '',
        }, token);
        if (status === 201) {
            log('Assessment saved', true, `id=${data.id}`);
        } else {
            log('Assessment saved', false, data.error || `HTTP ${status}`);
        }
    } else {
        log('Assessment saved', false, 'Skipped — missing studentId or activityId');
    }

    // ── 7. Duplicate check ────────────────────────────────────────────────────
    console.log('\n[ 7 ] Duplicate check (same student+activity+date)');
    if (studentId && activityId) {
        const { status, data } = await req('POST', '/assessments', {
            student_id: studentId,
            activity_id: activityId,
            assessed_date: today,
            score: 25,
            comment: '',
        }, token);
        log('Duplicate correctly rejected', status === 400, data.error || `HTTP ${status}`);
    } else {
        log('Duplicate check', false, 'Skipped');
    }

    // ── 8. Future date check ──────────────────────────────────────────────────
    console.log('\n[ 8 ] Future date check');
    if (studentId && activityId) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 5);
        const { status, data } = await req('POST', '/assessments', {
            student_id: studentId,
            activity_id: activityId,
            assessed_date: futureDate.toISOString().slice(0, 10),
            score: 25,
            comment: '',
        }, token);
        log('Future date correctly rejected', status === 400, data.error || `HTTP ${status}`);
    } else {
        log('Future date check', false, 'Skipped');
    }

    // ── 9. Bad score check ────────────────────────────────────────────────────
    console.log('\n[ 9 ] Invalid score check');
    if (studentId && activityId) {
        const { status, data } = await req('POST', '/assessments', {
            student_id: studentId,
            activity_id: activityId,
            assessed_date: today,
            score: 33,   // not in [0,25,50,75,100]
            comment: '',
        }, token);
        log('Invalid score correctly rejected', status === 400, data.error || `HTTP ${status}`);
    } else {
        log('Invalid score check', false, 'Skipped');
    }

    // ── 10. High score + short comment ───────────────────────────────────────
    console.log('\n[ 10 ] High score with short comment check');
    if (studentId && activityId) {
        // Use yesterday so duplicate check doesn't collide
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const { status, data } = await req('POST', '/assessments', {
            student_id: studentId,
            activity_id: activityId,
            assessed_date: yesterday.toISOString().slice(0, 10),
            score: 75,
            comment: 'Too short.',  // under 80 chars
        }, token);
        log('Short comment on high score rejected', status === 400, data.error || `HTTP ${status}`);
    } else {
        log('High score + short comment check', false, 'Skipped');
    }

    printSummary();
}

function printSummary() {
    const total = passed + failed;
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`  Results: ${passed}/${total} passed`);
    if (failed === 0) {
        console.log('  🎉 All tests passed! Assessment API is working.');
    } else {
        console.log(`  ⚠️  ${failed} test(s) failed — see details above.`);
    }
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

run().catch(err => {
    console.error('\n  Fatal error:', err.message);
    console.log('  Make sure the server is running: node backend/server.js\n');
});
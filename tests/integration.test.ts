/**
 * End-to-end integration tests. Requires the Express server (npm run dev) to be running.
 * ML-dependent checks are skipped (not faked) when the FastAPI service is offline.
 * Every account the test creates is deleted afterwards, so the DB is left clean.
 */
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();
const BASE = `http://127.0.0.1:${process.env.PORT || 3000}`;
const need = (n: string): string => {
  const v = process.env[n];
  if (!v) throw new Error(`Set ${n} in your .env file`);
  return v;
};
const ADMIN_EMAIL = need('INITIAL_ADMIN_EMAIL').toLowerCase();
const ADMIN_PASSWORD = need('INITIAL_ADMIN_PASSWORD');
const ADMIN_CODE = need('ADMIN_SIGNUP_CODE');

const created: string[] = [];
let passed = 0, failed = 0, skipped = 0;

function assert(c: unknown, m: string) { if (!c) throw new Error(m); }
async function test(name: string, fn: () => Promise<string | void>) {
  try { const d = await fn(); passed++; console.log(`[PASS] ${name}${d ? ' - ' + d : ''}`); }
  catch (e: any) {
    if (e?.skip) { skipped++; console.log(`[SKIP] ${name} - ${e.message}`); return; }
    failed++; console.error(`[FAIL] ${name}: ${e.message || e}`);
  }
}
const skip = (m: string) => Object.assign(new Error(m), { skip: true });

async function api(path: string, opts: { method?: string; body?: unknown; token?: string } = {}) {
  const r = await fetch(BASE + path, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  let json: any = null; try { json = await r.json(); } catch {}
  return { status: r.status, json };
}

const stamp = Date.now();
// Signup collects only identity + consent. Demographics come from the first assessment.
const studentA = {
  name: 'Priya Nair', email: `priya.${stamp}@test.local`, password: 'Tp#12345', consentResearch: true,
};
const assessment = {
  age: 23, gender: 'Female', country: 'India', academic_level: 'Graduate',
  most_used_platform: 'Instagram', purpose_of_use: 'Entertainment',
  avg_daily_usage_hours: 6.5, daily_unlocks: 180, study_hours: 3, physical_activity_hours: 0.5,
  sleep_hours_per_night: 5.5, stress_level: 'High',
};

async function main() {
  const health = await fetch(`${BASE}/api/health`).catch(() => null);
  if (!health?.ok) { console.error(`Server not reachable at ${BASE}. Start it with: npm run dev`); process.exit(2); }

  let adminToken = '', tokenA = '', idA = '';

  await test('Admin can log in with seeded credentials', async () => {
    const r = await api('/api/auth/login', { method: 'POST', body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
    assert(r.status === 200 && r.json.user.role === 'admin', `login failed (${r.status})`);
    adminToken = r.json.token;
  });

  await test('Login NEVER auto-creates an account (regression: phantom student1@univ.edu)', async () => {
    const before = await prisma.user.count();
    const r = await api('/api/auth/login', { method: 'POST', body: { email: 'student1', password: 'whatever1' } });
    assert(r.status === 400 || r.status === 401, `expected 400/401, got ${r.status}`);
    assert((await prisma.user.count()) === before, 'a user row was created by a login attempt');
    assert(!(await prisma.user.findFirst({ where: { email: { contains: '@univ.edu' } } })), 'found a fabricated @univ.edu user');
  });

  await test('Signup stores identity + consent and NO fabricated demographics/assessments', async () => {
    const r = await api('/api/auth/student-signup', { method: 'POST', body: studentA });
    assert(r.status === 201, `signup failed (${r.status}): ${JSON.stringify(r.json)}`);
    tokenA = r.json.token; idA = r.json.user.id; created.push(idA);
    const u = await prisma.user.findUnique({ where: { id: idA }, include: { studentProfile: true } });
    assert(u?.name === 'Priya Nair' && u.email === studentA.email, 'name/email not stored as entered');
    const p = u!.studentProfile;
    assert(p?.consentResearch === true, 'consent choice not stored');
    assert(p?.age === 0 && p.gender === '' && p.country === '' && p.academicLevel === '',
      `placeholder demographics were invented: ${JSON.stringify(p)}`);
    assert((await prisma.assessment.count({ where: { userId: idA } })) === 0, 'a fake baseline assessment was created');
  });

  await test('Signup rejects invalid email / invalid password (400)', async () => {
    const bad1 = await api('/api/auth/student-signup', { method: 'POST', body: { ...studentA, email: 'not-an-email' } });
    const bad2 = await api('/api/auth/student-signup', { method: 'POST', body: { ...studentA, email: `y.${stamp}@test.local`, password: 'Mi!d5ig' } });
    const bad3 = await api('/api/auth/student-signup', { method: 'POST', body: { ...studentA, email: `z.${stamp}@test.local`, password: 'Tp#123456' } });
    assert(bad1.status === 400 && bad2.status === 400 && bad3.status === 400,
      `expected 400/400/400, got ${bad1.status}/${bad2.status}/${bad3.status}`);
  });

  await test('Duplicate email is rejected with 409', async () => {
    const r = await api('/api/auth/student-signup', { method: 'POST', body: studentA });
    assert(r.status === 409, `expected 409, got ${r.status}`);
  });

  await test('Admin roster lists the new student with blanks, not invented values', async () => {
    const r = await api(`/api/admin/students?q=${encodeURIComponent(studentA.email)}`, { token: adminToken });
    const row = r.json.students.find((s: any) => s.id === idA);
    assert(row, 'registered student missing from admin roster');
    assert(row.name === 'Priya Nair' && row.email === studentA.email, 'identity mismatch');
    assert(!row.age && !row.country && !row.gender && !row.academicLevel, `roster shows invented demographics: ${JSON.stringify(row)}`);
    assert(row.assessmentCount === 0 && row.latestScore === null, 'roster shows fabricated assessment data');
  });

  await test('Student submission is scored, stored, and visible to admin', async () => {
    const r = await api('/api/student/assessments', { method: 'POST', token: tokenA, body: assessment });
    if (r.status === 503 || r.status === 504) throw skip('ML service offline (start ml_service to run this check)');
    assert(r.status === 201, `submit failed (${r.status}): ${JSON.stringify(r.json)}`);
    const score = r.json.assessment.prediction.predicted_score;
    const list = await api('/api/admin/students?q=priya', { token: adminToken });
    const row = list.json.students.find((s: any) => s.id === idA);
    assert(row.assessmentCount === 1, `admin sees ${row.assessmentCount} assessments`);
    assert(Math.abs(row.latestScore - score) < 0.01, 'admin score differs from student score');
    assert(row.age === 23 && row.country === 'India' && row.academicLevel === 'Graduate' && row.gender === 'Female',
      `roster not updated with entered demographics: ${JSON.stringify(row)}`);
    const det = await api(`/api/admin/students/${idA}`, { token: adminToken });
    assert(det.json.assessments[0].sleepHours === 5.5 && det.json.assessments[0].platform === 'Instagram', 'detail inputs mismatch');
    const ov = await api('/api/admin/overview', { token: adminToken });
    assert(ov.json.totalAssessments >= 1, 'overview total not updated');
  });

  await test('x-user-id header cannot impersonate a user', async () => {
    const r = await fetch(`${BASE}/api/student/assessments`, { headers: { 'x-user-id': idA } });
    assert(r.status === 401, `expected 401, got ${r.status}`);
  });

  await test('Student token is forbidden on admin routes (403)', async () => {
    assert((await api('/api/admin/overview', { token: tokenA })).status === 403, 'expected 403');
  });

  await test('Admin signup without the secret code is rejected (403)', async () => {
    const r = await api('/api/auth/admin-signup', { method: 'POST', body: { name: 'Eve', email: `eve.${stamp}@test.local`, password: 'Tp#12345', adminSignupCode: 'WRONG' } });
    assert(r.status === 403, `expected 403, got ${r.status}`);
  });

  await test('Admin signup with the correct code works', async () => {
    const email = `admin.${stamp}@test.local`;
    const r = await api('/api/auth/admin-signup', { method: 'POST', body: { name: 'Test Admin', email, password: 'Tp#12345', adminSignupCode: ADMIN_CODE } });
    assert(r.status === 201 && r.json.user.role === 'admin', `got ${r.status}`);
    created.push(r.json.user.id);
  });

  await test('Zod rejects out-of-range input (sleep=29h)', async () => {
    assert((await api('/api/predict', { method: 'POST', body: { ...assessment, sleep_hours_per_night: 29 } })).status === 400, 'expected 400');
  });

  await test('Account deletion purges student data and removes them from admin roster', async () => {
    const r = await fetch(`${BASE}/api/auth/me`, { method: 'DELETE', headers: { Authorization: `Bearer ${tokenA}` } });
    assert(r.ok, `delete failed (${r.status})`);
    assert(!(await prisma.user.findUnique({ where: { id: idA } })), 'user still exists');
    assert(!(await prisma.studentProfile.findUnique({ where: { userId: idA } })), 'profile not cascaded');
    const list = await api('/api/admin/students?q=priya', { token: adminToken });
    assert(!list.json.students.some((s: any) => s.id === idA), 'still in admin roster');
  });

  for (const id of created) await prisma.user.delete({ where: { id } }).catch(() => {});
  console.log(`\nSummary: ${passed} passed, ${failed} failed, ${skipped} skipped`);
  await prisma.$disconnect();
  process.exit(failed ? 1 : 0);
}

main().catch(async (e) => { console.error('Fatal:', e); await prisma.$disconnect(); process.exit(1); });
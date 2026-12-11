# MindSignal: Student Mental Health & Lifestyle Intelligence Platform

Full-stack student wellness platform (React + Express + SQLite/Prisma) whose **wellness score is predicted by a real scikit-learn Random Forest** served through a Python FastAPI microservice.

```
React (Vite, :3000)  ──►  Express (server.ts, :3000)  ──HTTP──►  FastAPI (ml_service, :8000)
 UI, What-If, Auth         Prisma ORM, SQLite DB,                 RandomForestRegressor + SHAP
                           JWT httpOnly, Zod, RBAC
```

- **Real Database & ORM**: SQLite with Prisma (`prisma/schema.prisma`). Zero fake students or fake assessments are seeded; the only seeded record is the initial administrator.
- **Server-Side Authentication**: Bcrypt password hashing, JWT in an `httpOnly` cookie. Separate Student Sign-Up (name, email, password, optional research consent), Admin Sign-Up (`ADMIN_SIGNUP_CODE`, enforced server-side), and shared email/password Login. Login never auto-creates accounts.
- **Profile data comes from the student, never from defaults**: age, gender, country and academic level are blank until the student submits their first assessment, which fills them in. The admin roster shows `—` until then.
- **Role-Based Access Control (RBAC)**: Enforced in Express middleware (`requireAuth`, `requireStudent`, `requireAdmin`). Student routes isolate each student's data. Admin routes return `403 Forbidden` for students.
- **Strict Role Separation**:
  - **Student View**: Assessment check-in, Personal Insights, What-If simulator (live FastAPI model), Trends, Habits, Moods, Goals, Resource Hub, "Export My Data" (JSON), "Delete My Account & Data" (GDPR purge).
  - **Admin View**: Institutional Overview (aggregates only), Student Roster (status toggle, no access to private journals or notes), Student Detail view (consent-gated assessment history), Cohort Analytics ($k$-anonymity, threshold `MIN_COHORT_SIZE`), At-Risk Monitor (consented "Needs Care" students with a non-diagnostic notice), Model Telemetry & Dataset stats, Aggregate CSV export, and Audit Trail. Admins never see student modules.
- **Machine Learning**: RandomForest / FastAPI / SHAP pipeline. No scoring formulas or invented metrics anywhere. If FastAPI is down, Express returns `503 Service Unavailable` and never fakes a score.
- **Safety & Ethics**: "Not a medical diagnosis" disclaimers and crisis resources (988 Lifeline, 741741 Crisis Text Line) on assessment and results screens.

---

## Quick Start on Windows (PowerShell)

Prerequisites: **Node.js 18+** and **Python 3.10+** (tick "Add python.exe to PATH" when installing).

```powershell
cd path\to\MindSignal
copy .env.example .env                                    # then edit .env and set your own secrets
powershell -ExecutionPolicy Bypass -File .\setup.ps1     # venv, pip, trains model, npm install, prisma migrate, admin seed
powershell -ExecutionPolicy Bypass -File .\run.ps1       # starts FastAPI ML service + Express/React app
```

Open <http://localhost:3000>. Press `Ctrl+C` in the terminal to stop (the ML service is stopped automatically).

### Administrator account and secrets
All secrets live in `.env`, which is never committed. See `.env.example` for the variable names:
- `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD`: the administrator account created by the seed script.
- `ADMIN_SIGNUP_CODE`: required to register additional administrator accounts.
- `JWT_SECRET`: signs login sessions. Use a long random value.

---

## Architecture & Data Model

### SQLite Schema (`prisma/schema.prisma`)

| Table | Purpose |
|---|---|
| `User` | Account identity: `id`, `name`, `email` (unique), `passwordHash` (bcrypt), `role` (`STUDENT` \| `ADMIN`), `status` (`ACTIVE` \| `INACTIVE`), timestamps |
| `StudentProfile` | Demographics: `age`, `gender`, `country`, `academicLevel`, `consentResearch`, `wellnessGoal`, `notificationsEnabled` (blank until the first assessment) |
| `Assessment` | 12 model inputs + `predictedScore`, `category`, `uncertainty` (JSON), `shap` (JSON), `recommendations` (JSON), `modelVersion`, `notes`, `createdAt` |
| `MoodEntry` | Daily student mood reflections (`mood`, `energyScore`, `focusScore`, `tags`, `reflection`) |
| `Habit` | Wellness habit tracking (`title`, `category`, `targetFrequency`, `streakDays`, `completedToday`) |
| `Goal` | Target lifestyle and score milestones |
| `AuditLog` | Security and compliance audit trail: `actorId`, `actorName`, `actorRole`, `action`, `target`, `details`, `timestamp`, `ipAddress` |
| `AdminSignupCodeUsage` | Records failed redemptions of `ADMIN_SIGNUP_CODE` with timestamp and IP address |

### Data integrity: how student and admin views stay in sync
Student and admin screens read the **same SQLite tables** through Express. A student's signup and every submitted assessment (which also fills in their profile) are written server-side; the admin roster, overview, cohorts and detail view query those same rows (auto-refresh every 20 s). The browser's localStorage is only a per-user cache and is wiped on every login/logout.

### Empty States for New Students
When a student registers, all data arrays are empty. They see supportive empty states encouraging them to take their first assessment or log their first mood reflection.

---

## API Endpoints

### Authentication & Account (`/api/auth/*`)
- `POST /api/auth/student-signup`: Registers a student, hashes the password with bcrypt, creates `User` + `StudentProfile` (consent stored, demographics blank), logs an audit entry, sets an `httpOnly` JWT session cookie.
- `POST /api/auth/admin-signup`: Requires `adminSignupCode` matching `ADMIN_SIGNUP_CODE` in `.env`.
- `POST /api/auth/login`: Verifies the bcrypt hash, checks active status, sets the JWT session cookie.
- `POST /api/auth/logout`: Clears the session cookie.
- `GET /api/auth/me`: Returns the current authenticated user and profile.
- `DELETE /api/auth/me`: Cascading permanent deletion of a student account, profile, assessments, moods, habits and goals.

### Student Operations (`/api/student/*`, `requireStudent`)
- `POST /api/student/assessments`: Validated by Zod, forwarded to FastAPI `/predict?explain=true`, saved to SQLite, and the student's profile is updated with the demographics they entered.
- `GET /api/student/assessments`: Returns the caller's assessment history.
- `GET /api/student/export`: Download of the full student history as JSON.
- `GET /api/student/moods` & `POST /api/student/moods`: Private mood journal entries.
- `GET /api/student/habits` & `POST /api/student/habits`: Personal habit tracker.
- `GET /api/student/goals` & `POST /api/student/goals`: Personal wellness goals.

### Admin Operations (`/api/admin/*`, `requireAdmin`, 403 for students)
- `GET /api/admin/overview`: Aggregate metrics only (total students, assessments this week, mean score, distribution).
- `GET /api/admin/students`: Student roster with search. No access to private notes or mood journals.
- `GET /api/admin/students/:id`: One student's profile and assessment history (assessment inputs hidden unless the student consented to research).
- `PATCH /api/admin/students/:id/status`: Deactivates/activates student accounts.
- `GET /api/admin/cohort-analytics`: Breakdowns by academic level, country and platform. Enforces $k$-anonymity: cohorts below `MIN_COHORT_SIZE` students are suppressed.
- `GET /api/admin/at-risk`: Students whose latest score is "Needs Care", filtered to students who consented to research. Includes a non-diagnosis notice.
- `GET /api/admin/reports/csv`: Downloads an anonymized aggregate CSV.
- `GET /api/admin/audit-logs`: Real audit trail from the database (student identities masked).
- `POST /api/tests/run`: Admin-only in-app test runner.

### Live Machine Learning (`/api/predict`, `/api/model/info`, `/api/dataset/summary`)
- Real-time proxy to the Python FastAPI service (RandomForestRegressor) on port 8000.
- Returns `503 Service Unavailable` if the microservice is offline or the model is not loaded.

---

## Automated Tests & Verification

### Server integration tests
Start the app (`run.ps1` or `npm run dev`), then in another terminal:
```powershell
npm run test:integration
```
Covers the student → admin data flow end to end: login never auto-creates users; signup stores only identity and consent (no invented demographics); the admin roster shows blanks until the first assessment, then the real entered values; a submitted assessment appears in the admin view with the identical score; `x-user-id` impersonation is rejected; RBAC (403); admin signup code enforcement; Zod validation; account deletion cascade. ML-dependent checks are skipped (never faked) if FastAPI is offline. All test accounts are deleted afterwards.

### Resetting the database
```powershell
npm run db:reset      # wipes SQLite, re-applies migrations, re-seeds ONLY the admin from .env
```

### ML microservice tests
```powershell
cd ml_service
.\.venv\Scripts\python.exe -m pytest tests -q
```
Unit tests covering RandomForest predictions, SHAP explainability additivity, recommendation validity and metric reproducibility.
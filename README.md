# Vektor Web Engineering Learning, Practice & Grand Contest Platform

A complete, production-ready educational learning, multi-format assessment, isolated multi-file HTML/CSS/JS coding environment, instructor evaluation suite, and competitive programming platform built with **Next.js 14 (App Router + TypeScript + Tailwind CSS + Framer Motion + CodeMirror)** and **Python FastAPI (SQLAlchemy 2.0 + Alembic + Argon2id + ReportLab PDF + Brevo + Cloudflare R2/Turnstile)**.

---

## Repository Structure

```text
/home/user/
├── backend/                     # Python FastAPI REST API + Services + Alembic
│   ├── alembic/                 # Database migration environment & initial schema revision
│   ├── app/
│   │   ├── api/                 # Routers: public, auth, student, instructor, admin, files
│   │   ├── core/                # Settings, SQLAlchemy 2.0 engine, Argon2id & JWT security
│   │   ├── models/              # Normalized relational database models (25+ tables)
│   │   ├── services/            # Grading, CSV Import, PDF Certificates, Brevo Email, R2 Storage, Audit
│   │   ├── utils/               # YouTube URL parser, CSV formula-injection sanitizer, helpers
│   │   └── main.py              # FastAPI app entry point & security middleware
│   ├── tests/                   # Pytest end-to-end integration & security test suite
│   ├── .env.example             # Production & local environment template
│   └── requirements.txt
├── frontend/                    # Next.js 14 App Router (TypeScript + Tailwind CSS)
│   ├── src/
│   │   ├── app/                 # Public, Auth, Student, Instructor & Admin functional routes
│   │   ├── components/          # MultiFilePlayground, YouTubeLessonPlayer, QuestionSolverCard, Shells
│   │   ├── context/             # Persistent Dark/Light Theme, Session Auth, Global Easter Egg Listener
│   │   └── lib/                 # Cookie + CSRF-aware API client & formatters
│   ├── next.config.mjs          # Relative /api/* proxy to FastAPI backend
│   └── .env.example
└── docs/
    └── ARCHITECTURE.md          # System architecture & security guarantees
```

---

## Provisioned Event Accounts (Local / Live Preview)

Public student self-registration is strictly disabled (`POST /api/v1/auth/register` returns `403`). Use any of the seeded accounts below on `/login`:

| Role | Identifier (Email or Student ID) | Password | Scope |
|------|----------------------------------|----------|-------|
| **Administrator** | `admin@vektor.academy` | `Admin@Vektor2026!` | Full Command Center, CSV Import/Export, Contest Ops, Settings |
| **Instructor** | `instructor@vektor.academy` | `Inst@Vektor2026!` | HTML/CSS & Competitive Segments, Studio Editor, Grading |
| **Instructor** | `samira@vektor.academy` | `Inst@Vektor2026!` | JavaScript Runtime Segment & Manual Evaluation Queue |
| **Student** | `VK-2026-001` (`student@vektor.academy`) | `Student@Vektor2026!` | Enrolled in all 3 segments + Pending Essay + Grand Contest |
| **Student** | `VK-2026-002` (`zara@vektor.academy`) | `Student@Vektor2026!` | Completed Segment 1 + Earned Sample PDF Certificate `VKTR-2026-DEMO0001` |
| **Student** | `VK-2026-003` (`rafi@vektor.academy`) | `Student@Vektor2026!` | Enrolled strictly in Segment 1 (demonstrates backend segment isolation) |

---

## Database Migrations & Production Deployment

### 1. Neon PostgreSQL + Render (Backend)

1. Provision a PostgreSQL 16 database on **Neon** and copy the connection string (`postgresql://...`).
2. Set environment variables on **Render** from `backend/.env.example` (or deploy via `render.yaml`):
   - `ENVIRONMENT=production`
   - `DATABASE_URL=postgresql://...`
   - `SECRET_KEY=<64-char hex secret>`
   - `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`
   - `FRONTEND_URL=https://your-domain.vercel.app`
   - `AUTO_SEED_DEMO_DATA=false`
   - `INITIAL_ADMIN_EMAIL=you@yourdomain.com`
   - `INITIAL_ADMIN_PASSWORD=YourStrongPassword2026!`
   - `INITIAL_ADMIN_NAME="Your Full Name"`
   - Optional: `BREVO_ENABLED=true`, `R2_ENABLED=true`, `TURNSTILE_ENABLED=true`
3. You can also create or reset an admin manually via CLI:
   ```bash
   cd backend
   python3 scripts/create_admin.py --email "you@yourdomain.com" --password "YourStrongPassword2026!" --name "Your Name"
   ```
4. Run Alembic migrations during build/release:
   ```bash
   cd backend
   alembic upgrade head
   uvicorn app.main:app --host 0.0.0.0 --port $PORT
   ```

### 2. Vercel (Frontend)

1. Import `frontend/` into **Vercel**.
2. Set `BACKEND_INTERNAL_URL=https://your-fastapi-service.onrender.com` so Next.js rewrites `/api/*` seamlessly without exposing internal tokens or breaking HTTP-only cookies.
3. Deploy with `npm run build`.

---

## Key API Endpoints Overview

- **Public**: `GET /api/v1/public/landing`, `GET /api/v1/public/leaderboard`, `GET /api/v1/public/certificates/verify/{code}`
- **Auth**: `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`, `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`, `GET/DELETE /api/v1/auth/sessions`
- **Student**: `GET /api/v1/student/dashboard`, `GET /api/v1/student/segments/{id}`, `GET /api/v1/student/tutorials/{id}`, `POST /api/v1/student/videos/{id}/progress`, `POST /api/v1/student/questions/{id}/submit`, `POST /api/v1/student/contests/{id}/enter`, `GET /api/v1/student/contests/{id}/arena`, `POST /api/v1/student/contests/{id}/finalize`, `POST /api/v1/student/easter-eggs/claim`
- **Instructor**: `GET /api/v1/instructor/dashboard`, `POST /api/v1/instructor/youtube/parse`, `POST/PUT /api/v1/instructor/tutorials`, `POST /api/v1/instructor/questions`, `GET /api/v1/instructor/submissions`, `POST /api/v1/instructor/submissions/{id}/evaluate`, `POST /api/v1/instructor/certificates/award`
- **Admin**: `GET /api/v1/admin/overview`, `GET/POST/PATCH /api/v1/admin/students`, `POST /api/v1/admin/imports/preview`, `POST /api/v1/admin/imports/{id}/confirm`, `GET /api/v1/admin/preview/segments/{id}`, `GET /api/v1/admin/exports/{dataset}.csv`, `GET/PUT /api/v1/admin/settings`, `GET /api/v1/admin/audit-logs`

---

## Running Automated Tests

```bash
cd /home/user/backend
python3 -m pytest -v
```
# Vektor
# Vektor

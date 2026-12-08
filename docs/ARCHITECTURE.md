# Architecture & Engineering Specification

## 1. Platform Overview

**ARCADE // CODEFORGE EVENT PLATFORM** (configurable platform name via `platform_settings`, default: **Vektor Academy & Grand Contest**) is a full-stack educational learning, multi-format assessment, interactive HTML/CSS/JS coding playground, instructor evaluation suite, and competitive programming platform designed to run structured web engineering events from initial administrator CSV import through Grand Final Contest ranking and verifiable PDF certificate issuance.

## 2. System Topology

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        Browser Client (Next.js 14)                      │
│  • App Router (TypeScript + Tailwind CSS + Framer Motion + Lucide)      │
│  • Isolated Sandboxed Code Runner Iframe (CSP + postMessage Test Harness)│
│  • YouTube IFrame Player API Wrapper with Telemetry & Resume            │
│  • Proxies /api/v1/* -> FastAPI Backend (Zero CORS / Cookie-Safe)       │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTP-Only Session + CSRF Header
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     FastAPI Backend (Python 3.13)                       │
│  • Auth & RBAC Middleware (Student / Instructor / Admin + Permissions)  │
│  • Argon2id Password Hashing + Server-Revocable DB Sessions             │
│  • Student Provisioning + 13-Step Validated CSV Import Engine           │
│  • Segment & Tutorial Service + Video/Resource Progress Engine          │
│  • Unified Question Engine (MCQ, Blank, Text, Essay, Coding, Upload)    │
│  • Server-Authoritative Timer & Idempotent Submission Engine            │
│  • Auto/Manual/Hybrid Evaluation Engine with Immutable Audit Trail      │
│  • Grand Final Contest Engine + Weighted Leaderboard Calculator         │
│  • ReportLab PDF Certificate Generator + Public Verification Endpoint   │
│  • Side Quests, Achievements & Backend-Validated Easter Eggs            │
│  • Brevo Transactional Email Service + Cloudflare R2 Storage Adapter    │
└───────────────┬───────────────────┴───────────────────┬─────────────────┘
                ▼                                       ▼
┌───────────────────────────────┐       ┌─────────────────────────────────┐
│ PostgreSQL (Neon) / SQLAlchemy│       │ Cloudflare R2 / Local Signed FS │
│ • SQLAlchemy 2.0 + Alembic    │       │ • Resources, Submissions, PDFs  │
└───────────────────────────────┘       └─────────────────────────────────┘
```

## 3. Core Non-Negotiable Guarantees

1. **Zero Public Student Self-Registration**: Public visitors cannot register. Only Administrators can create student accounts (manually or via validated CSV import) and issue secure time-limited invitation/password-setup tokens.
2. **Backend-Enforced RBAC & Segment Isolation**: Every student query validates segment registration on the server. Instructors are scoped strictly to their assigned segments. Every privileged admin action writes an immutable `AuditLog` record.
3. **Browser-Isolated Multi-File Code Execution**: Student HTML/CSS/JS projects execute exclusively inside a restricted `<iframe sandbox="allow-scripts">` with a strict Content Security Policy (`connect-src 'none'`), preventing access to parent DOM, `localStorage`, cookies, or internal APIs. JavaScript unit tests run inside an isolated sandboxed frame and report deterministic assertions; server-side scoring cross-checks question configuration and stores full project snapshots.
4. **Authoritative Server Deadlines**: Question timers, tutorial deadlines, and Grand Contest windows are tracked via server-recorded `AttemptTimer` and contest timestamps—never trusting client clocks.
5. **Auditable Hybrid Grading & Verified Certificates**: Every evaluation change logs an `EvaluationHistory` entry. Certificates generate real downloadable PDFs with unique verification codes (`CERT-YYYY-XXXXXXXX`) verifiable at `/verify/[code]`.

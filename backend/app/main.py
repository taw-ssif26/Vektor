from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.api import admin, auth, files, instructor, public, student
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.entities import Achievement, User
from app.services.seed_service import bootstrap_initial_data_if_empty

settings = get_settings()

SYSTEM_COMPLETION_BADGES = [
    (
        "FIRST_TUTORIAL_MASTERED",
        "First Module Online",
        "Completed 100% of required videos and assessments in a tutorial.",
        "milestone",
        "CheckCircle2",
        25.0,
        False,
        None,
    ),
    (
        "CODE_ARCHITECT",
        "Sandbox Architect",
        "Submitted your first multi-file HTML/CSS/JS solution through the isolated playground.",
        "milestone",
        "Code2",
        25.0,
        False,
        None,
    ),
    (
        "GRAND_CONTESTANT",
        "Arena Contender",
        "Entered the official Grand Contest Arena.",
        "contest",
        "Trophy",
        30.0,
        False,
        None,
    ),
    (
        "SEGMENT_COMPLETION_BADGE",
        "Segment Specialist Badge",
        "Completed 100% of published tutorials and mandatory assessments in an assigned learning segment.",
        "completion_badge",
        "Award",
        40.0,
        False,
        None,
    ),
    (
        "CURRICULUM_COMPLETION_BADGE",
        "Curriculum Master Badge",
        "Completed 100% of all tutorials, videos, and assessments across every assigned learning segment.",
        "completion_badge",
        "GraduationCap",
        75.0,
        False,
        None,
    ),
    (
        "FULL_PLATFORM_COMPLETION_BADGE",
        "Grand Champion Completion Badge",
        "Completed everything: 100% of every assigned segment, tutorial, assessment, and finalized the Grand Contest.",
        "completion_badge",
        "Crown",
        150.0,
        False,
        None,
    ),
]


@asynccontextmanager
async def lifespan(app: FastAPI):
    import logging

    logger = logging.getLogger("uvicorn.error")
    try:
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            # 1. Seed initial demo data ONLY if explicitly opted in via AUTO_SEED_DEMO_DATA=true
            if settings.AUTO_SEED_DEMO_DATA:
                bootstrap_initial_data_if_empty(db)

            # 2. Ensure initial administrator exists on clean production/local boot
            if settings.INITIAL_ADMIN_EMAIL and settings.INITIAL_ADMIN_PASSWORD:
                email_clean = settings.INITIAL_ADMIN_EMAIL.strip().lower()
                existing_admin = db.query(User).filter(User.email == email_clean).first()
                if not existing_admin:
                    db.add(
                        User(
                            email=email_clean,
                            full_name=settings.INITIAL_ADMIN_NAME or "Platform Administrator",
                            password_hash=hash_password(settings.INITIAL_ADMIN_PASSWORD),
                            role="admin",
                            status="active",
                            permissions=["all"],
                        )
                    )
                    db.commit()

            # 3. Ensure system completion badge definitions exist (fully editable in Admin -> Badges)
            if db.query(Achievement).count() == 0:
                for code, title, desc, cat, icon, pts, hidden, trig in SYSTEM_COMPLETION_BADGES:
                    db.add(
                        Achievement(
                            code=code,
                            title=title,
                            description=desc,
                            category=cat,
                            icon_name=icon,
                            points=pts,
                            is_hidden=hidden,
                            secret_trigger=trig,
                            is_active=True,
                        )
                    )
                db.commit()
        finally:
            db.close()
    except Exception as exc:
        logger.error("Startup DB bootstrap warning (service will still bind port): %s", exc)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Production-ready Learning, Multi-File Coding Playground & Competitive Programming Platform API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response: Response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-Permitted-Cross-Domain-Policies"] = "none"
    return response


@app.api_route("/", methods=["GET", "HEAD"])
def root_status() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "vektor-backend",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.api_route("/api/health", methods=["GET", "HEAD"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "vektor-backend"}


prefix = settings.API_V1_PREFIX
app.include_router(public.router, prefix=prefix)
app.include_router(auth.router, prefix=prefix)
app.include_router(student.router, prefix=prefix)
app.include_router(instructor.router, prefix=prefix)
app.include_router(admin.router, prefix=prefix)
app.include_router(files.router, prefix=prefix)

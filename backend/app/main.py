from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.api import admin, auth, files, instructor, public, student
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models.entities import User
from app.services.seed_service import bootstrap_initial_data_if_empty

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. If INITIAL_ADMIN_EMAIL + INITIAL_ADMIN_PASSWORD are set, ensure that admin exists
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

        # 2. Seed initial demo data only if AUTO_SEED_DEMO_DATA=true AND database has 0 users
        if settings.AUTO_SEED_DEMO_DATA:
            bootstrap_initial_data_if_empty(db)
    finally:
        db.close()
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


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "vektor-backend"}


prefix = settings.API_V1_PREFIX
app.include_router(public.router, prefix=prefix)
app.include_router(auth.router, prefix=prefix)
app.include_router(student.router, prefix=prefix)
app.include_router(instructor.router, prefix=prefix)
app.include_router(admin.router, prefix=prefix)
app.include_router(files.router, prefix=prefix)

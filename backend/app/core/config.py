from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


_DEFAULT_STORAGE_DIR = str(Path(__file__).resolve().parents[2] / "storage")
_DEFAULT_SQLITE_PATH = str(Path(__file__).resolve().parents[2] / "platform.db")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(Path(__file__).resolve().parents[2] / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ENVIRONMENT: str = "development"
    APP_NAME: str = "Vektor Web Engineering Championship"
    API_V1_PREFIX: str = "/api/v1"

    DATABASE_URL: str = f"sqlite:///{_DEFAULT_SQLITE_PATH}"

    SECRET_KEY: str = "dev-change-this-secret-key-in-production-9f8e7d6c5b4a3210fedcba9876543210"
    SESSION_COOKIE_NAME: str = "vektor_session"
    CSRF_COOKIE_NAME: str = "vektor_csrf"
    SESSION_EXPIRE_HOURS: int = 72
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"

    FRONTEND_URL: str = "http://localhost:3000"
    AUTO_SEED_DEMO_DATA: bool = False
    INITIAL_ADMIN_EMAIL: str = "admin@codesphere.org"
    INITIAL_ADMIN_PASSWORD: str = "Admin@CodeSphere2026!"
    INITIAL_ADMIN_NAME: str = "Platform Administrator"

    TURNSTILE_ENABLED: bool = False
    TURNSTILE_SITE_KEY: str = ""
    TURNSTILE_SECRET_KEY: str = ""

    BREVO_ENABLED: bool = False
    BREVO_API_KEY: str = ""
    BREVO_SENDER_EMAIL: str = "noreply@vektor-event.org"
    BREVO_SENDER_NAME: str = "Vektor Championship Operations"

    # Neon Object Storage (S3-Compatible Branch-Aware Bucket — Primary Cloud Storage)
    # Populated via `neon env pull` or Neon Console -> Object Storage
    NEON_STORAGE_ENABLED: bool = False
    AWS_ENDPOINT_URL_S3: str = ""
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = "us-east-2"
    NEON_BUCKET_NAME: str = "codesphere-assets"
    S3_BUCKET_NAME: str = ""
    NEON_STORAGE_DIRECT_PRESIGN: bool = False  # If True, redirect signed downloads directly to Neon S3 presigned GET URLs

    # Optional Legacy S3 / Cloudflare R2 Fallback
    R2_ENABLED: bool = False
    R2_ACCOUNT_ID: str = ""
    R2_ACCESS_KEY_ID: str = ""
    R2_SECRET_ACCESS_KEY: str = ""
    R2_BUCKET_NAME: str = "vektor-platform-assets"
    R2_PUBLIC_URL: str = ""
    LOCAL_STORAGE_PATH: str = _DEFAULT_STORAGE_DIR
    MAX_UPLOAD_SIZE_MB: int = 25


@lru_cache()
def get_settings() -> Settings:
    import tempfile

    settings = Settings()
    try:
        os.makedirs(settings.LOCAL_STORAGE_PATH, exist_ok=True)
    except PermissionError:
        settings.LOCAL_STORAGE_PATH = os.path.join(tempfile.gettempdir(), "codesphere_storage")
        os.makedirs(settings.LOCAL_STORAGE_PATH, exist_ok=True)

    for sub in (
        "resources",
        "submissions",
        "certificates",
        "certificate_templates",
        "certificate_fonts",
        "avatars",
    ):
        os.makedirs(os.path.join(settings.LOCAL_STORAGE_PATH, sub), exist_ok=True)
    return settings

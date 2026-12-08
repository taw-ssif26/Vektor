from __future__ import annotations

from collections.abc import Generator
import importlib.util
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings

settings = get_settings()


def normalize_database_url(raw_url: str) -> str:
    """
    Normalizes any PostgreSQL URL (`postgres://`, `postgresql://`, `postgresql+psycopg://`,
    `postgresql+psycopg2://`) to whichever PostgreSQL driver is actually installed in the
    active Python environment (`psycopg` v3 preferred on Python 3.12–3.14+, falling back to `psycopg2`).
    """
    url = (raw_url or "").strip()
    if url.startswith("sqlite"):
        return url

    has_psycopg3 = importlib.util.find_spec("psycopg") is not None
    has_psycopg2 = importlib.util.find_spec("psycopg2") is not None
    preferred_scheme = (
        "postgresql+psycopg://"
        if has_psycopg3
        else ("postgresql+psycopg2://" if has_psycopg2 else "postgresql://")
    )

    for prefix in (
        "postgres://",
        "postgresql://",
        "postgresql+psycopg://",
        "postgresql+psycopg2://",
        "postgresql+asyncpg://",
    ):
        if url.startswith(prefix):
            return preferred_scheme + url[len(prefix) :]

    return url


resolved_db_url = normalize_database_url(settings.DATABASE_URL)
is_sqlite = resolved_db_url.startswith("sqlite")

connect_args = {"check_same_thread": False} if is_sqlite else {}
engine_kwargs: dict = {
    "connect_args": connect_args,
    "future": True,
}
if not is_sqlite:
    engine_kwargs.update(
        {
            "pool_pre_ping": True,
            "pool_size": 10,
            "max_overflow": 20,
        }
    )

engine = create_engine(resolved_db_url, **engine_kwargs)

if is_sqlite:
    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, class_=Session)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

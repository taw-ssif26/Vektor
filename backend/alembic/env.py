from __future__ import annotations

from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

from app.core.config import get_settings
from app.core.database import Base, normalize_database_url
import app.models  # noqa: F401

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

settings = get_settings()
db_url = normalize_database_url(settings.DATABASE_URL)
# Escape % for configparser interpolation safety when passwords contain URL-encoded characters
config.set_main_option("sqlalchemy.url", db_url.replace("%", "%%"))

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    context.configure(
        url=db_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        render_as_batch=db_url.startswith("sqlite"),
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    import sqlalchemy as sa

    connectable = create_engine(db_url, poolclass=pool.NullPool)
    with connectable.connect() as connection:
        inspector = sa.inspect(connection)
        existing_tables = set(inspector.get_table_names())
        # If tables were already created by SQLAlchemy `create_all()` before Alembic ran,
        # stamp `a76bb3a088bb` automatically so `alembic upgrade head` never crashes on DuplicateTable!
        if "users" in existing_tables and "alembic_version" not in existing_tables:
            connection.execute(
                sa.text("CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(32) NOT NULL PRIMARY KEY)")
            )
            connection.execute(
                sa.text("INSERT INTO alembic_version (version_num) VALUES ('a76bb3a088bb')")
            )
            connection.commit()

        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            render_as_batch=db_url.startswith("sqlite"),
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

# 1. Determine raw database URL from settings or environment
raw_url = (settings.DATABASE_URL or os.environ.get("DATABASE_URL", "")).strip()
if not raw_url:
    raw_url = "sqlite:///./examprep.db"

# 2. Normalize postgres:// to postgresql:// and handle unencoded '@' in password
if raw_url.startswith("postgres://"):
    raw_url = raw_url.replace("postgres://", "postgresql://", 1)

if raw_url.startswith("postgresql://"):
    prefix, sep, rest = raw_url.partition("://")
    if rest.count("@") > 1:
        # Userinfo and host:port/db separated by the last '@'
        userinfo, _, host_part = rest.rpartition("@")
        if ":" in userinfo:
            from urllib.parse import quote_plus
            user, pwd = userinfo.split(":", 1)
            raw_url = f"{prefix}://{user}:{quote_plus(pwd)}@{host_part}"

# 3. Configure engine arguments according to dialect
engine_kwargs = {
    "echo": False,
    "pool_pre_ping": True,  # Ensures serverless connections through Supabase pooler (port 6543) recover cleanly from idle timeouts
}

if raw_url.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    # PostgreSQL / Supabase serverless pooling (PgBouncer on port 6543)
    # PgBouncer in transaction pooling mode requires prepare_threshold=None (disables prepared statements)
    engine_kwargs["connect_args"] = {"prepare_threshold": None}
    engine_kwargs["pool_recycle"] = 300
    engine_kwargs["pool_size"] = 10
    engine_kwargs["max_overflow"] = 20

engine = create_engine(
    raw_url,
    **engine_kwargs
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

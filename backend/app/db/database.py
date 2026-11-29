import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

# 1. Determine raw database URL from settings or environment
raw_url = (settings.DATABASE_URL or os.environ.get("DATABASE_URL", "")).strip()
if not raw_url:
    raw_url = "sqlite:///./examprep.db"

# 2. Normalize postgres:// to postgresql://
if raw_url.startswith("postgres://"):
    raw_url = raw_url.replace("postgres://", "postgresql://", 1)

# 3. Configure engine arguments according to dialect
engine_kwargs = {
    "echo": False,
    "pool_pre_ping": True,  # Ensures serverless connections through Supabase pooler (port 6543) recover cleanly from idle timeouts
}

if raw_url.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    # PostgreSQL / Supabase serverless pooling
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

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from sqlalchemy import text
from app.core.config import settings
from app.db.database import engine, Base, SessionLocal
from app.routers import pyq, quiz, notes, analytics, books, auth, placement


def ensure_schema_migrations():
    """Ensure newly added columns and tables are migrated without errors."""
    try:
        if engine.dialect.name == "sqlite":
            Base.metadata.create_all(bind=engine)
            with engine.begin() as conn:
                # Check users table
                res = conn.execute(text("PRAGMA table_info(users)")).fetchall()
                user_cols = [r[1] for r in res]
                if user_cols:
                    if "last_login" not in user_cols:
                        conn.execute(text("ALTER TABLE users ADD COLUMN last_login DATETIME"))
                        print("[ExamPrepAI] Migrated users table: added last_login column")
                    if "progress_data" not in user_cols:
                        conn.execute(text("ALTER TABLE users ADD COLUMN progress_data TEXT DEFAULT '{}'"))
                        print("[ExamPrepAI] Migrated users table: added progress_data column")

                # Check pyq_documents table
                res_pyq = conn.execute(text("PRAGMA table_info(pyq_documents)")).fetchall()
                pyq_cols = [r[1] for r in res_pyq]
                if pyq_cols:
                    if "user_id" not in pyq_cols:
                        conn.execute(text("ALTER TABLE pyq_documents ADD COLUMN user_id INTEGER"))
                    if "file_data" not in pyq_cols:
                        conn.execute(text("ALTER TABLE pyq_documents ADD COLUMN file_data TEXT"))
                    if "file_size_formatted" not in pyq_cols:
                        conn.execute(text("ALTER TABLE pyq_documents ADD COLUMN file_size_formatted VARCHAR(50) DEFAULT '1.0 MB'"))
                    print("[ExamPrepAI] Migrated pyq_documents table: added file_data, user_id columns")

                # Check chapters table for 4-step completion columns
                res_ch = conn.execute(text("PRAGMA table_info(chapters)")).fetchall()
                ch_cols = [r[1] for r in res_ch]
                if ch_cols:
                    if "video_done" not in ch_cols:
                        conn.execute(text("ALTER TABLE chapters ADD COLUMN video_done BOOLEAN DEFAULT 0"))
                    if "notes_done" not in ch_cols:
                        conn.execute(text("ALTER TABLE chapters ADD COLUMN notes_done BOOLEAN DEFAULT 0"))
                    if "pyq_done" not in ch_cols:
                        conn.execute(text("ALTER TABLE chapters ADD COLUMN pyq_done BOOLEAN DEFAULT 0"))
                    if "quiz_done" not in ch_cols:
                        conn.execute(text("ALTER TABLE chapters ADD COLUMN quiz_done BOOLEAN DEFAULT 0"))
                    if "reference_materials" not in ch_cols:
                        conn.execute(text("ALTER TABLE chapters ADD COLUMN reference_materials TEXT DEFAULT '[]'"))
                    if "watched_videos" not in ch_cols:
                        conn.execute(text("ALTER TABLE chapters ADD COLUMN watched_videos TEXT DEFAULT '[]'"))
                    print("[ExamPrepAI] Migrated chapters table: added 4-step criteria, reference_materials & watched_videos columns")

                # Purge legacy pre-seeded sample PYQs so repository starts completely null for user uploads
                conn.execute(text("DELETE FROM questions WHERE pyq_doc_id IN (SELECT id FROM pyq_documents WHERE file_data IS NULL)"))
                conn.execute(text("DELETE FROM pyq_documents WHERE file_data IS NULL"))

                # Reset any legacy pre-completed chapters that do not meet the strict 4/4 criteria
                conn.execute(text("UPDATE chapters SET is_completed = 0 WHERE (video_done = 0 OR notes_done = 0 OR pyq_done = 0 OR quiz_done = 0)"))
                conn.execute(text("UPDATE quizzes SET is_completed = 0, score = 0.0, accuracy_percent = 0.0 WHERE score = 8.5 AND total_marks = 10.0"))
        else:
            # Fast startup path for remote PostgreSQL/Supabase: skip multi-table create_all reflection if latest tables already exist
            try:
                with engine.connect() as conn:
                    conn.execute(text("SELECT 1 FROM study_activity_logs LIMIT 1")).fetchone()
            except Exception:
                Base.metadata.create_all(bind=engine)
    except Exception as err:
        print(f"[ExamPrepAI] Migration notice: {err}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB schemas and migrations once on startup
    ensure_schema_migrations()
    
    # Auto-seed sample subjects on first launch if database is clean
    db = SessionLocal()
    try:
        from app.db.models import Subject
        if db.query(Subject.id).first() is None:
            print("[ExamPrepAI] Fresh database detected. Auto-seeding initial curriculum...")
            analytics.seed_demo_data(db)
    except Exception as e:
        print(f"[ExamPrepAI] Startup seed warning: {e}")
    finally:
        db.close()
    
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Full-stack AI Exam Prep Platform with PYQ Categorization, Daily Chapter Quizzes, Dual-AI Revision Notes, and Strategic Readiness Tracking.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Middleware: Explicitly allow production Vercel frontend and local development
raw_origins = settings.CORS_ORIGINS
origins_list = list(raw_origins) if isinstance(raw_origins, (list, tuple)) else [raw_origins]
default_allowed = [
    "https://examperpai.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
]
for o in default_allowed:
    if o not in origins_list:
        origins_list.append(o)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins_list if origins_list and "*" not in origins_list else ["*"],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|.*\.vercel\.app)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount upload directory
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include Routers
app.include_router(pyq.router, prefix=settings.API_V1_STR)
app.include_router(quiz.router, prefix=settings.API_V1_STR)
app.include_router(notes.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(books.router, prefix=settings.API_V1_STR)
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(placement.router, prefix=settings.API_V1_STR)


@app.get("/", tags=["Root"])
def root_check():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "message": "ExamPrepAI Backend is running",
        "docs": "/docs"
    }


@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
def health_check():
    db_status = "connected"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as e:
        db_status = f"disconnected: {e}"

    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "service": settings.PROJECT_NAME,
        "database": db_status,
        "gemini_ready": bool(settings.GEMINI_API_KEY),
        "openai_ready": bool(settings.OPENAI_API_KEY)
    }


# Serve static frontend build if present (for single-service deployment)
client_dist = os.path.abspath(os.path.join(settings.BASE_DIR, "..", "client", "dist"))
if os.path.exists(client_dist):
    app.mount("/", StaticFiles(directory=client_dist, html=True), name="frontend")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)

# app/db.py
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from .config import settings

# 1) Declarative base (2.0 style) — define ONCE
class Base(DeclarativeBase):
    pass

# 2) Engine
DATABASE_URL = getattr(settings, "DATABASE_URL", None) or getattr(settings, "database_url")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL/database_url is missing in settings")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    connect_args=connect_args,
    future=True,
)

# 3) Session factory
SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    future=True,
)

# 4) FastAPI dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

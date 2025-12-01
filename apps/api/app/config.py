# app/config.py
from typing import Optional, List

# Try to support both pydantic v1 and v2-style settings
try:
    from pydantic_settings import BaseSettings  # pydantic v2
except ImportError:
    from pydantic import BaseSettings  # fallback for v1


class Settings(BaseSettings):
    # --- Core app settings ---
    APP_NAME: str = "G-Intellect OS API"
    DATABASE_URL: str = "sqlite:///./data.db"

    # --- Auth / JWT ---
    JWT_SECRET: str = "dev-secret"
    JWT_ALGORITHM: str = "HS256"

    # --- CORS ---
    CORS_ORIGINS: List[str] = ["http://localhost:3000"]
    CORS_ALLOW_CREDENTIALS: bool = True

    # --- Web search (Serper) ---
    SERPER_API_KEY: Optional[str] = None
    SERPER_ENDPOINT: str = "https://google.serper.dev/search"

    # --- AI model provider (OpenAI-compatible) ---
    # These *must* match the names in your .env:
    # OPENAI_API_KEY=...
    # OPENAI_BASE_URL=...
    # OPENAI_MODEL=...
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_BASE_URL: str = "https://api.openai.com/v1"
    OPENAI_MODEL: str = "gpt-4.1-mini"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


# Single global settings instance used everywhere
settings = Settings()

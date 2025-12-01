# G-Intellect OS — MVP v0.1.1

Same as v0.1, but fixes a Windows/Docker build issue by pinning **next-themes** to a valid version.

- **Frontend**: Next.js (TypeScript) + Tailwind + light/dark toggle (user chooses)
- **Backend**: FastAPI + health + auth stubs
- **Data**: Postgres (pgvector) + Redis
- **Infra**: Docker Compose

## Quick Start (Docker)

```bat
copy apps\api\.env.example apps\api\.env
copy apps\web\.env.example apps\web\.env.local
docker compose up --build
# Web: http://localhost:3000
# API: http://localhost:8000/docs
```

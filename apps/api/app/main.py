# apps/api/app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .db import Base, engine
from .routers import (
    auth,
    admin,
    files,
    workflows,
    activity,
    search,
    medical,   # 👈 NEW
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="G-Intellect OS API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*", "Authorization"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(files.router)
app.include_router(workflows.router)
app.include_router(activity.router)
app.include_router(search.router)
app.include_router(medical.router)  # 👈 NEW

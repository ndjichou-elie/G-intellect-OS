# apps/api/app/schemas.py
from datetime import datetime
from typing import Optional, Any, List
from typing import Literal

from pydantic import BaseModel, EmailStr


# ---------- Auth / Users ----------

class UserCreate(BaseModel):
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: EmailStr
    role: str
    is_active: bool
    created_at: datetime
    last_login_at: Optional[datetime] = None

    class Config:
        from_attributes = True  # pydantic v2-friendly (replaces orm_mode)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class MeResponse(UserOut):
    """
    Shape returned by /auth/me.
    Right now same as UserOut, but we keep a separate type for flexibility.
    """
    pass


# ---------- Files ----------

class FileBase(BaseModel):
    filename: str
    snippet: Optional[str] = None


class FileOut(BaseModel):
    id: int
    filename: str
    snippet: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# This is what the frontend calls "FileRecord"
class FileRecord(FileBase):
    id: int

    class Config:
        from_attributes = True


# ---------- Workflows ----------

class WorkflowRunRequest(BaseModel):
    """
    Request payload for running a simple workflow.
    For now: pick which stored file to run the workflow on.
    """
    file_id: int


class WorkflowStepResult(BaseModel):
    """
    One step inside the workflow, so the UI can show a step-by-step timeline.
    """
    step: str
    status: Literal["ok", "error"]
    detail: Optional[str] = None


class WorkflowRunResponse(BaseModel):
    """
    Overall result of a workflow execution.
    """
    workflow: str              # e.g. "simple-file-summary"
    file_id: int
    result: dict[str, Any]     # summary, metrics, etc.
    steps: list[WorkflowStepResult]


# ---------- Activity / Audit Log ----------

class ActivityOut(BaseModel):
    """
    Read-only activity record for the admin audit log.
    Mirrors the Activity model in app.models.
    """
    id: int
    actor_id: int
    action: str
    target_type: Optional[str] = None
    target_id: Optional[int] = None
    summary: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Search (ELie) ----------

class SearchHit(BaseModel):
    id: int
    title: str
    snippet: str
    source_type: str
    source_id: Optional[int] = None
    tags: Optional[str] = None
    created_at: datetime
    score: float
    url: Optional[str] = None  # for web results


class SearchResponse(BaseModel):
    query: str
    hits: list[SearchHit]


# ---------- Chat / G-Intellect ----------

class ChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]


class ChatApiResponse(BaseModel):
    messages: list[ChatMessage]
    model: str


# ---------- Medical research / simulation ----------

class MedicalSearchRequest(BaseModel):
    query: str
    max_results: int = 5


class MedicalArticle(BaseModel):
    title: str
    summary: str
    source: Optional[str] = None
    link: Optional[str] = None
    level_of_evidence: Optional[str] = None


class MedicalSearchResponse(BaseModel):
    query: str
    articles: list[MedicalArticle]
    raw_text: Optional[str] = None


class MedicalCaseInput(BaseModel):
    age: Optional[int] = None
    sex: Optional[str] = None
    chief_complaint: str
    history: Optional[str] = None
    medications: Optional[str] = None
    allergies: Optional[str] = None
    vitals: Optional[str] = None
    labs: Optional[str] = None
    imaging: Optional[str] = None
    context: Optional[str] = None


class MedicalCaseAnalysis(BaseModel):
    explanation: str
    possible_pathways: List[str]
    red_flags: List[str]
    suggested_research_terms: List[str]
    simulation_script: str
    disclaimer: str

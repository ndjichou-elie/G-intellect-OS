# app/routers/workflows.py

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import File, Activity, User
from ..schemas import (
    WorkflowRunRequest,
    WorkflowRunResponse,
    WorkflowStepResult,
)
from ..security import get_current_user

router = APIRouter(prefix="/workflows", tags=["workflows"])


@router.post("/run", response_model=WorkflowRunResponse)
def run_workflow(
    payload: WorkflowRunRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Minimal stub of the AI workflow engine.
    - Checks the file belongs to the current user
    - Computes some simple stats from the stored snippet
    - Logs an Activity (but won't crash if logging fails)
    """

    # 1) Make sure the file exists for this user
    file = (
        db.query(File)
        .filter(File.id == payload.file_id, File.user_id == current_user.id)
        .first()
    )
    if file is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found for this user",
        )

    steps: list[WorkflowStepResult] = []

    steps.append(
        WorkflowStepResult(
            step="load_file",
            status="ok",
            detail=f"Loaded file #{file.id} ({file.filename})",
        )
    )

    # 2) Very simple "analysis" on the snippet
    snippet = file.snippet or ""
    line_count = snippet.count("\n") + (1 if snippet else 0)
    char_count = len(snippet)

    result: dict[str, Any] = {
        "filename": file.filename,
        "preview_line_count": line_count,
        "preview_char_count": char_count,
        "preview_sample": snippet[:200],
    }

    steps.append(
        WorkflowStepResult(
            step="analyze_preview",
            status="ok",
            detail="Computed simple stats from the stored preview.",
        )
    )

    # 3) Log activity – but don't let it crash the endpoint
    try:
        activity = Activity(
            actor_id=current_user.id,
            action="run_workflow",
            target_type="file",
            target_id=file.id,
            summary=f"simple-file-summary on file #{file.id} ({file.filename})",
        )
        db.add(activity)
        db.commit()
    except Exception as exc:
        db.rollback()
        # log failure as a step, but still return 200
        steps.append(
            WorkflowStepResult(
                step="log_activity",
                status="error",
                detail=f"Failed to log activity: {exc}",
            )
        )

    return WorkflowRunResponse(
        workflow="simple-file-summary",
        file_id=file.id,
        result=result,
        steps=steps,
    )

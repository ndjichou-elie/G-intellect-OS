# app/routers/files.py
from fastapi import APIRouter, Depends, UploadFile, File as FastAPIFile, HTTPException, status
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import File as FileModel, Activity, SearchItem, User
from ..schemas import FileOut
from ..security import get_current_user

router = APIRouter(prefix="/files", tags=["files"])


@router.get("/", response_model=list[FileOut])
def list_files(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(FileModel)
        .filter(FileModel.user_id == current_user.id)
        .order_by(FileModel.created_at.desc())
        .all()
    )
    return rows


@router.post("/upload", response_model=FileOut)
async def upload_file(
    uploaded: UploadFile = FastAPIFile(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    raw = await uploaded.read()
    try:
        text = raw.decode("utf-8", errors="ignore")
    except Exception:
        text = ""

    snippet = text[:3000] if text else None

    record = FileModel(
        user_id=current_user.id,
        filename=uploaded.filename,
        snippet=snippet,
    )

    # Activity: log upload
    activity = Activity(
        actor_id=current_user.id,
        action="file.upload",
        target_type="file",
        target_id=None,  # we'll fill after commit if needed
        summary=f"Uploaded file '{uploaded.filename}' ({len(raw)} bytes)",
    )

    # ELie search index entry
    search_item = SearchItem(
        user_id=current_user.id,
        title=uploaded.filename,
        content=snippet or uploaded.filename,
        source_type="file",
        source_id=None,  # fill after commit if you want precise link
        tags="file",
    )

    db.add_all([record, activity, search_item])
    db.commit()
    db.refresh(record)

    # Now we know the file id; optionally update linked IDs
    activity.target_id = record.id
    search_item.source_id = record.id
    db.add_all([activity, search_item])
    db.commit()

    return record

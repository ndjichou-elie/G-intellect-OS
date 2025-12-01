# app/routers/activity.py
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Activity, User
from ..schemas import ActivityOut
from ..security import get_current_user, get_current_admin

router = APIRouter(prefix="/activity", tags=["activity"])


@router.get("/", response_model=List[ActivityOut])
def list_my_activity(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Activity log for the current user.
    """
    rows = (
        db.query(Activity)
        .filter(Activity.actor_id == current_user.id)
        .order_by(Activity.created_at.desc())
        .all()
    )
    return rows


@router.get("/all", response_model=List[ActivityOut])
def list_all_activity(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """
    Global activity log (admin-only).
    """
    rows = (
        db.query(Activity)
        .order_by(Activity.created_at.desc())
        .limit(500)
        .all()
    )
    return rows

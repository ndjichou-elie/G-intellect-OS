# app/routers/admin.py
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import User, Activity
from ..schemas import UserOut, ActivityOut
from ..security import get_current_admin

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    return db.query(User).order_by(User.id.asc()).all()


@router.get("/activities", response_model=list[ActivityOut])
def list_activities(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    activities = (
        db.query(Activity)
        .order_by(Activity.created_at.desc())
        .limit(200)
        .all()
    )

    # build ActivityOut manually so we can include actor_email
    return [
        ActivityOut(
            id=a.id,
            actor_id=a.actor_id,
            actor_email=a.actor.email if a.actor else None,
            action=a.action,
            target_type=a.target_type,
            target_id=a.target_id,
            summary=a.summary,
            created_at=a.created_at,
        )
        for a in activities
    ]

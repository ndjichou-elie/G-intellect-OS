# app/utils/activity_log.py
from typing import Optional

from sqlalchemy.orm import Session

from ..models import Activity, User


def log_activity(
    db: Session,
    *,
    actor: User,
    action: str,
    target_type: Optional[str] = None,
    target_id: Optional[int] = None,
    summary: Optional[str] = None,
) -> Activity:
    """
    Lightweight helper to record an activity.
    Caller is responsible for committing the transaction.
    """
    activity = Activity(
        actor_id=actor.id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        summary=summary,
    )
    db.add(activity)
    return activity

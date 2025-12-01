# app/routers/search.py
from datetime import datetime
import os
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from ..db import get_db
from ..models import SearchItem, Activity, User
from ..schemas import SearchResponse, SearchHit
from ..security import get_current_user

router = APIRouter(prefix="/search", tags=["search"])

# --- External web search config (Serper.dev) ---

SERPER_API_KEY = os.getenv("SERPER_API_KEY")
SERPER_ENDPOINT = os.getenv("SERPER_ENDPOINT", "https://google.serper.dev/search")
MAX_WEB_RESULTS = 5  # how many web links to attach


def call_serper_web_search(query: str, limit: int = MAX_WEB_RESULTS) -> list[SearchHit]:
    """
    Call Serper.dev (Google-like web search API) and map results to SearchHit list.

    If there's no API key or anything fails, we just return [] and keep working.
    """
    if not SERPER_API_KEY:
        # No API key configured => no external web results
        return []

    try:
        payload = {"q": query}
        # You can add "num": limit, "gl": "us", "hl": "en" etc. if you want.

        with httpx.Client(timeout=10.0) as client:
            resp = client.post(
                SERPER_ENDPOINT,
                headers={
                    "X-API-KEY": SERPER_API_KEY,
                    "Content-Type": "application/json",
                },
                json=payload,
            )
        resp.raise_for_status()
        data = resp.json()
    except Exception as exc:
        # Fail soft: don't break ELie if web search API is down or misconfigured
        print(f"[search] external web search failed: {exc}")
        return []

    organic = data.get("organic") or []
    hits: list[SearchHit] = []
    now = datetime.utcnow()

    for idx, item in enumerate(organic[:limit], start=1):
        title = item.get("title") or "Untitled result"
        snippet = item.get("snippet") or ""
        link = item.get("link") or ""

        # Put the URL into the snippet so the frontend can show it to the user
        if link:
            snippet = f"{snippet}\n\n{link}" if snippet else link

        domain = ""
        if link:
            try:
                domain = urlparse(link).netloc
            except Exception:
                domain = ""

        # Synthetic ID so we don't clash with workspace SearchItem IDs
        synthetic_id = 10_000_000 + idx

        # Simple score: earlier results are scored higher
        score = 1.0 / idx

        hits.append(
            SearchHit(
                id=synthetic_id,
                title=title,
                snippet=snippet,
                source_type="web",
                source_id=None,
                tags=domain,
                created_at=now,
                score=score,
            )
        )

    return hits


@router.get("/", response_model=SearchResponse)
def elie_search(
    q: str = Query(..., min_length=1, description="Search query"),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pattern = f"%{q}%"
    q_lower = q.lower()

    # 1) Workspace / local index results
    workspace_rows = (
        db.query(SearchItem)
        .filter(SearchItem.user_id == current_user.id)
        .filter(
            or_(
                SearchItem.title.ilike(pattern),
                SearchItem.content.ilike(pattern),
                SearchItem.tags.ilike(pattern),
            )
        )
        .order_by(SearchItem.created_at.desc())
        .limit(limit)
        .all()
    )

    workspace_hits: list[SearchHit] = []

    for item in workspace_rows:
        text = item.content or ""
        text_lower = text.lower()

        idx = text_lower.find(q_lower)
        if idx == -1:
            snippet = text[:220]
        else:
            start = max(idx - 80, 0)
            end = min(idx + 140, len(text))
            snippet = text[start:end]

        score = 0.0
        if q_lower in (item.title or "").lower():
            score += 2.0
        if q_lower in text_lower:
            score += 1.0
        if q_lower in (item.tags or "").lower():
            score += 0.5
        if score == 0.0:
            score = 0.1

        workspace_hits.append(
            SearchHit(
                id=item.id,
                title=item.title,
                snippet=snippet,
                source_type=item.source_type,
                source_id=item.source_id,
                tags=item.tags,
                created_at=item.created_at,
                score=score,
            )
        )

    # 2) External web search (Serper / Google wrapper)
    web_hits = call_serper_web_search(q, limit=min(MAX_WEB_RESULTS, limit))

    # 3) Combine, with workspace hits first
    all_hits = workspace_hits + web_hits

    # 4) Log activity
    activity = Activity(
        actor_id=current_user.id,
        action="search.run",
        target_type="search",
        target_id=None,
        summary=(
            f"ELie search '{q}' returned {len(all_hits)} results "
            f"({len(workspace_hits)} local, {len(web_hits)} web)"
        ),
    )
    db.add(activity)
    db.commit()

    return SearchResponse(query=q, hits=all_hits)

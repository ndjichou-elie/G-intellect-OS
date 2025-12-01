from typing import Optional
import json

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.config import settings
from app.security import get_current_user
from app.models import User, Activity
from app.schemas import (
    ChatRequest,
    ChatApiResponse,
    ChatMessage,
    MedicalSearchRequest,
    MedicalCaseInput,
)
from app.ai_core.local_brain import LocalBrain
from app.db import get_db

# Reuse the medical logic directly (no HTTP hop)
from app.routers import medical as medical_router

# Try to import OpenAI; if missing, we'll just use local mode
try:  # pragma: no cover - import guard
    from openai import OpenAI  # type: ignore
except ImportError:  # pragma: no cover
    OpenAI = None  # type: ignore

router = APIRouter(prefix="/chat", tags=["chat"])

local_brain = LocalBrain()


def build_openai_client() -> Optional[object]:
    """
    Returns an OpenAI client if the library + API key are available,
    otherwise None (so we can run fully offline).
    """
    if OpenAI is None:
        return None
    if not settings.OPENAI_API_KEY:
        return None

    return OpenAI(  # type: ignore[call-arg]
        api_key=settings.OPENAI_API_KEY,
        base_url=settings.OPENAI_BASE_URL or None,
    )


# ---------- Heuristic (keyword) medical intent ----------


def classify_medical_intent_keyword(text: str) -> Optional[str]:
    """
    Simple heuristic router based on keywords.

    Returns:
      - "research" for literature-style questions
      - "case" for patient / scenario descriptions
      - None for non-medical / general chat
    """
    t = text.lower().strip()

    # Explicit commands (power user shortcuts)
    if t.startswith("/med research"):
        return "research"
    if t.startswith("/med case"):
        return "case"

    # Case-like: talking about a patient / symptoms / "clinical case"
    case_markers = [
        "clinical case",
        "simulate a case",
        "simulate case",
        "patient:",
        "my patient",
        "the patient is",
        "symptoms:",
        "presenting with",
        "case of",
        "years old",
    ]
    if any(k in t for k in case_markers):
        return "case"

    # Research-like: trials, guidelines, meta-analysis, etc.
    research_markers = [
        "clinical trial",
        "randomized trial",
        "systematic review",
        "meta-analysis",
        "guidelines",
        "guideline",
        "pubmed",
        "evidence about",
        "long-term effects of",
        "incidence",
        "prevalence",
        "cohort study",
    ]
    if any(k in t for k in research_markers):
        return "research"

    # Otherwise, treat as normal general chat
    return None


def _strip_code_fences(text: str) -> str:
    """
    Helper to remove ```json ... ``` style fences if the model returns them.
    """
    t = text.strip()
    if t.startswith("```"):
        lines = t.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        return "\n".join(lines).strip()
    return t


# ---------- AI-based medical intent ----------


def classify_medical_intent_ai(client: object, text: str) -> Optional[str]:
    """
    Use the AI model itself as a small 'router' to decide if the message
    is medical research, a clinical case, or general chat.

    Returns "research" | "case" | None
    """
    if not settings.OPENAI_MODEL:
        return None

    system_prompt = """
You are an intent classifier for a medical assistant.
Read the user's message and decide which SINGLE label fits best:
- "research": The user is asking about medical knowledge, studies, guidelines, epidemiology, or literature.
- "case": The user is describing a patient, clinical scenario, symptoms, or asking how clinicians might reason about a case.
- "none": General chat or anything that is NOT clearly medical.

Return ONLY JSON with this shape:
{ "intent": "research" | "case" | "none" }
"""

    try:
        completion = client.chat.completions.create(  # type: ignore[attr-defined]
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": text},
            ],
            temperature=0,
        )
        raw = completion.choices[0].message.content or ""
        raw = _strip_code_fences(raw)
        data = json.loads(raw)
        intent = str(data.get("intent", "")).lower().strip()
        if intent in ("research", "case"):
            return intent
        return None
    except Exception:
        # Any error -> don't block chat; just say "no medical intent detected"
        return None


def classify_medical_intent(client: Optional[object], text: str) -> Optional[str]:
    """
    Combined router:

    1) If we have a cloud client, try AI-based classification.
    2) If that is inconclusive or fails, fall back to keyword heuristics.
    """
    intent: Optional[str] = None
    if client is not None:
        intent = classify_medical_intent_ai(client, text)
    if intent is None:
        intent = classify_medical_intent_keyword(text)
    return intent


# ---------- Render helpers ----------


def render_medical_research_response(query: str, result) -> str:
    """
    Convert MedicalSearchResponse into a single assistant message.
    """
    lines: list[str] = []
    lines.append("🔬 MEDICAL RESEARCH SUMMARY (educational only)")
    lines.append("")
    lines.append(f"Topic: {query}")
    lines.append("")

    if result.articles:
        for i, article in enumerate(result.articles, start=1):
            line_title = f"{i}. {article.title}"
            if article.level_of_evidence:
                line_title += f" [{article.level_of_evidence}]"
            lines.append(line_title)

            if article.source:
                lines.append(f"   Source: {article.source}")
            if article.summary:
                lines.append(f"   Summary: {article.summary}")
            if article.link:
                lines.append(f"   Link: {article.link}")
            lines.append("")
    elif result.raw_text:
        lines.append(result.raw_text)
        lines.append("")
    else:
        lines.append("No structured articles were returned. Try a broader query.")
        lines.append("")

    lines.append(
        "⚠️ This overview is for RESEARCH and EDUCATION only. "
        "It is NOT medical advice or a treatment recommendation."
    )
    return "\n".join(lines)


def render_medical_case_response(result) -> str:
    """
    Convert MedicalCaseAnalysis into a single assistant message.
    """
    lines: list[str] = []
    lines.append("🧪 EDUCATIONAL CASE SIMULATION (not medical advice)")
    lines.append("")
    if result.explanation:
        lines.append("Explanation:")
        lines.append(result.explanation)
        lines.append("")

    if result.possible_pathways:
        lines.append("Possible pathways (high-level, non-diagnostic):")
        for p in result.possible_pathways:
            lines.append(f"- {p}")
        lines.append("")

    if result.red_flags:
        lines.append("Red flags / reasons to escalate evaluation:")
        for r in result.red_flags:
            lines.append(f"- {r}")
        lines.append("")

    if result.suggested_research_terms:
        lines.append("Suggested research terms:")
        lines.append(", ".join(result.suggested_research_terms))
        lines.append("")

    if result.simulation_script:
        lines.append("Simulation script (for future 3D / visual engine):")
        lines.append(result.simulation_script)
        lines.append("")

    if result.disclaimer:
        lines.append(result.disclaimer)

    return "\n".join(lines)


# ---------- Main chat endpoint ----------


@router.post("/", response_model=ChatApiResponse)
def chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ChatApiResponse:
    """
    Main G-Intellect chat endpoint.

    Behaviour:

    1) Look at the latest user message and see if it looks like a
       medical research question or a clinical case.
       - We first try an AI-based classifier (if available).
       - Then we fall back to simple keyword heuristics.

       - If yes -> route to the Medical Lab tools and build an
         educational response summarising the tool output.

    2) Otherwise, use the general AI brain:

       - If no OPENAI_API_KEY or openai lib missing -> LocalBrain only.
       - If OpenAI works -> use cloud model.
       - If OpenAI returns an error (quota, network, etc.) -> local fallback,
         but we STILL return 200 so the frontend does not show
         "Chat failed (500)".
    """

    client = build_openai_client()

    # ------------- Step 1: detect medical intent -------------
    last_user: Optional[ChatMessage] = None
    for m in reversed(payload.messages):
        if m.role == "user":
            last_user = m
            break

    intent: Optional[str] = None
    if last_user is not None:
        intent = classify_medical_intent(client, last_user.content)

    # ---- Route to Medical RESEARCH tool ----
    if intent == "research" and last_user is not None:
        med_request = MedicalSearchRequest(query=last_user.content, max_results=5)
        med_result = medical_router.medical_search(
            payload=med_request,
            db=db,
            current_user=current_user,
        )

        assistant_text = render_medical_research_response(
            med_result.query, med_result
        )
        assistant_msg = ChatMessage(role="assistant", content=assistant_text)

        activity = Activity(
            actor_id=current_user.id,
            action="chat.medical.search",
            target_type="medical",
            target_id=None,
            summary=f"Chat-triggered medical research for '{med_result.query[:80]}'",
        )
        db.add(activity)
        db.commit()

        return ChatApiResponse(
            messages=[*payload.messages, assistant_msg],
            model="medical.search",
        )

    # ---- Route to Medical CASE tool ----
    if intent == "case" and last_user is not None:
        med_case_input = MedicalCaseInput(chief_complaint=last_user.content)
        case_result = medical_router.analyze_case(
            payload=med_case_input,
            db=db,
            current_user=current_user,
        )

        assistant_text = render_medical_case_response(case_result)
        assistant_msg = ChatMessage(role="assistant", content=assistant_text)

        activity = Activity(
            actor_id=current_user.id,
            action="chat.medical.case",
            target_type="medical_case",
            target_id=None,
            summary="Chat-triggered educational case simulation",
        )
        db.add(activity)
        db.commit()

        return ChatApiResponse(
            messages=[*payload.messages, assistant_msg],
            model="medical.case",
        )

    # ------------- Step 2: normal general chat -------------

    # If no cloud client, use local brain (fully offline / independent mode)
    if client is None:
        assistant_msg = local_brain.reply(payload.messages)
        return ChatApiResponse(
            messages=[*payload.messages, assistant_msg],
            model="local-demo",
        )

    # Try cloud model, with safe fallback on any error
    try:
        completion = client.chat.completions.create(  # type: ignore[attr-defined]
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": m.role, "content": m.content}
                for m in payload.messages
            ],
        )

        assistant_text = completion.choices[0].message.content or ""
        assistant_msg = ChatMessage(role="assistant", content=assistant_text)

        return ChatApiResponse(
            messages=[*payload.messages, assistant_msg],
            model=settings.OPENAI_MODEL,
        )

    except Exception as exc:
        fallback = local_brain.reply(payload.messages)
        error_note = (
            "Note: G-Intellect tried to use the cloud AI model but hit an error "
            "(e.g. insufficient quota or network issue). "
            f"Technical info: {str(exc)[:200]}"
        )
        assistant_msg = ChatMessage(
            role="assistant",
            content=f"{error_note}\n\n{fallback.content}",
        )

        return ChatApiResponse(
            messages=[*payload.messages, assistant_msg],
            model="local-fallback",
        )

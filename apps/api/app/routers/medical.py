# app/routers/medical.py
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import json
from typing import Optional

from app.db import get_db
from app.models import User, Activity
from app.security import get_current_user
from app.config import settings
from app.ai_core.local_brain import LocalBrain
from app.schemas import (
    ChatMessage,
    MedicalSearchRequest,
    MedicalSearchResponse,
    MedicalArticle,
    MedicalCaseInput,
    MedicalCaseAnalysis,
)

# Try to import OpenAI; if missing, we use local fallback only
try:
    from openai import OpenAI  # type: ignore
except ImportError:  # pragma: no cover
    OpenAI = None  # type: ignore

router = APIRouter(prefix="/medical", tags=["medical"])

local_brain = LocalBrain()


def build_openai_client() -> Optional[object]:
    """
    Build an OpenAI client if the library and API key are available.
    Return None if not, so callers can fall back to local logic.
    """
    if OpenAI is None:
        return None
    if not settings.OPENAI_API_KEY:
        return None
    return OpenAI(
        api_key=settings.OPENAI_API_KEY,
        base_url=settings.OPENAI_BASE_URL or None,
    )


# ---------- /medical/search ----------

@router.post("/search", response_model=MedicalSearchResponse)
def medical_search(
    payload: MedicalSearchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MedicalSearchResponse:
    """
    High-level medical RESEARCH helper.

    - Educational only.
    - Summarizes literature and concepts.
    - NO diagnosis, NO treatment or dosage recommendations.
    """

    client = build_openai_client()
    raw_text = ""
    articles: list[MedicalArticle] = []

    if client is None:
        # Offline / local fallback: generic explanation
        msg = local_brain.reply(
            [
                ChatMessage(
                    role="user",
                    content=(
                        "Medical research (offline demo). Topic: "
                        f"{payload.query}. Explain what kind of studies, "
                        "systematic reviews, and guidelines a clinician "
                        "might look for. Do NOT recommend treatments."
                    ),
                )
            ]
        )
        raw_text = msg.content
    else:
        system_prompt = (
            "You are a medical research assistant helping clinicians and "
            "scientists explore peer-reviewed knowledge. "
            "You MUST:\n"
            "- Stay high-level and educational.\n"
            "- NOT provide specific treatment plans or drug dosages.\n"
            "- NOT claim to give medical advice.\n"
            "- Encourage consulting local guidelines and specialists.\n"
        )

        try:
            # type: ignore[attr-defined] because client is a generic OpenAI-like object
            completion = client.chat.completions.create(  # type: ignore[attr-defined]
                model=settings.OPENAI_MODEL,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {
                        "role": "user",
                        "content": (
                            "Summarize up to "
                            f"{payload.max_results} key pieces of medical literature "
                            f"about: {payload.query}.\n\n"
                            "Reply in JSON ONLY with this structure:\n"
                            "{ \"articles\": [\n"
                            "  {\"title\": \"...\", \"summary\": \"...\", "
                            "\"source\": \"journal or organization\", "
                            "\"link\": \"https://...\"," 
                            "\"level_of_evidence\": \"RCT / cohort / review / guideline\" }\n"
                            "] }\n"
                            "Do NOT add commentary outside the JSON. "
                            "Do NOT give treatment recommendations or dosages."
                        ),
                    },
                ],
                temperature=0.2,
            )
            raw_text = completion.choices[0].message.content or ""

            try:
                data = json.loads(raw_text)
                items = data.get("articles", [])
                for item in items:
                    articles.append(
                        MedicalArticle(
                            title=item.get("title", "Untitled"),
                            summary=item.get("summary", ""),
                            source=item.get("source"),
                            link=item.get("link"),
                            level_of_evidence=item.get("level_of_evidence"),
                        )
                    )
            except Exception:
                # JSON parsing failed, keep raw_text for manual reading
                articles = []

        except Exception as exc:
            # Cloud error -> local fallback
            msg = local_brain.reply(
                [
                    ChatMessage(
                        role="user",
                        content=(
                            "Medical research fallback. Topic: "
                            f"{payload.query}. Cloud error: {str(exc)[:200]}"
                        ),
                    )
                ]
            )
            raw_text = msg.content

    # Log activity
    activity = Activity(
        actor_id=current_user.id,
        action="medical.search",
        target_type="medical",
        target_id=None,
        summary=f"Medical search '{payload.query}'",
    )
    db.add(activity)
    db.commit()

    return MedicalSearchResponse(
        query=payload.query,
        articles=articles,
        raw_text=raw_text or None,
    )


# ---------- /medical/analyze_case ----------

@router.post("/analyze_case", response_model=MedicalCaseAnalysis)
def analyze_case(
    payload: MedicalCaseInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MedicalCaseAnalysis:
    """
    Educational clinical reasoning & simulation helper.

    - NOT for diagnosis or treatment.
    - Explains possible reasoning paths, red flags, and research angles.
    - Produces a 'simulation_script' text that a 3D engine could use to render
      a future high-end visual simulation.
    """

    client = build_openai_client()

    disclaimer = (
        "This is a hypothetical, educational discussion of a clinical scenario. "
        "It is NOT medical advice, diagnosis, or treatment. Decisions about "
        "patient care must be made by licensed clinicians with full clinical "
        "information and local guidelines."
    )

    base_result = MedicalCaseAnalysis(
        explanation="",
        possible_pathways=[],
        red_flags=[],
        suggested_research_terms=[],
        simulation_script="",
        disclaimer=disclaimer,
    )

    case_text = (
        f"Age: {payload.age or 'unknown'}; Sex: {payload.sex or 'unknown'}.\n"
        f"Chief complaint: {payload.chief_complaint}.\n"
        f"History: {payload.history or 'not provided'}.\n"
        f"Medications: {payload.medications or 'not provided'}.\n"
        f"Allergies: {payload.allergies or 'not provided'}.\n"
        f"Vitals: {payload.vitals or 'not provided'}.\n"
        f"Labs: {payload.labs or 'not provided'}.\n"
        f"Imaging: {payload.imaging or 'not provided'}.\n"
        f"Context: {payload.context or 'not provided'}."
    )

    if client is None:
        # Offline / local fallback: generic explanation
        msg = local_brain.reply(
            [
                ChatMessage(
                    role="user",
                    content=(
                        "Educational clinical reasoning exercise.\n\n"
                        + case_text
                        + "\n\nExplain, at a high level, how a clinician might "
                          "think about this case, what systems are involved, and "
                          "what further information they might seek. "
                          "Do NOT suggest treatments or medications."
                    ),
                )
            ]
        )
        base_result.explanation = msg.content
        base_result.simulation_script = (
            "Offline demo: A future 3D simulation could show the relevant "
            "organs and physiological processes evolving over time according "
            "to the key mechanisms described in the explanation."
        )
        return base_result

    try:
        system_prompt = (
            "You are a clinical educator helping clinicians and students think "
            "through cases. You MUST:\n"
            "- Stay at a high-level educational perspective.\n"
            "- NOT provide diagnoses, treatment plans, or medication dosages.\n"
            "- Highlight uncertainties and the need for further evaluation.\n"
            "- Always make clear this is not medical advice.\n"
            "Your output must be VALID JSON with this structure:\n"
            "{\n"
            '  \"explanation\": \"string\",\n'
            '  \"possible_pathways\": [\"string\", ...],\n'
            '  \"red_flags\": [\"string\", ...],\n'
            '  \"suggested_research_terms\": [\"string\", ...],\n'
            '  \"simulation_script\": \"string describing steps a 3D engine could animate\"\n'
            "}\n"
        )

        # type: ignore[attr-defined] for client.chat.completions.create
        completion = client.chat.completions.create(  # type: ignore[attr-defined]
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {
                    "role": "user",
                    "content": (
                        "Analyze this case for EDUCATIONAL purposes only. "
                        "Return ONLY JSON, no extra text.\n\n"
                        + case_text
                    ),
                },
            ],
            temperature=0.3,
        )
        raw = completion.choices[0].message.content or ""

        try:
            data = json.loads(raw)
        except Exception:
            # JSON parsing failed, wrap the raw text as explanation
            base_result.explanation = raw
            base_result.simulation_script = (
                "JSON parsing failed, so the raw model text is stored as the "
                "explanation. A future 3D engine could parse key sentences to "
                "generate a visual simulation."
            )
            # Log and return
            activity = Activity(
                actor_id=current_user.id,
                action="medical.analyze_case",
                target_type="medical_case",
                target_id=None,
                summary="Medical case analyzed (JSON parse fallback)",
            )
            db.add(activity)
            db.commit()
            return base_result

        base_result.explanation = data.get("explanation", "")
        base_result.possible_pathways = data.get("possible_pathways", []) or []
        base_result.red_flags = data.get("red_flags", []) or []
        base_result.suggested_research_terms = (
            data.get("suggested_research_terms", []) or []
        )
        base_result.simulation_script = data.get("simulation_script", "")

    except Exception as exc:
        # Cloud error -> fallback to local explanatory text
        msg = local_brain.reply(
            [
                ChatMessage(
                    role="user",
                    content=(
                        "Educational clinical reasoning fallback. "
                        f"Cloud error: {str(exc)[:200]}.\n\nCase:\n{case_text}"
                    ),
                )
            ]
        )
        base_result.explanation = msg.content
        base_result.simulation_script = (
            "Cloud error occurred; this is a text-only fallback explanation. "
            "A future 3D simulation engine could animate the key mechanisms "
            "described here."
        )

    activity = Activity(
        actor_id=current_user.id,
        action="medical.analyze_case",
        target_type="medical_case",
        target_id=None,
        summary="Medical case analyzed (educational only)",
    )
    db.add(activity)
    db.commit()

    return base_result

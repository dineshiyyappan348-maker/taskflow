from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.rate_limit import ai_rate_limiter
from app.core.security import AuthenticatedUser, get_current_user
from app.schemas.models import (
    AIChatRequest,
    ApprovalDecisionRequest,
    DailyPlanRequest,
    NoteSummarizeRequest,
)
from app.services.ai_service import (
    generate_daily_plan_draft,
    run_assistant_workflow,
    summarize_note_content,
)

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/chat")
async def ai_chat(
    payload: AIChatRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    ai_rate_limiter.max_requests = settings.ai_rate_limit_per_minute
    ai_rate_limiter.check(user.user_id)
    result = run_assistant_workflow(payload.message, payload.context, settings)
    return result


@router.post("/daily-plan")
async def ai_daily_plan(
    payload: DailyPlanRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    ai_rate_limiter.max_requests = settings.ai_rate_limit_per_minute
    ai_rate_limiter.check(user.user_id)
    return generate_daily_plan_draft(
        payload.plan_date.isoformat(),
        payload.natural_language_input,
        payload.existing_tasks,
        payload.existing_events,
        payload.planned_workout,
        settings,
    )


@router.post("/summarize-note")
async def ai_summarize_note(
    payload: NoteSummarizeRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    ai_rate_limiter.max_requests = settings.ai_rate_limit_per_minute
    ai_rate_limiter.check(user.user_id)
    return summarize_note_content(payload.title, payload.content, settings)


@router.post("/approvals/{approval_id}/decision")
async def decide_approval(
    approval_id: str,
    payload: ApprovalDecisionRequest,
    user: AuthenticatedUser = Depends(get_current_user),
):
    return {
        "id": approval_id,
        "status": payload.decision,
        "decision_note": payload.decision_note,
        "edited_payload": payload.edited_payload,
    }

from __future__ import annotations

import re
from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user, get_user_supabase_client
from app.schemas.models import MLAnalysisRequest
from app.services.analytics_service import compute_monthly_report

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("/monthly")
async def get_monthly_report(
    month: str = Query(..., pattern=r"^\d{4}-\d{2}$"),
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    if not re.match(r"^\d{4}-\d{2}$", month):
        raise HTTPException(status_code=400, detail="Month must be in YYYY-MM format.")

    if user.is_demo or not user.access_token or not settings.supabase_configured:
        return compute_monthly_report(month, [], [], [], [])

    client = get_user_supabase_client(user.access_token, settings)
    workouts = client.table("workout_sessions").select("*").eq("user_id", user.user_id).execute().data
    habits = client.table("fitness_habits").select("*").eq("user_id", user.user_id).execute().data
    habit_logs = client.table("habit_logs").select("*").eq("user_id", user.user_id).execute().data
    tasks = client.table("tasks").select("*").eq("user_id", user.user_id).execute().data
    return compute_monthly_report(month, workouts, habits, habit_logs, tasks)


@router.post("/monthly/compute")
async def compute_monthly_report_from_payload(
    month: str = Query(..., pattern=r"^\d{4}-\d{2}$"),
    payload: MLAnalysisRequest = ...,
    user: AuthenticatedUser = Depends(get_current_user),
):
    return compute_monthly_report(
        month, payload.workouts, payload.habits, payload.habit_logs, payload.tasks
    )

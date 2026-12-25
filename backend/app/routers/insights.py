from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user, get_user_supabase_client
from app.schemas.models import MLAnalysisRequest
from app.services.ml_service import analyze_user_data

router = APIRouter(prefix="/api/insights", tags=["insights"])


@router.get("")
async def get_insights(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    if user.is_demo or not user.access_token or not settings.supabase_configured:
        return analyze_user_data([], [], [], [])

    client = get_user_supabase_client(user.access_token, settings)
    tasks = client.table("tasks").select("*").eq("user_id", user.user_id).execute().data
    workouts = client.table("workout_sessions").select("*").eq("user_id", user.user_id).execute().data
    habits = client.table("fitness_habits").select("*").eq("user_id", user.user_id).execute().data
    habit_logs = client.table("habit_logs").select("*").eq("user_id", user.user_id).execute().data
    return analyze_user_data(tasks, workouts, habits, habit_logs)


@router.post("/analyze")
async def analyze_payload(
    payload: MLAnalysisRequest,
    user: AuthenticatedUser = Depends(get_current_user),
):
    return analyze_user_data(
        payload.tasks, payload.workouts, payload.habits, payload.habit_logs
    )

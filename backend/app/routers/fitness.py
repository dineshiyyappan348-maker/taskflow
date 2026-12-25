from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user, get_user_supabase_client
from app.schemas.models import HabitCreate, HabitToggleRequest, WorkoutSessionCreate

router = APIRouter(prefix="/api/fitness", tags=["fitness"])


def _client(user: AuthenticatedUser, settings: Settings):
    if user.is_demo or not user.access_token or not settings.supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase is not configured. In Demo Mode the frontend persists fitness data locally.",
        )
    return get_user_supabase_client(user.access_token, settings)


@router.get("/workouts")
async def list_workouts(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _client(user, settings)
    resp = (
        client.table("workout_sessions")
        .select("*, workout_exercises(*, exercise_sets(*))")
        .eq("user_id", user.user_id)
        .order("workout_date", desc=True)
        .execute()
    )
    return {"data": resp.data}


@router.post("/workouts", status_code=status.HTTP_201_CREATED)
async def create_workout(
    payload: WorkoutSessionCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _client(user, settings)
    base = payload.model_dump(mode="json", exclude={"exercises"})
    base["user_id"] = user.user_id
    resp = client.table("workout_sessions").insert(base).execute()
    session = resp.data[0]
    for idx, ex in enumerate(payload.exercises):
        ex_resp = client.table("workout_exercises").insert(
            {
                "workout_session_id": session["id"],
                "user_id": user.user_id,
                "name": ex.name,
                "muscle_group": ex.muscle_group,
                "notes": ex.notes,
                "position": idx,
            }
        ).execute()
        ex_row = ex_resp.data[0]
        if ex.sets:
            sets_rows = [
                {
                    "exercise_id": ex_row["id"],
                    "user_id": user.user_id,
                    **s.model_dump(),
                }
                for s in ex.sets
            ]
            client.table("exercise_sets").insert(sets_rows).execute()
    return {"data": session}


@router.delete("/workouts/{workout_id}")
async def delete_workout(
    workout_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _client(user, settings)
    client.table("workout_sessions").delete().eq("id", workout_id).eq("user_id", user.user_id).execute()
    return {"deleted": True, "id": workout_id}


@router.get("/habits")
async def list_habits(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _client(user, settings)
    habits = client.table("fitness_habits").select("*").eq("user_id", user.user_id).execute().data
    logs = client.table("habit_logs").select("*").eq("user_id", user.user_id).execute().data
    return {"habits": habits, "logs": logs}


@router.post("/habits", status_code=status.HTTP_201_CREATED)
async def create_habit(
    payload: HabitCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _client(user, settings)
    row = {**payload.model_dump(mode="json"), "user_id": user.user_id}
    resp = client.table("fitness_habits").insert(row).execute()
    return {"data": resp.data[0]}


@router.post("/habits/{habit_id}/toggle")
async def toggle_habit(
    habit_id: str,
    payload: HabitToggleRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _client(user, settings)
    row = {
        "habit_id": habit_id,
        "user_id": user.user_id,
        "log_date": payload.log_date.isoformat(),
        "completed": payload.completed,
        "notes": payload.notes,
    }
    resp = client.table("habit_logs").upsert(row, on_conflict="habit_id,log_date").execute()
    return {"data": resp.data[0] if resp.data else row}

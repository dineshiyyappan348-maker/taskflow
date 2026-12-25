from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedUser, get_current_user, get_user_supabase_client
from app.schemas.models import TaskCreate, TaskUpdate

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


def _require_supabase_client(user: AuthenticatedUser, settings: Settings):
    if user.is_demo or not user.access_token or not settings.supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Supabase is not configured. In Demo Mode the frontend persists tasks in local browser storage.",
        )
    return get_user_supabase_client(user.access_token, settings)


@router.get("")
async def list_tasks(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _require_supabase_client(user, settings)
    resp = client.table("tasks").select("*").eq("user_id", user.user_id).order("created_at", desc=True).execute()
    return {"data": resp.data}


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _require_supabase_client(user, settings)
    row = {**payload.model_dump(mode="json"), "user_id": user.user_id}
    resp = client.table("tasks").insert(row).execute()
    return {"data": resp.data[0] if resp.data else row}


@router.patch("/{task_id}")
async def update_task(
    task_id: str,
    payload: TaskUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _require_supabase_client(user, settings)
    updates = {k: v for k, v in payload.model_dump(mode="json").items() if v is not None}
    resp = (
        client.table("tasks")
        .update(updates)
        .eq("id", task_id)
        .eq("user_id", user.user_id)
        .execute()
    )
    if not resp.data:
        raise HTTPException(status_code=404, detail="Task not found.")
    return {"data": resp.data[0]}


@router.delete("/{task_id}")
async def delete_task(
    task_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    client = _require_supabase_client(user, settings)
    client.table("tasks").delete().eq("id", task_id).eq("user_id", user.user_id).execute()
    return {"deleted": True, "id": task_id}

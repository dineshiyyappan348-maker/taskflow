from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check(settings: Settings = Depends(get_settings)):
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "supabaseConfigured": settings.supabase_configured,
        "geminiConfigured": settings.gemini_configured,
        "demoMode": settings.effective_demo_mode,
    }

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from fastapi import Depends, Header, HTTPException, status
from supabase import Client, create_client

from app.core.config import Settings, get_settings


@dataclass(frozen=True)
class AuthenticatedUser:
    user_id: str
    email: str
    access_token: Optional[str] = None
    is_demo: bool = False


def get_user_supabase_client(
    token: str,
    settings: Settings,
) -> Client:
    """Create a Supabase client scoped to the caller's JWT so RLS is always enforced."""
    client = create_client(settings.supabase_url, settings.supabase_anon_key)
    client.postgrest.auth(token)
    return client


def get_optional_sqlalchemy_engine(settings: Settings):
    """Optional SQLAlchemy engine for direct PostgreSQL analytics queries when SUPABASE_DB_URL is set."""
    if not settings.supabase_db_url.strip():
        return None
    from sqlalchemy import create_engine

    return create_engine(settings.supabase_db_url, pool_pre_ping=True, future=True)


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    """Verify Supabase Bearer JWT on the backend; allow explicit demo user only when effective_demo_mode is True."""
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if not token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Empty authorization token.",
            )

        if not settings.supabase_configured:
            if settings.effective_demo_mode and token == "demo-token":
                return AuthenticatedUser(
                    user_id="00000000-0000-0000-0000-000000000001",
                    email="demo@taskflow.local",
                    access_token=None,
                    is_demo=True,
                )
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Supabase authentication is not configured on this server.",
            )

        try:
            client = create_client(settings.supabase_url, settings.supabase_anon_key)
            resp = client.auth.get_user(token)
            user = getattr(resp, "user", None)
            if not user or not getattr(user, "id", None):
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid or expired Supabase session token.",
                )
            return AuthenticatedUser(
                user_id=str(user.id),
                email=str(getattr(user, "email", "")),
                access_token=token,
                is_demo=False,
            )
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unable to verify authentication token.",
            )

    if settings.effective_demo_mode:
        return AuthenticatedUser(
            user_id="00000000-0000-0000-0000-000000000001",
            email="demo@taskflow.local",
            access_token=None,
            is_demo=True,
        )

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Missing Authorization Bearer token.",
    )

"""Verify Supabase Auth access tokens for Vidyora API requests."""

import os

import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.concurrency import run_in_threadpool

from app.core.supabase_client import ensure_auth_profile

bearer_scheme = HTTPBearer(auto_error=False)


async def require_supabase_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    project_url = (os.getenv("SUPABASE_URL") or "").rstrip("/")
    api_key = os.getenv("SUPABASE_SERVICE_KEY")
    if not project_url or not api_key:
        raise HTTPException(status_code=503, detail="Supabase authentication is not configured.")
    if credentials is None:
        raise HTTPException(status_code=401, detail="Sign in to continue.")

    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.get(
                f"{project_url}/auth/v1/user",
                headers={
                    "apikey": api_key,
                    "Authorization": f"Bearer {credentials.credentials}",
                },
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail="Could not verify your Supabase session.") from exc

    if response.status_code in (401, 403):
        raise HTTPException(status_code=401, detail="Your session has expired. Sign in again.")
    if response.is_error:
        raise HTTPException(status_code=503, detail="Supabase could not verify your session.")

    try:
        auth_user = response.json()
        auth_user_id = auth_user["id"]
        email = auth_user["email"]
    except (ValueError, KeyError, TypeError) as exc:
        raise HTTPException(status_code=401, detail="Supabase returned an invalid user session.") from exc

    metadata = auth_user.get("user_metadata") or {}
    name = metadata.get("full_name") or metadata.get("name") or ""
    grade = metadata.get("grade")
    subjects = metadata.get("subjects") or []
    academic_detail = metadata.get("academic_detail")
    profile = await run_in_threadpool(ensure_auth_profile, auth_user_id, email, name, grade, subjects, academic_detail)
    return profile

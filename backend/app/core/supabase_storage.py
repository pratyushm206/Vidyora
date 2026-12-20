"""Private Supabase Storage operations used only by the backend."""

import os
from urllib.parse import quote

import httpx


def _storage_config() -> tuple[str, str, str]:
    url = (os.getenv("SUPABASE_URL") or "").rstrip("/")
    key = os.getenv("SUPABASE_SERVICE_KEY") or ""
    bucket = os.getenv("SUPABASE_STORAGE_BUCKET") or "student-files"
    if not (url and key and bucket):
        raise RuntimeError("Supabase Storage is not configured.")
    return url, key, bucket


def upload_private_pdf(path: str, contents: bytes) -> None:
    url, key, bucket = _storage_config()
    response = httpx.post(
        f"{url}/storage/v1/object/{quote(bucket, safe='')}/{quote(path, safe='/')}" ,
        content=contents,
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/pdf",
            "x-upsert": "false",
        },
        timeout=45,
    )
    if response.is_error:
        raise RuntimeError(f"Supabase Storage upload failed (HTTP {response.status_code}).")


def download_private_pdf(path: str) -> bytes:
    url, key, bucket = _storage_config()
    response = httpx.get(
        f"{url}/storage/v1/object/{quote(bucket, safe='')}/{quote(path, safe='/')}",
        headers={"apikey": key, "Authorization": f"Bearer {key}"},
        timeout=60,
    )
    if response.is_error:
        raise RuntimeError(f"Supabase Storage download failed (HTTP {response.status_code}).")
    return response.content


def delete_private_object(path: str) -> None:
    url, key, bucket = _storage_config()
    response = httpx.request(
        "DELETE",
        f"{url}/storage/v1/object/{quote(bucket, safe='')}",
        json={"prefixes": [path]},
        headers={"apikey": key, "Authorization": f"Bearer {key}"},
        timeout=20,
    )
    if response.is_error:
        raise RuntimeError(f"Supabase Storage delete failed (HTTP {response.status_code}).")

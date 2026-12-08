from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query, Response
from fastapi.responses import RedirectResponse

from app.core.config import get_settings
from app.core.security import verify_download_token
from app.services.storage import storage_service

router = APIRouter(prefix="/files", tags=["Secure Storage"])


@router.get("/download", response_model=None)
def download_signed_file(token: str = Query(..., min_length=10)) -> Response:
    file_key = verify_download_token(token)
    if not file_key:
        raise HTTPException(status_code=403, detail="Expired or invalid file download signature.")

    settings = get_settings()

    # Optional zero-bandwidth direct redirect to Neon Object Storage / S3 presigned GET URL
    if storage_service.active_backend in ("neon_s3", "cloudflare_r2") and settings.NEON_STORAGE_DIRECT_PRESIGN:
        presigned = storage_service.generate_presigned_get_url(file_key, expires_seconds=3600)
        if presigned:
            return RedirectResponse(url=presigned, status_code=307)

    # Default: stream securely from Neon Object Storage / R2 / Local Vault with strict security headers
    body_bytes, content_type, clean_filename = storage_service.get_object_payload(file_key)
    disposition_type = "inline" if content_type.startswith(("application/pdf", "image/")) else "attachment"

    return Response(
        content=body_bytes,
        media_type=content_type,
        headers={
            "Content-Disposition": f'{disposition_type}; filename="{clean_filename}"',
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=300",
        },
    )

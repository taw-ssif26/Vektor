from __future__ import annotations

import mimetypes
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse

from app.core.security import verify_download_token
from app.services.storage import storage_service

router = APIRouter(prefix="/files", tags=["Secure Storage"])


@router.get("/download")
def download_signed_file(token: str = Query(..., min_length=10)) -> FileResponse:
    file_key = verify_download_token(token)
    if not file_key:
        raise HTTPException(status_code=403, detail="Expired or invalid file download signature.")
    path = storage_service.resolve_local_path(file_key)
    guessed_mime, _ = mimetypes.guess_type(str(path))
    return FileResponse(
        path=str(path),
        media_type=guessed_mime or "application/octet-stream",
        filename=path.name.split("_", 1)[-1] if "_" in path.name else path.name,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'",
        },
    )

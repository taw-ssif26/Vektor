from __future__ import annotations

import os
import re
import uuid
from pathlib import Path
from typing import BinaryIO

import boto3
from fastapi import HTTPException, UploadFile

from app.core.config import get_settings
from app.core.security import sign_download_token

ALLOWED_RESOURCE_EXTENSIONS = {
    ".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg",
    ".zip", ".txt", ".md", ".html", ".css", ".js", ".json", ".csv",
    ".doc", ".docx", ".ppt", ".pptx", ".mp4", ".webm",
}

SAFE_FILENAME_RE = re.compile(r"[^a-zA-Z0-9._-]+")


class StorageService:
    def __init__(self) -> None:
        self.settings = get_settings()

    def _sanitize_filename(self, filename: str) -> str:
        name = os.path.basename(filename or "upload.bin")
        cleaned = SAFE_FILENAME_RE.sub("_", name)
        return cleaned[:120] or "upload.bin"

    async def save_upload(
        self,
        upload: UploadFile,
        category: str = "resources",
        allowed_extensions: set[str] | None = None,
        max_size_mb: int | None = None,
    ) -> dict[str, str | int]:
        allowed = allowed_extensions or ALLOWED_RESOURCE_EXTENSIONS
        safe_name = self._sanitize_filename(upload.filename or "file")
        ext = os.path.splitext(safe_name)[1].lower()
        if ext not in allowed:
            raise HTTPException(
                status_code=400,
                detail=f"File extension '{ext or 'none'}' is not permitted. Allowed: {', '.join(sorted(allowed))}",
            )

        limit_bytes = (max_size_mb or self.settings.MAX_UPLOAD_SIZE_MB) * 1024 * 1024
        content = await upload.read()
        if len(content) > limit_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds maximum allowed size of {max_size_mb or self.settings.MAX_UPLOAD_SIZE_MB} MB.",
            )
        if len(content) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        unique_key = f"{category}/{uuid.uuid4().hex[:12]}_{safe_name}"

        if self.settings.R2_ENABLED and self.settings.R2_ACCESS_KEY_ID:
            s3 = boto3.client(
                "s3",
                endpoint_url=f"https://{self.settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
                aws_access_key_id=self.settings.R2_ACCESS_KEY_ID,
                aws_secret_access_key=self.settings.R2_SECRET_ACCESS_KEY,
                region_name="auto",
            )
            s3.put_object(
                Bucket=self.settings.R2_BUCKET_NAME,
                Key=unique_key,
                Body=content,
                ContentType=upload.content_type or "application/octet-stream",
            )
        else:
            target = Path(self.settings.LOCAL_STORAGE_PATH) / unique_key
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)

        return {
            "file_key": unique_key,
            "filename": safe_name,
            "mime_type": upload.content_type or "application/octet-stream",
            "size_bytes": len(content),
        }

    def save_bytes(self, content: bytes, category: str, filename: str, mime_type: str = "application/pdf") -> str:
        safe_name = self._sanitize_filename(filename)
        unique_key = f"{category}/{uuid.uuid4().hex[:10]}_{safe_name}"
        if self.settings.R2_ENABLED and self.settings.R2_ACCESS_KEY_ID:
            s3 = boto3.client(
                "s3",
                endpoint_url=f"https://{self.settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
                aws_access_key_id=self.settings.R2_ACCESS_KEY_ID,
                aws_secret_access_key=self.settings.R2_SECRET_ACCESS_KEY,
                region_name="auto",
            )
            s3.put_object(Bucket=self.settings.R2_BUCKET_NAME, Key=unique_key, Body=content, ContentType=mime_type)
        else:
            target = Path(self.settings.LOCAL_STORAGE_PATH) / unique_key
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
        return unique_key

    def resolve_local_path(self, file_key: str) -> Path:
        base = Path(self.settings.LOCAL_STORAGE_PATH).resolve()
        candidate = (base / file_key).resolve()
        if not str(candidate).startswith(str(base)) or not candidate.is_file():
            raise HTTPException(status_code=404, detail="Requested file not found.")
        return candidate

    def read_bytes(self, file_key: str) -> bytes:
        if self.settings.R2_ENABLED and self.settings.R2_ACCESS_KEY_ID:
            s3 = boto3.client(
                "s3",
                endpoint_url=f"https://{self.settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
                aws_access_key_id=self.settings.R2_ACCESS_KEY_ID,
                aws_secret_access_key=self.settings.R2_SECRET_ACCESS_KEY,
                region_name="auto",
            )
            obj = s3.get_object(Bucket=self.settings.R2_BUCKET_NAME, Key=file_key)
            return obj["Body"].read()
        local_p = self.resolve_local_path(file_key)
        return local_p.read_bytes()

    def build_signed_download_url(self, file_key: str, expires_seconds: int = 3600) -> str:
        token = sign_download_token(file_key, expires_seconds=expires_seconds)
        return f"/api/v1/files/download?token={token}"


storage_service = StorageService()

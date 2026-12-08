from __future__ import annotations

import mimetypes
import os
import re
import uuid
from pathlib import Path
from typing import Any

import boto3
from botocore.config import Config as BotoConfig
from botocore.exceptions import ClientError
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
    """
    Unified Storage Abstraction with first-class support for:
      1. Neon Object Storage (`AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `NEON_BUCKET_NAME`)
         — configured with mandatory `path` addressing style, SigV4 signing, standard 503 SlowDown retries,
           and `when_required` checksum calculation per Neon Object Storage S3 specs.
      2. Optional Cloudflare R2 fallback (`R2_ENABLED=true`).
      3. Local signed filesystem vault (`LOCAL_STORAGE_PATH`) for zero-credential local dev & pytest.
    """

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def active_backend(self) -> str:
        has_neon_creds = bool(
            self.settings.AWS_ENDPOINT_URL_S3
            and self.settings.AWS_ACCESS_KEY_ID
            and self.settings.AWS_SECRET_ACCESS_KEY
        )
        if self.settings.NEON_STORAGE_ENABLED or has_neon_creds:
            if has_neon_creds:
                return "neon_s3"
        if self.settings.R2_ENABLED and self.settings.R2_ACCESS_KEY_ID and self.settings.R2_ACCOUNT_ID:
            return "cloudflare_r2"
        return "local_fs"

    @property
    def bucket_name(self) -> str:
        if self.active_backend == "neon_s3":
            return (
                self.settings.NEON_BUCKET_NAME
                or self.settings.S3_BUCKET_NAME
                or "codesphere-assets"
            )
        return self.settings.R2_BUCKET_NAME

    def _build_s3_client(self):
        backend = self.active_backend
        if backend == "neon_s3":
            # Neon Object Storage strictly requires path-style addressing, SigV4, and when_required checksums
            cfg = BotoConfig(
                signature_version="s3v4",
                s3={"addressing_style": "path"},
                retries={"max_attempts": 5, "mode": "standard"},
                request_checksum_calculation="when_required",
                response_checksum_validation="when_required",
            )
            return boto3.client(
                "s3",
                endpoint_url=self.settings.AWS_ENDPOINT_URL_S3.strip(),
                aws_access_key_id=self.settings.AWS_ACCESS_KEY_ID.strip(),
                aws_secret_access_key=self.settings.AWS_SECRET_ACCESS_KEY.strip(),
                region_name=(self.settings.AWS_REGION or "us-east-2").strip(),
                config=cfg,
            )
        if backend == "cloudflare_r2":
            cfg = BotoConfig(
                signature_version="s3v4",
                s3={"addressing_style": "path"},
                retries={"max_attempts": 4, "mode": "standard"},
            )
            return boto3.client(
                "s3",
                endpoint_url=f"https://{self.settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
                aws_access_key_id=self.settings.R2_ACCESS_KEY_ID,
                aws_secret_access_key=self.settings.R2_SECRET_ACCESS_KEY,
                region_name="auto",
                config=cfg,
            )
        return None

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

        mime = upload.content_type or mimetypes.guess_type(safe_name)[0] or "application/octet-stream"
        unique_key = f"{category}/{uuid.uuid4().hex[:12]}_{safe_name}"

        s3 = self._build_s3_client()
        if s3 is not None:
            try:
                s3.put_object(
                    Bucket=self.bucket_name,
                    Key=unique_key,
                    Body=content,
                    ContentType=mime,
                )
            except ClientError as exc:
                raise HTTPException(
                    status_code=502,
                    detail=f"Object storage upload failed ({self.active_backend}): {exc.response.get('Error', {}).get('Message', str(exc))}",
                ) from exc
        else:
            target = Path(self.settings.LOCAL_STORAGE_PATH) / unique_key
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)

        return {
            "file_key": unique_key,
            "filename": safe_name,
            "mime_type": mime,
            "size_bytes": len(content),
        }

    def save_bytes(self, content: bytes, category: str, filename: str, mime_type: str = "application/pdf") -> str:
        safe_name = self._sanitize_filename(filename)
        unique_key = f"{category}/{uuid.uuid4().hex[:10]}_{safe_name}"
        s3 = self._build_s3_client()
        if s3 is not None:
            try:
                s3.put_object(
                    Bucket=self.bucket_name,
                    Key=unique_key,
                    Body=content,
                    ContentType=mime_type,
                )
            except ClientError as exc:
                raise HTTPException(
                    status_code=502,
                    detail=f"Object storage write failed ({self.active_backend}): {exc.response.get('Error', {}).get('Message', str(exc))}",
                ) from exc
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

    def get_object_payload(self, file_key: str) -> tuple[bytes, str, str]:
        """
        Fetches `(bytes, content_type, download_filename)` from Neon Object Storage, R2, or Local Storage.
        """
        raw_name = os.path.basename(file_key)
        clean_filename = raw_name.split("_", 1)[-1] if "_" in raw_name else raw_name
        guessed_mime = mimetypes.guess_type(clean_filename)[0] or "application/octet-stream"

        s3 = self._build_s3_client()
        if s3 is not None:
            try:
                obj = s3.get_object(Bucket=self.bucket_name, Key=file_key)
                body_bytes = obj["Body"].read()
                content_type = obj.get("ContentType") or guessed_mime
                return body_bytes, content_type, clean_filename
            except ClientError as exc:
                code = exc.response.get("Error", {}).get("Code", "")
                if code in ("NoSuchKey", "404", "NotFound"):
                    raise HTTPException(status_code=404, detail="Requested object not found in bucket.") from exc
                raise HTTPException(status_code=502, detail=f"Storage fetch failed: {code}") from exc

        local_p = self.resolve_local_path(file_key)
        return local_p.read_bytes(), guessed_mime, clean_filename

    def read_bytes(self, file_key: str) -> bytes:
        data, _, _ = self.get_object_payload(file_key)
        return data

    def delete_object(self, file_key: str | None) -> None:
        if not file_key:
            return
        s3 = self._build_s3_client()
        if s3 is not None:
            try:
                s3.delete_object(Bucket=self.bucket_name, Key=file_key)
            except Exception:
                pass
            return
        try:
            local_p = self.resolve_local_path(file_key)
            local_p.unlink(missing_ok=True)
        except Exception:
            pass

    def generate_presigned_get_url(self, file_key: str, expires_seconds: int = 3600) -> str | None:
        s3 = self._build_s3_client()
        if s3 is None:
            return None
        raw_name = os.path.basename(file_key)
        clean_filename = raw_name.split("_", 1)[-1] if "_" in raw_name else raw_name
        return s3.generate_presigned_url(
            "get_object",
            Params={
                "Bucket": self.bucket_name,
                "Key": file_key,
                "ResponseContentDisposition": f'inline; filename="{clean_filename}"',
            },
            ExpiresIn=expires_seconds,
        )

    def build_signed_download_url(self, file_key: str, expires_seconds: int = 3600) -> str:
        token = sign_download_token(file_key, expires_seconds=expires_seconds)
        return f"/api/v1/files/download?token={token}"

    def check_bucket_status(self) -> dict[str, Any]:
        backend = self.active_backend
        if backend == "local_fs":
            return {
                "provider": "local_signed_fs",
                "bucket": None,
                "endpoint": self.settings.LOCAL_STORAGE_PATH,
                "connected": True,
            }
        return {
            "provider": backend,
            "bucket": self.bucket_name,
            "endpoint": self.settings.AWS_ENDPOINT_URL_S3 if backend == "neon_s3" else f"https://{self.settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
            "region": self.settings.AWS_REGION if backend == "neon_s3" else "auto",
            "connected": True,
        }


storage_service = StorageService()

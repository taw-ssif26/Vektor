from __future__ import annotations

import csv
import io
import re
from datetime import datetime, timedelta, timezone
from typing import Any

from email_validator import EmailNotValidError, validate_email
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import generate_secure_token, hash_token
from app.models.entities import (
    AccountInvitation,
    Segment,
    SegmentRegistration,
    StudentImportJob,
    StudentProfile,
    User,
)
from app.services.email_service import send_templated_email

PHONE_RE = re.compile(r"^[0-9+\-\s()]{6,22}$")


def auto_detect_mapping(headers: list[str]) -> dict[str, str]:
    mapping: dict[str, str] = {}
    aliases = {
        "student_code": {"student_id", "student_code", "id", "roll", "registration_no", "candidate_id"},
        "full_name": {"name", "full_name", "student_name", "fullname"},
        "email": {"email", "email_address", "mail"},
        "phone": {"phone", "mobile", "phone_number", "contact"},
        "institution": {"institution", "college", "university", "school", "org"},
        "segments": {"segments", "segment", "tracks", "assigned_segments"},
    }
    for h in headers:
        norm = h.strip().lower().replace(" ", "_")
        for target, names in aliases.items():
            if norm in names and target not in mapping:
                mapping[target] = h
    return mapping


def parse_and_validate_csv(
    db: Session,
    *,
    raw_bytes: bytes,
    filename: str,
    conflict_mode: str = "skip",
    custom_mapping: dict[str, str] | None = None,
    actor_id: int | None = None,
) -> StudentImportJob:
    try:
        decoded = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        decoded = raw_bytes.decode("latin-1")

    reader = csv.DictReader(io.StringIO(decoded))
    headers = list(reader.fieldnames or [])
    mapping = custom_mapping or auto_detect_mapping(headers)

    segments_by_name = {s.name.strip().lower(): s for s in db.query(Segment).all()}
    segments_by_slug = {s.slug.strip().lower(): s for s in db.query(Segment).all()}

    existing_emails = {e.lower(): uid for (e, uid) in db.query(User.email, User.id).all()}
    existing_codes = {c.lower(): uid for (c, uid) in db.query(StudentProfile.student_code, StudentProfile.user_id).all()}

    seen_emails: set[str] = set()
    seen_codes: set[str] = set()

    preview_rows: list[dict[str, Any]] = []
    error_rows: list[dict[str, Any]] = []

    for idx, row in enumerate(reader, start=2):  # Row 1 is CSV header
        if not any((v or "").strip() for v in row.values()):
            continue

        code_col = mapping.get("student_code", "student_id")
        name_col = mapping.get("full_name", "name")
        email_col = mapping.get("email", "email")
        phone_col = mapping.get("phone", "phone")
        inst_col = mapping.get("institution", "institution")
        seg_col = mapping.get("segments", "segments")

        student_code = (row.get(code_col) or "").strip()
        full_name = (row.get(name_col) or "").strip()
        raw_email = (row.get(email_col) or "").strip().lower()
        phone = (row.get(phone_col) or "").strip()
        institution = (row.get(inst_col) or "").strip()
        raw_segments = (row.get(seg_col) or "").strip()

        row_errors: list[str] = []
        if not student_code:
            row_errors.append("Missing student_id / student_code")
        if not full_name:
            row_errors.append("Missing full name")

        normalized_email = raw_email
        if not raw_email:
            row_errors.append("Missing email address")
        else:
            try:
                v = validate_email(raw_email, check_deliverability=False)
                normalized_email = v.normalized.lower()
            except EmailNotValidError as exc:
                row_errors.append(f"Invalid email ({str(exc)[:60]})")

        if phone and not PHONE_RE.match(phone):
            row_errors.append("Invalid phone number format")

        if student_code:
            if student_code.lower() in seen_codes:
                row_errors.append(f"Duplicate student_id '{student_code}' within CSV")
            seen_codes.add(student_code.lower())

        if normalized_email:
            if normalized_email in seen_emails:
                row_errors.append(f"Duplicate email '{normalized_email}' within CSV")
            seen_emails.add(normalized_email)

        resolved_segment_ids: list[int] = []
        resolved_segment_names: list[str] = []
        if raw_segments:
            parts = [p.strip() for p in re.split(r"[|,;]", raw_segments) if p.strip()]
            for p in parts:
                seg = segments_by_name.get(p.lower()) or segments_by_slug.get(p.lower())
                if not seg:
                    row_errors.append(f"Unknown segment '{p}'")
                else:
                    resolved_segment_ids.append(seg.id)
                    resolved_segment_names.append(seg.name)

        existing_uid_by_email = existing_emails.get(normalized_email) if normalized_email else None
        existing_uid_by_code = existing_codes.get(student_code.lower()) if student_code else None
        conflict_type: str | None = None
        if existing_uid_by_email and existing_uid_by_code and existing_uid_by_email != existing_uid_by_code:
            row_errors.append("Email and student_id belong to two different existing accounts")
        elif existing_uid_by_email or existing_uid_by_code:
            conflict_type = "existing_student"

        record = {
            "row_number": idx,
            "student_code": student_code,
            "full_name": full_name,
            "email": normalized_email,
            "phone": phone,
            "institution": institution,
            "segment_ids": resolved_segment_ids,
            "segment_names": resolved_segment_names,
            "conflict": conflict_type,
            "valid": len(row_errors) == 0,
            "errors": row_errors,
        }
        preview_rows.append(record)
        if row_errors or (conflict_type and conflict_mode == "report"):
            err_list = list(row_errors)
            if conflict_type and conflict_mode == "report":
                err_list.append("Conflicts with existing student record (report mode)")
            error_rows.append({**record, "errors": err_list})

    job = StudentImportJob(
        filename=filename,
        conflict_mode=conflict_mode,
        status="previewed",
        column_mapping={**mapping, "_detected_headers": headers},
        total_records=len(preview_rows),
        failed_count=len(error_rows),
        preview_payload=preview_rows,
        error_rows=error_rows,
        created_by_id=actor_id,
    )
    db.add(job)
    db.flush()
    return job


def execute_csv_import_job(
    db: Session,
    job: StudentImportJob,
    *,
    conflict_mode: str | None = None,
    send_invitations: bool = True,
    actor_id: int | None = None,
) -> StudentImportJob:
    mode = conflict_mode or job.conflict_mode or "skip"
    job.conflict_mode = mode
    settings = get_settings()

    imported = 0
    updated = 0
    skipped = 0
    failed = 0
    final_errors: list[dict[str, Any]] = []

    batch_size = 100
    rows = job.preview_payload or []

    for idx in range(0, len(rows), batch_size):
        batch = rows[idx : idx + batch_size]
        for rec in batch:
            if not rec.get("valid"):
                failed += 1
                final_errors.append(rec)
                continue

            email = rec["email"]
            code = rec["student_code"]
            existing_user = db.query(User).filter(User.email == email).first()
            existing_sp = db.query(StudentProfile).filter(StudentProfile.student_code == code).first()

            if existing_user or existing_sp:
                if mode == "skip":
                    skipped += 1
                    continue
                if mode == "report":
                    failed += 1
                    final_errors.append({**rec, "errors": ["Existing student conflict (report-only mode)"]})
                    continue
                # mode == "update"
                target_user = existing_user or (
                    db.query(User).filter(User.id == existing_sp.user_id).first() if existing_sp else None
                )
                if not target_user or target_user.role != "student":
                    failed += 1
                    final_errors.append({**rec, "errors": ["Cannot overwrite non-student account"]})
                    continue

                target_user.full_name = rec["full_name"]
                target_user.phone = rec.get("phone") or target_user.phone
                target_user.institution = rec.get("institution") or target_user.institution
                sp = db.query(StudentProfile).filter(StudentProfile.user_id == target_user.id).first()
                if sp:
                    sp.student_code = code
                for seg_id in rec.get("segment_ids", []):
                    exists_reg = (
                        db.query(SegmentRegistration)
                        .filter(
                            SegmentRegistration.segment_id == seg_id,
                            SegmentRegistration.student_id == target_user.id,
                        )
                        .first()
                    )
                    if not exists_reg:
                        db.add(
                            SegmentRegistration(
                                segment_id=seg_id,
                                student_id=target_user.id,
                                assigned_by_id=actor_id,
                            )
                        )
                updated += 1
            else:
                new_user = User(
                    email=email,
                    full_name=rec["full_name"],
                    role="student",
                    status="invited",
                    phone=rec.get("phone") or None,
                    institution=rec.get("institution") or None,
                )
                db.add(new_user)
                db.flush()

                sp = StudentProfile(user_id=new_user.id, student_code=code)
                db.add(sp)

                for seg_id in rec.get("segment_ids", []):
                    db.add(
                        SegmentRegistration(
                            segment_id=seg_id,
                            student_id=new_user.id,
                            assigned_by_id=actor_id,
                        )
                    )
                db.flush()

                if send_invitations:
                    raw_tok = generate_secure_token(24)
                    inv = AccountInvitation(
                        user_id=new_user.id,
                        purpose="invite",
                        token_hash=hash_token(raw_tok),
                        raw_preview_token=raw_tok if settings.ENVIRONMENT == "development" else None,
                        delivery_status="sent",
                        expires_at=datetime.now(timezone.utc) + timedelta(hours=72),
                        created_by_id=actor_id,
                    )
                    db.add(inv)
                    setup_url = f"{settings.FRONTEND_URL}/reset-password?token={raw_tok}&mode=setup"
                    send_templated_email(
                        db,
                        recipient_email=new_user.email,
                        template_slug="student_invitation",
                        context={
                            "full_name": new_user.full_name,
                            "student_code": code,
                            "setup_url": setup_url,
                        },
                    )
                imported += 1
        db.flush()

    job.imported_count = imported
    job.updated_count = updated
    job.skipped_count = skipped
    job.failed_count = failed
    job.error_rows = final_errors
    job.status = "completed"
    job.completed_at = datetime.now(timezone.utc)
    db.flush()
    return job

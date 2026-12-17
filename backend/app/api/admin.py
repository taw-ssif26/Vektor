from __future__ import annotations

import csv
import io
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.api.auth import is_turnstile_active
from app.api.deps import require_admin
from app.api.public import get_merged_platform_settings
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import generate_secure_token, hash_password, hash_token
from app.models.entities import (
    AccountInvitation,
    Achievement,
    Announcement,
    AuditLog,
    CertificateAward,
    CertificateTemplate,
    Contest,
    ContestParticipant,
    EmailLog,
    EmailTemplate,
    InstructorAssignment,
    InstructorProfile,
    LoginHistory,
    Notification,
    PlatformSetting,
    Question,
    Segment,
    SegmentRegistration,
    StudentAchievement,
    StudentImportJob,
    StudentProfile,
    Submission,
    Tutorial,
    TutorialProgress,
    User,
    UserSession,
)
from app.services.audit import push_notification, record_audit_log
from app.services.certificate_service import DEFAULT_LAYOUT_CONFIG, generate_certificate_pdf, render_certificate_pdf_bytes
from app.services.csv_import_service import execute_csv_import_job, parse_and_validate_csv
from app.services.email_service import DEFAULT_TEMPLATES, send_templated_email
from app.services.grading_service import compute_leaderboard, grant_achievement_by_code
from app.services.storage import storage_service
from app.utils.helpers import sanitize_csv_cell, slugify

router = APIRouter(prefix="/admin", tags=["Administration"])


# =============================================================================
# 1. ADMIN OVERVIEW DASHBOARD
# =============================================================================

@router.get("/overview")
def admin_overview(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    total_students = db.query(User).filter(User.role == "student").count()
    active_students = db.query(User).filter(User.role == "student", User.status == "active").count()
    invited_students = db.query(User).filter(User.role == "student", User.status == "invited").count()
    total_instructors = db.query(User).filter(User.role == "instructor").count()
    active_segments = db.query(Segment).filter(Segment.status == "active").count()
    total_tutorials = db.query(Tutorial).count()
    published_tutorials = db.query(Tutorial).filter(Tutorial.status == "published").count()
    total_questions = db.query(Question).count()
    total_submissions = db.query(Submission).count()
    pending_evaluations = (
        db.query(Submission)
        .filter(Submission.evaluation_status.in_(["pending_manual", "draft_evaluated", "pending"]))
        .count()
    )
    active_contests = db.query(Contest).filter(Contest.status.in_(["scheduled", "active"])).count()
    certificates_issued = db.query(CertificateAward).filter(CertificateAward.status == "issued").count()

    recent_logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(12).all()

    seg_breakdown = []
    for s in db.query(Segment).order_by(Segment.display_order.asc()).all():
        seg_breakdown.append(
            {
                "id": s.id,
                "name": s.name,
                "status": s.status,
                "accent_color": s.accent_color,
                "students_enrolled": db.query(SegmentRegistration).filter(SegmentRegistration.segment_id == s.id).count(),
                "tutorials_count": db.query(Tutorial).filter(Tutorial.segment_id == s.id).count(),
            }
        )

    settings = get_settings()
    return {
        "kpis": {
            "total_students": total_students,
            "active_students": active_students,
            "invited_students": invited_students,
            "total_instructors": total_instructors,
            "active_segments": active_segments,
            "total_tutorials": total_tutorials,
            "published_tutorials": published_tutorials,
            "total_questions": total_questions,
            "total_submissions": total_submissions,
            "pending_evaluations": pending_evaluations,
            "active_contests": active_contests,
            "certificates_issued": certificates_issued,
        },
        "segment_breakdown": seg_breakdown,
        "recent_audit_logs": [
            {
                "id": lg.id,
                "actor_email": lg.actor_email,
                "action": lg.action,
                "entity_type": lg.entity_type,
                "entity_id": lg.entity_id,
                "details": lg.details,
                "created_at": lg.created_at.isoformat(),
            }
            for lg in recent_logs
        ],
        "system_status": {
            "database": "healthy",
            "database_engine": "sqlite" if settings.DATABASE_URL.startswith("sqlite") else "postgresql",
            "email_provider": "brevo_live" if settings.BREVO_ENABLED else "simulated_queue",
            "brevo_configured": settings.BREVO_ENABLED,
            "object_storage": storage_service.active_backend,
            "storage_bucket": storage_service.bucket_name if storage_service.active_backend != "local_fs" else None,
            "neon_storage_configured": storage_service.active_backend == "neon_s3",
            "r2_configured": storage_service.active_backend == "cloudflare_r2",
            "turnstile_protection": is_turnstile_active(),
        },
    }


# =============================================================================
# 2. STUDENT PROVISIONING, ACCOUNT MANAGEMENT & INVITATIONS
# =============================================================================

class CreateStudentRequest(BaseModel):
    student_code: str = Field(..., min_length=2, max_length=64)
    full_name: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    phone: str | None = None
    institution: str | None = None
    department: str | None = None
    batch_year: str | None = None
    initial_password: str | None = None
    segment_ids: list[int] = Field(default_factory=list)
    send_invitation: bool = True


@router.get("/students")
def list_students(
    search: str | None = None,
    status_filter: str | None = None,
    segment_id: int | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    q = (
        db.query(User, StudentProfile)
        .join(StudentProfile, StudentProfile.user_id == User.id)
        .filter(User.role == "student")
    )
    if search:
        term = f"%{search.strip()}%"
        q = q.filter(
            (User.full_name.ilike(term))
            | (User.email.ilike(term))
            | (StudentProfile.student_code.ilike(term))
            | (User.institution.ilike(term))
        )
    if status_filter:
        q = q.filter(User.status == status_filter)
    if segment_id:
        enrolled_ids = [
            r.student_id
            for r in db.query(SegmentRegistration).filter(SegmentRegistration.segment_id == segment_id).all()
        ]
        q = q.filter(User.id.in_(enrolled_ids if enrolled_ids else [-1]))

    total = q.count()
    rows = q.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    user_ids = [u.id for u, _ in rows]
    regs = (
        db.query(SegmentRegistration, Segment)
        .join(Segment, SegmentRegistration.segment_id == Segment.id)
        .filter(SegmentRegistration.student_id.in_(user_ids if user_ids else [-1]))
        .all()
    )
    segs_by_stu: dict[int, list[dict[str, Any]]] = {}
    for r, seg in regs:
        segs_by_stu.setdefault(r.student_id, []).append({"id": seg.id, "name": seg.name, "status": r.status})

    invs = (
        db.query(AccountInvitation)
        .filter(AccountInvitation.user_id.in_(user_ids if user_ids else [-1]))
        .order_by(AccountInvitation.created_at.desc())
        .all()
    )
    inv_by_stu: dict[int, AccountInvitation] = {}
    for inv in invs:
        if inv.user_id not in inv_by_stu:
            inv_by_stu[inv.user_id] = inv

    items = []
    for u, sp in rows:
        inv = inv_by_stu.get(u.id)
        items.append(
            {
                "id": u.id,
                "student_code": sp.student_code,
                "full_name": u.full_name,
                "email": u.email,
                "phone": u.phone,
                "institution": u.institution,
                "department": sp.department,
                "batch_year": sp.batch_year,
                "status": u.status,
                "manual_score_adjustment": sp.manual_score_adjustment,
                "bonus_points": sp.bonus_points,
                "first_login_at": u.first_login_at.isoformat() if u.first_login_at else None,
                "last_login_at": u.last_login_at.isoformat() if u.last_login_at else None,
                "created_at": u.created_at.isoformat(),
                "segments": segs_by_stu.get(u.id, []),
                "invitation": (
                    {
                        "delivery_status": inv.delivery_status,
                        "expires_at": inv.expires_at.isoformat(),
                        "accepted_at": inv.accepted_at.isoformat() if inv.accepted_at else None,
                        "dev_setup_token": inv.raw_preview_token,
                    }
                    if inv
                    else None
                ),
            }
        )

    return {"total": total, "page": page, "page_size": page_size, "items": items}


@router.post("/students")
def create_student_account(
    body: CreateStudentRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    settings = get_settings()
    email = body.email.lower().strip()
    code = body.student_code.strip()

    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="Email address is already in use.")
    if db.query(StudentProfile).filter(StudentProfile.student_code == code).first():
        raise HTTPException(status_code=409, detail="Student ID is already registered.")

    pw_hash = hash_password(body.initial_password) if body.initial_password else None
    user = User(
        email=email,
        full_name=body.full_name.strip(),
        password_hash=pw_hash,
        role="student",
        status="active" if pw_hash else "invited",
        phone=body.phone,
        institution=body.institution,
    )
    db.add(user)
    db.flush()

    sp = StudentProfile(
        user_id=user.id,
        student_code=code,
        department=body.department,
        batch_year=body.batch_year,
    )
    db.add(sp)

    for seg_id in set(body.segment_ids):
        seg = db.query(Segment).filter(Segment.id == seg_id).first()
        if seg:
            db.add(SegmentRegistration(segment_id=seg.id, student_id=user.id, assigned_by_id=admin.id))

    setup_token = None
    if body.send_invitation:
        raw_tok = generate_secure_token(24)
        setup_token = raw_tok
        inv = AccountInvitation(
            user_id=user.id,
            purpose="invite",
            token_hash=hash_token(raw_tok),
            raw_preview_token=raw_tok if settings.ENVIRONMENT == "development" else None,
            delivery_status="sent",
            expires_at=datetime.now(timezone.utc) + timedelta(hours=72),
            created_by_id=admin.id,
        )
        db.add(inv)
        send_templated_email(
            db,
            recipient_email=user.email,
            template_slug="student_invitation",
            context={
                "full_name": user.full_name,
                "student_code": code,
                "setup_url": f"{settings.FRONTEND_URL}/reset-password?token={raw_tok}&mode=setup",
            },
        )

    record_audit_log(
        db,
        actor=admin,
        action="student_created",
        entity_type="user",
        entity_id=user.id,
        details={"student_code": code, "email": email, "segments": body.segment_ids},
    )
    db.commit()
    return {
        "id": user.id,
        "student_code": code,
        "email": user.email,
        "status": user.status,
        "setup_token": setup_token if settings.ENVIRONMENT == "development" else None,
    }


class UpdateStudentAdminRequest(BaseModel):
    student_code: str | None = None
    email: EmailStr | None = None
    full_name: str | None = None
    phone: str | None = None
    institution: str | None = None
    department: str | None = None
    batch_year: str | None = None
    status: str | None = None  # active | suspended | deactivated | invited
    segment_ids: list[int] | None = None
    manual_score_adjustment: float | None = None
    adjustment_reason: str | None = None
    new_password: str | None = None


@router.patch("/students/{student_id}")
def update_student_account(
    student_id: int,
    body: UpdateStudentAdminRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    u = db.query(User).filter(User.id == student_id, User.role == "student").first()
    if not u:
        raise HTTPException(status_code=404, detail="Student not found.")
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == u.id).first()

    changes: dict[str, Any] = {}
    if body.email is not None:
        new_email = body.email.lower().strip()
        if new_email != u.email:
            if db.query(User).filter(User.email == new_email, User.id != u.id).first():
                raise HTTPException(status_code=409, detail="Email is already used by another account.")
            u.email = new_email
            changes["email"] = new_email
    if body.student_code is not None and sp:
        new_code = body.student_code.strip()
        if new_code and new_code != sp.student_code:
            if db.query(StudentProfile).filter(StudentProfile.student_code == new_code, StudentProfile.user_id != u.id).first():
                raise HTTPException(status_code=409, detail="Student ID is already used by another student.")
            sp.student_code = new_code
            changes["student_code"] = new_code
    if body.full_name is not None:
        u.full_name = body.full_name.strip()
        changes["full_name"] = u.full_name
    if body.phone is not None:
        u.phone = body.phone.strip() or None
    if body.institution is not None:
        u.institution = body.institution.strip() or None
    if body.department is not None and sp:
        sp.department = body.department.strip() or None
    if body.batch_year is not None and sp:
        sp.batch_year = body.batch_year.strip() or None
    if body.status is not None and body.status in ("active", "suspended", "deactivated", "invited"):
        old_status = u.status
        u.status = body.status
        changes["status"] = f"{old_status} -> {body.status}"
        if body.status in ("suspended", "deactivated"):
            db.query(UserSession).filter(UserSession.user_id == u.id, UserSession.revoked_at.is_(None)).update(
                {"revoked_at": datetime.now(timezone.utc)}
            )
            record_audit_log(
                db, actor=admin, action=f"account_{body.status}", entity_type="user", entity_id=u.id, details=changes
            )

    if body.new_password:
        u.password_hash = hash_password(body.new_password)
        if u.status == "invited":
            u.status = "active"
        changes["password_reset_manual"] = True

    if body.manual_score_adjustment is not None and sp:
        prev_adj = sp.manual_score_adjustment
        sp.manual_score_adjustment = body.manual_score_adjustment
        record_audit_log(
            db,
            actor=admin,
            action="manual_score_adjustment",
            entity_type="student_profile",
            entity_id=u.id,
            details={
                "previous": prev_adj,
                "new": body.manual_score_adjustment,
                "reason": body.adjustment_reason or "Admin override",
            },
        )

    if body.segment_ids is not None:
        desired = set(body.segment_ids)
        current_regs = db.query(SegmentRegistration).filter(SegmentRegistration.student_id == u.id).all()
        current_ids = {r.segment_id for r in current_regs}
        for r in current_regs:
            if r.segment_id not in desired:
                db.delete(r)
        for sid in desired - current_ids:
            if db.query(Segment).filter(Segment.id == sid).first():
                db.add(SegmentRegistration(segment_id=sid, student_id=u.id, assigned_by_id=admin.id))
        changes["segment_ids"] = list(desired)

    record_audit_log(db, actor=admin, action="student_updated", entity_type="user", entity_id=u.id, details=changes)
    db.commit()
    return {"status": "updated", "id": u.id}


@router.post("/students/{student_id}/revoke-sessions")
def admin_revoke_user_sessions(
    student_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    count = (
        db.query(UserSession)
        .filter(UserSession.user_id == student_id, UserSession.revoked_at.is_(None))
        .update({"revoked_at": datetime.now(timezone.utc)})
    )
    record_audit_log(
        db, actor=admin, action="sessions_revoked", entity_type="user", entity_id=student_id, details={"count": count}
    )
    db.commit()
    return {"revoked_sessions": count}


@router.delete("/students/{student_id}")
def delete_student_account(
    student_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    u = db.query(User).filter(User.id == student_id, User.role == "student").first()
    if not u:
        raise HTTPException(status_code=404, detail="Student not found.")
    email = u.email
    db.query(CertificateAward).filter(CertificateAward.student_id == u.id).delete()
    db.delete(u)
    record_audit_log(db, actor=admin, action="student_deleted", entity_type="user", entity_id=student_id, details={"email": email})
    db.commit()
    return {"status": "deleted"}


class BulkStudentActionRequest(BaseModel):
    student_ids: list[int]
    action: str  # assign_segment | remove_segment | send_invitations | suspend | activate
    segment_id: int | None = None


@router.post("/students/bulk-action")
def bulk_student_action(
    body: BulkStudentActionRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    settings = get_settings()
    affected = 0
    for sid in set(body.student_ids):
        u = db.query(User).filter(User.id == sid, User.role == "student").first()
        if not u:
            continue
        if body.action == "assign_segment" and body.segment_id:
            exists = (
                db.query(SegmentRegistration)
                .filter(SegmentRegistration.segment_id == body.segment_id, SegmentRegistration.student_id == u.id)
                .first()
            )
            if not exists:
                db.add(SegmentRegistration(segment_id=body.segment_id, student_id=u.id, assigned_by_id=admin.id))
                affected += 1
        elif body.action == "remove_segment" and body.segment_id:
            deleted = (
                db.query(SegmentRegistration)
                .filter(SegmentRegistration.segment_id == body.segment_id, SegmentRegistration.student_id == u.id)
                .delete()
            )
            affected += deleted
        elif body.action == "suspend":
            u.status = "suspended"
            db.query(UserSession).filter(UserSession.user_id == u.id, UserSession.revoked_at.is_(None)).update(
                {"revoked_at": datetime.now(timezone.utc)}
            )
            affected += 1
        elif body.action == "activate":
            u.status = "active"
            affected += 1
        elif body.action == "send_invitations":
            sp = db.query(StudentProfile).filter(StudentProfile.user_id == u.id).first()
            raw_tok = generate_secure_token(24)
            db.add(
                AccountInvitation(
                    user_id=u.id,
                    purpose="invite",
                    token_hash=hash_token(raw_tok),
                    raw_preview_token=raw_tok if settings.ENVIRONMENT == "development" else None,
                    delivery_status="sent",
                    expires_at=datetime.now(timezone.utc) + timedelta(hours=72),
                    created_by_id=admin.id,
                )
            )
            send_templated_email(
                db,
                recipient_email=u.email,
                template_slug="student_invitation",
                context={
                    "full_name": u.full_name,
                    "student_code": sp.student_code if sp else f"ST-{u.id}",
                    "setup_url": f"{settings.FRONTEND_URL}/reset-password?token={raw_tok}&mode=setup",
                },
            )
            affected += 1

    record_audit_log(
        db,
        actor=admin,
        action=f"bulk_student_{body.action}",
        entity_type="user",
        details={"affected": affected, "segment_id": body.segment_id},
    )
    db.commit()
    return {"affected": affected}


# =============================================================================
# 3. CSV BULK IMPORT WORKFLOW
# =============================================================================

@router.post("/imports/preview")
async def preview_student_csv_import(
    file: UploadFile = File(...),
    conflict_mode: str = Form("skip"),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded CSV file is empty.")
    job = parse_and_validate_csv(
        db,
        raw_bytes=raw_bytes,
        filename=file.filename or "students.csv",
        conflict_mode=conflict_mode,
        actor_id=admin.id,
    )
    db.commit()
    db.refresh(job)
    return {
        "job_id": job.id,
        "filename": job.filename,
        "conflict_mode": job.conflict_mode,
        "column_mapping": job.column_mapping,
        "total_records": job.total_records,
        "valid_records": sum(1 for r in job.preview_payload if r.get("valid")),
        "invalid_records": len(job.error_rows),
        "preview_rows": job.preview_payload[:100],
        "error_rows": job.error_rows[:100],
    }


class ConfirmImportRequest(BaseModel):
    conflict_mode: str = "skip"  # skip | update | report
    send_invitations: bool = True


@router.post("/imports/{job_id}/confirm")
def confirm_student_csv_import(
    job_id: int,
    body: ConfirmImportRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    job = db.query(StudentImportJob).filter(StudentImportJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Import job not found.")
    if job.status == "completed":
        raise HTTPException(status_code=400, detail="This import job has already been executed.")

    execute_csv_import_job(
        db,
        job,
        conflict_mode=body.conflict_mode,
        send_invitations=body.send_invitations,
        actor_id=admin.id,
    )
    record_audit_log(
        db,
        actor=admin,
        action="csv_student_import_completed",
        entity_type="student_import_job",
        entity_id=job.id,
        details={
            "total": job.total_records,
            "imported": job.imported_count,
            "updated": job.updated_count,
            "skipped": job.skipped_count,
            "failed": job.failed_count,
        },
    )
    db.commit()
    return {
        "job_id": job.id,
        "status": job.status,
        "total_records": job.total_records,
        "imported_count": job.imported_count,
        "updated_count": job.updated_count,
        "skipped_count": job.skipped_count,
        "failed_count": job.failed_count,
        "error_rows": job.error_rows,
    }


@router.get("/imports")
def list_import_jobs(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    jobs = db.query(StudentImportJob).order_by(StudentImportJob.created_at.desc()).limit(25).all()
    return [
        {
            "id": j.id,
            "filename": j.filename,
            "status": j.status,
            "conflict_mode": j.conflict_mode,
            "total_records": j.total_records,
            "imported_count": j.imported_count,
            "updated_count": j.updated_count,
            "skipped_count": j.skipped_count,
            "failed_count": j.failed_count,
            "created_at": j.created_at.isoformat(),
        }
        for j in jobs
    ]


@router.get("/imports/{job_id}/errors.csv")
def download_import_error_report(
    job_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    job = db.query(StudentImportJob).filter(StudentImportJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Import job not found.")

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["row_number", "student_code", "full_name", "email", "errors"])
    for err in job.error_rows or []:
        writer.writerow(
            [
                err.get("row_number"),
                sanitize_csv_cell(err.get("student_code")),
                sanitize_csv_cell(err.get("full_name")),
                sanitize_csv_cell(err.get("email")),
                sanitize_csv_cell("; ".join(err.get("errors", []))),
            ]
        )
    return Response(
        content=buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="import_job_{job.id}_errors.csv"'},
    )


# =============================================================================
# 4. STAFF / INSTRUCTOR & ROLE PERMISSION MANAGEMENT
# =============================================================================

class CreateStaffRequest(BaseModel):
    full_name: str = Field(..., min_length=2)
    email: EmailStr
    role: str = "instructor"  # instructor | admin
    password: str = Field(..., min_length=8)
    title: str = "Senior Instructor"
    specialization: str = "Web Engineering"
    can_award_certificates: bool = True
    can_manage_contests: bool = False
    segment_ids: list[int] = Field(default_factory=list)
    permissions: list[str] = Field(default_factory=list)


@router.get("/staff")
def list_staff_accounts(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    users = db.query(User).filter(User.role.in_(["instructor", "admin"])).order_by(User.role, User.full_name).all()
    out = []
    for u in users:
        ip = db.query(InstructorProfile).filter(InstructorProfile.user_id == u.id).first()
        assigns = (
            db.query(Segment)
            .join(InstructorAssignment, InstructorAssignment.segment_id == Segment.id)
            .filter(InstructorAssignment.instructor_id == u.id)
            .all()
        )
        out.append(
            {
                "id": u.id,
                "full_name": u.full_name,
                "email": u.email,
                "role": u.role,
                "status": u.status,
                "permissions": u.permissions or [],
                "title": ip.title if ip else ("Platform Administrator" if u.role == "admin" else ""),
                "specialization": ip.specialization if ip else "",
                "can_award_certificates": ip.can_award_certificates if ip else True,
                "can_manage_contests": ip.can_manage_contests if ip else True,
                "assigned_segments": [{"id": s.id, "name": s.name} for s in assigns],
                "last_login_at": u.last_login_at.isoformat() if u.last_login_at else None,
            }
        )
    return out


@router.post("/staff")
def create_staff_account(
    body: CreateStaffRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if body.role not in ("instructor", "admin"):
        raise HTTPException(status_code=400, detail="Role must be instructor or admin.")
    email = body.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="Email already registered.")

    u = User(
        email=email,
        full_name=body.full_name.strip(),
        password_hash=hash_password(body.password),
        role=body.role,
        status="active",
        permissions=body.permissions,
    )
    db.add(u)
    db.flush()

    if body.role == "instructor":
        db.add(
            InstructorProfile(
                user_id=u.id,
                title=body.title,
                specialization=body.specialization,
                can_award_certificates=body.can_award_certificates,
                can_manage_contests=body.can_manage_contests,
            )
        )
        for sid in set(body.segment_ids):
            if db.query(Segment).filter(Segment.id == sid).first():
                db.add(InstructorAssignment(segment_id=sid, instructor_id=u.id))

    record_audit_log(
        db, actor=admin, action="staff_created", entity_type="user", entity_id=u.id, details={"role": body.role, "email": email}
    )
    db.commit()
    return {"id": u.id, "email": u.email, "role": u.role}


class UpdateStaffRequest(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    role: str | None = None
    password: str | None = None
    title: str | None = None
    specialization: str | None = None
    status: str | None = None
    segment_ids: list[int] | None = None
    can_award_certificates: bool | None = None
    can_manage_contests: bool | None = None
    permissions: list[str] | None = None


@router.patch("/staff/{user_id}")
def update_staff_account(
    user_id: int,
    body: UpdateStaffRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    u = db.query(User).filter(User.id == user_id, User.role.in_(["instructor", "admin"])).first()
    if not u:
        raise HTTPException(status_code=404, detail="Staff account not found.")
    if body.full_name is not None:
        u.full_name = body.full_name.strip()
    if body.email is not None:
        new_email = body.email.lower().strip()
        if new_email != u.email:
            if db.query(User).filter(User.email == new_email, User.id != u.id).first():
                raise HTTPException(status_code=409, detail="Email is already used by another account.")
            u.email = new_email
    if body.role in ("instructor", "admin"):
        u.role = body.role
    if body.password:
        u.password_hash = hash_password(body.password)
    if body.status in ("active", "suspended", "deactivated"):
        u.status = body.status
    if body.permissions is not None:
        u.permissions = body.permissions
    ip = db.query(InstructorProfile).filter(InstructorProfile.user_id == u.id).first()
    if u.role == "instructor" and not ip:
        ip = InstructorProfile(user_id=u.id)
        db.add(ip)
        db.flush()
    if ip:
        if body.title is not None:
            ip.title = body.title
        if body.specialization is not None:
            ip.specialization = body.specialization
        if body.can_award_certificates is not None:
            ip.can_award_certificates = body.can_award_certificates
        if body.can_manage_contests is not None:
            ip.can_manage_contests = body.can_manage_contests
    if body.segment_ids is not None and u.role == "instructor":
        db.query(InstructorAssignment).filter(InstructorAssignment.instructor_id == u.id).delete()
        for sid in set(body.segment_ids):
            db.add(InstructorAssignment(segment_id=sid, instructor_id=u.id))
    record_audit_log(db, actor=admin, action="staff_updated", entity_type="user", entity_id=u.id)
    db.commit()
    return {"status": "updated"}


@router.delete("/staff/{user_id}")
def delete_staff_account(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own currently active administrator account.")
    u = db.query(User).filter(User.id == user_id, User.role.in_(["instructor", "admin"])).first()
    if not u:
        raise HTTPException(status_code=404, detail="Staff account not found.")
    email = u.email
    db.delete(u)
    record_audit_log(db, actor=admin, action="staff_deleted", entity_type="user", entity_id=user_id, details={"email": email})
    db.commit()
    return {"status": "deleted"}


# =============================================================================
# 5. SEGMENT MANAGEMENT & SAFE ADMIN PREVIEW MODE
# =============================================================================

class SegmentUpsertRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    description: str = ""
    accent_color: str = "#10b981"
    objectives: list[str] = Field(default_factory=list)
    status: str = "active"  # draft | active | archived
    visibility: str = "public"  # public | assigned_only | hidden
    start_at: datetime | None = None
    end_at: datetime | None = None
    max_capacity: int | None = None
    display_order: int = 0
    instructor_ids: list[int] = Field(default_factory=list)


@router.get("/segments")
def list_all_segments_admin(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    segs = db.query(Segment).order_by(Segment.display_order.asc(), Segment.id.asc()).all()
    out = []
    for s in segs:
        insts = (
            db.query(User)
            .join(InstructorAssignment, InstructorAssignment.instructor_id == User.id)
            .filter(InstructorAssignment.segment_id == s.id)
            .all()
        )
        out.append(
            {
                "id": s.id,
                "slug": s.slug,
                "name": s.name,
                "description": s.description,
                "accent_color": s.accent_color,
                "objectives": s.objectives or [],
                "status": s.status,
                "visibility": s.visibility,
                "start_at": s.start_at.isoformat() if s.start_at else None,
                "end_at": s.end_at.isoformat() if s.end_at else None,
                "max_capacity": s.max_capacity,
                "display_order": s.display_order,
                "instructors": [{"id": i.id, "full_name": i.full_name} for i in insts],
                "students_count": db.query(SegmentRegistration).filter(SegmentRegistration.segment_id == s.id).count(),
                "tutorials_count": db.query(Tutorial).filter(Tutorial.segment_id == s.id).count(),
            }
        )
    return out


@router.post("/segments")
def create_segment(
    body: SegmentUpsertRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if db.query(Segment).filter(Segment.name == body.name.strip()).first():
        raise HTTPException(status_code=409, detail="Segment name already exists.")
    seg = Segment(
        slug=f"{slugify(body.name)}-{uuid.uuid4().hex[:4]}",
        name=body.name.strip(),
        description=body.description,
        accent_color=body.accent_color,
        objectives=body.objectives,
        status=body.status,
        visibility=body.visibility,
        start_at=body.start_at,
        end_at=body.end_at,
        max_capacity=body.max_capacity,
        display_order=body.display_order,
    )
    db.add(seg)
    db.flush()
    for iid in set(body.instructor_ids):
        db.add(InstructorAssignment(segment_id=seg.id, instructor_id=iid))
    record_audit_log(db, actor=admin, action="segment_created", entity_type="segment", entity_id=seg.id, details={"name": seg.name})
    db.commit()
    return {"id": seg.id, "slug": seg.slug}


@router.put("/segments/{segment_id}")
def update_segment(
    segment_id: int,
    body: SegmentUpsertRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    seg = db.query(Segment).filter(Segment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Segment not found.")
    seg.name = body.name.strip()
    seg.description = body.description
    seg.accent_color = body.accent_color
    seg.objectives = body.objectives
    seg.status = body.status
    seg.visibility = body.visibility
    seg.start_at = body.start_at
    seg.end_at = body.end_at
    seg.max_capacity = body.max_capacity
    seg.display_order = body.display_order

    db.query(InstructorAssignment).filter(InstructorAssignment.segment_id == seg.id).delete()
    for iid in set(body.instructor_ids):
        db.add(InstructorAssignment(segment_id=seg.id, instructor_id=iid))

    record_audit_log(db, actor=admin, action="segment_updated", entity_type="segment", entity_id=seg.id, details={"status": seg.status})
    db.commit()
    return {"id": seg.id, "status": seg.status}


@router.delete("/segments/{segment_id}")
def delete_segment(
    segment_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    seg = db.query(Segment).filter(Segment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Segment not found.")
    name = seg.name
    db.delete(seg)
    record_audit_log(db, actor=admin, action="segment_deleted", entity_type="segment", entity_id=segment_id, details={"name": name})
    db.commit()
    return {"status": "deleted"}


@router.get("/preview/segments/{segment_id}")
def safe_admin_student_preview(
    segment_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """
    Safe Admin Student-Preview Mode: Shows exact published tutorials, videos, resources, and question prompts
    a student enrolled in this segment sees—WITHOUT impersonating any student or exposing private student submissions.
    """
    seg = db.query(Segment).filter(Segment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Segment not found.")
    tuts = (
        db.query(Tutorial)
        .filter(Tutorial.segment_id == seg.id)
        .order_by(Tutorial.display_order.asc())
        .all()
    )
    diagnostics: list[str] = []
    if seg.status != "active":
        diagnostics.append(f"Segment status is '{seg.status}' — hidden from student dashboards.")
    pub_tuts = [t for t in tuts if t.status == "published"]
    if not pub_tuts:
        diagnostics.append("Zero published tutorials in this segment.")
    for t in pub_tuts:
        if not t.videos and not t.resources and not t.questions:
            diagnostics.append(f"Tutorial '{t.title}' has no videos, resources, or questions attached.")

    return {
        "preview_mode": True,
        "segment": {
            "id": seg.id,
            "name": seg.name,
            "description": seg.description,
            "status": seg.status,
            "visibility": seg.visibility,
            "objectives": seg.objectives or [],
        },
        "diagnostics": diagnostics,
        "visible_tutorials": [
            {
                "id": t.id,
                "title": t.title,
                "summary": t.summary,
                "estimated_minutes": t.estimated_minutes,
                "videos": [{"id": v.id, "title": v.title, "youtube_video_id": v.youtube_video_id} for v in t.videos],
                "resources": [{"id": r.id, "title": r.title, "resource_type": r.resource_type} for r in t.resources],
                "questions": [
                    {"id": q.id, "title": q.title, "question_type": q.question_type, "marks": q.marks}
                    for q in t.questions
                ],
            }
            for t in pub_tuts
        ],
        "hidden_draft_tutorials": [{"id": t.id, "title": t.title, "status": t.status} for t in tuts if t.status != "published"],
    }


# =============================================================================
# 6. GRAND CONTEST MANAGEMENT
# =============================================================================

class ContestUpsertRequest(BaseModel):
    title: str = Field(..., min_length=2)
    subtitle: str = ""
    description: str = ""
    instructions: str = ""
    rules: list[str] = Field(default_factory=list)
    is_grand_contest: bool = True
    status: str = "scheduled"  # draft | scheduled | active | paused | ended | archived
    eligibility_mode: str = "all_students"
    eligible_segment_ids: list[int] = Field(default_factory=list)
    start_at: datetime
    end_at: datetime
    duration_minutes: int = 120
    allow_late_submissions: bool = False
    results_published: bool = False
    leaderboard_visible: bool = True


@router.get("/contests")
def list_contests_admin(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    contests = db.query(Contest).order_by(Contest.start_at.desc()).all()
    return [
        {
            "id": c.id,
            "slug": c.slug,
            "title": c.title,
            "subtitle": c.subtitle,
            "description": c.description,
            "instructions": c.instructions,
            "rules": c.rules or [],
            "is_grand_contest": c.is_grand_contest,
            "status": c.status,
            "eligibility_mode": c.eligibility_mode,
            "eligible_segment_ids": c.eligible_segment_ids or [],
            "start_at": c.start_at.isoformat(),
            "end_at": c.end_at.isoformat(),
            "duration_minutes": c.duration_minutes,
            "allow_late_submissions": c.allow_late_submissions,
            "results_published": c.results_published,
            "leaderboard_visible": c.leaderboard_visible,
            "participants_count": db.query(ContestParticipant).filter(ContestParticipant.contest_id == c.id).count(),
            "questions": [
                {
                    "id": q.id,
                    "title": q.title,
                    "prompt_markdown": q.prompt_markdown,
                    "question_type": q.question_type,
                    "marks": q.marks,
                    "negative_marks": q.negative_marks,
                    "is_mandatory": q.is_mandatory,
                    "evaluation_mode": q.evaluation_mode,
                    "auto_marks_weight": q.auto_marks_weight,
                    "time_limit_seconds": q.time_limit_seconds,
                    "submission_policy": q.submission_policy,
                    "max_attempts": q.max_attempts,
                    "results_published": q.results_published,
                    "display_order": q.display_order,
                    "config": q.config or {},
                }
                for q in c.questions
            ],
        }
        for c in contests
    ]


@router.post("/contests")
def create_contest_admin(
    body: ContestUpsertRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    c = Contest(
        slug=f"{slugify(body.title)}-{uuid.uuid4().hex[:4]}",
        title=body.title.strip(),
        subtitle=body.subtitle,
        description=body.description,
        instructions=body.instructions,
        rules=body.rules,
        is_grand_contest=body.is_grand_contest,
        status=body.status,
        eligibility_mode=body.eligibility_mode,
        eligible_segment_ids=body.eligible_segment_ids,
        start_at=body.start_at,
        end_at=body.end_at,
        duration_minutes=body.duration_minutes,
        allow_late_submissions=body.allow_late_submissions,
        results_published=body.results_published,
        leaderboard_visible=body.leaderboard_visible,
        created_by_id=admin.id,
    )
    db.add(c)
    db.flush()
    record_audit_log(db, actor=admin, action="contest_created", entity_type="contest", entity_id=c.id, details={"title": c.title})
    db.commit()
    return {"id": c.id, "slug": c.slug}


@router.put("/contests/{contest_id}")
def update_contest_admin(
    contest_id: int,
    body: ContestUpsertRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    c = db.query(Contest).filter(Contest.id == contest_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Contest not found.")

    was_published = c.results_published
    c.title = body.title.strip()
    c.subtitle = body.subtitle
    c.description = body.description
    c.instructions = body.instructions
    c.rules = body.rules
    c.is_grand_contest = body.is_grand_contest
    c.status = body.status
    c.eligibility_mode = body.eligibility_mode
    c.eligible_segment_ids = body.eligible_segment_ids
    c.start_at = body.start_at
    c.end_at = body.end_at
    c.duration_minutes = body.duration_minutes
    c.allow_late_submissions = body.allow_late_submissions
    c.results_published = body.results_published
    c.leaderboard_visible = body.leaderboard_visible

    if body.results_published and not was_published:
        # Publish auto-graded contest submissions when contest results are published
        db.query(Submission).filter(
            Submission.contest_id == c.id,
            Submission.evaluation_status.in_(["auto_graded", "published"]),
        ).update({"results_published": True})

    record_audit_log(
        db,
        actor=admin,
        action="contest_updated",
        entity_type="contest",
        entity_id=c.id,
        details={"status": c.status, "results_published": c.results_published},
    )
    db.commit()
    return {"id": c.id, "status": c.status}


@router.delete("/contests/{contest_id}")
def delete_contest_admin(
    contest_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    c = db.query(Contest).filter(Contest.id == contest_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Contest not found.")
    title = c.title
    db.delete(c)
    record_audit_log(db, actor=admin, action="contest_deleted", entity_type="contest", entity_id=contest_id, details={"title": title})
    db.commit()
    return {"status": "deleted"}


# =============================================================================
# 7. CERTIFICATES, ACHIEVEMENTS, ANNOUNCEMENTS, EMAILS & PLATFORM SETTINGS
# =============================================================================

class CertificateTemplateRequest(BaseModel):
    name: str
    certificate_type: str = "segment_completion"
    title_text: str = "Certificate of Completion"
    subtitle_text: str = "Awarded to"
    body_template: str = "for successfully completing {{context_name}}."
    organization_name: str = "CodeSphere"
    signatory_name: str = "Event Director"
    signatory_title: str = "Authorized Signatory"
    accent_hex: str = "#2563EB"
    background_style: str = "codesphere_royal"
    dimensions: str = "A4_LANDSCAPE"
    layout_config: dict[str, Any] = Field(default_factory=dict)
    is_active: bool = True


def _serialize_cert_template(t: CertificateTemplate) -> dict[str, Any]:
    lc = {**DEFAULT_LAYOUT_CONFIG, **(t.layout_config or {})}
    custom_font_key = lc.get("custom_font_asset_key")
    lc["custom_font_url"] = (
        storage_service.build_signed_download_url(str(custom_font_key))
        if custom_font_key
        else None
    )
    return {
        "id": t.id,
        "name": t.name,
        "certificate_type": t.certificate_type,
        "title_text": t.title_text,
        "subtitle_text": t.subtitle_text,
        "body_template": t.body_template,
        "organization_name": t.organization_name,
        "signatory_name": t.signatory_name,
        "signatory_title": t.signatory_title,
        "accent_hex": t.accent_hex,
        "background_style": t.background_style,
        "dimensions": t.dimensions,
        "background_asset_key": t.background_asset_key,
        "background_asset_mime": t.background_asset_mime,
        "background_asset_url": storage_service.build_signed_download_url(t.background_asset_key) if t.background_asset_key else None,
        "layout_config": lc,
        "is_active": t.is_active,
    }


@router.get("/certificates")
def admin_list_certificates(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    templates = db.query(CertificateTemplate).order_by(CertificateTemplate.id.asc()).all()
    awards = (
        db.query(CertificateAward, CertificateTemplate, User, StudentProfile)
        .join(CertificateTemplate, CertificateAward.template_id == CertificateTemplate.id)
        .join(User, CertificateAward.student_id == User.id)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .order_by(CertificateAward.issued_at.desc())
        .limit(200)
        .all()
    )
    return {
        "templates": [_serialize_cert_template(t) for t in templates],
        "awards": [
            {
                "id": aw.id,
                "verification_code": aw.verification_code,
                "student_id": u.id,
                "student_name": u.full_name,
                "student_code": sp.student_code if sp else "",
                "template_id": tpl.id,
                "template_name": tpl.name,
                "context_name": aw.context_name,
                "custom_note": aw.custom_note,
                "status": aw.status,
                "revoked_reason": aw.revoked_reason,
                "issued_at": aw.issued_at.isoformat(),
                "download_url": storage_service.build_signed_download_url(aw.pdf_file_key) if aw.pdf_file_key else None,
            }
            for aw, tpl, u, sp in awards
        ],
    }


@router.post("/certificates/templates")
def create_certificate_template(
    body: CertificateTemplateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tpl = CertificateTemplate(**body.model_dump())
    db.add(tpl)
    db.commit()
    db.refresh(tpl)
    return _serialize_cert_template(tpl)


@router.put("/certificates/templates/{template_id}")
def update_certificate_template(
    template_id: int,
    body: CertificateTemplateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")
    for k, v in body.model_dump().items():
        setattr(tpl, k, v)
    record_audit_log(db, actor=admin, action="certificate_template_updated", entity_type="certificate_template", entity_id=tpl.id)
    db.commit()
    db.refresh(tpl)
    return _serialize_cert_template(tpl)


@router.delete("/certificates/templates/{template_id}")
def delete_certificate_template(
    template_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")
    in_use = db.query(CertificateAward).filter(CertificateAward.template_id == tpl.id).count()
    if in_use > 0:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot delete template because {in_use} certificates were issued with it. Toggle it inactive instead.",
        )
    db.delete(tpl)
    record_audit_log(db, actor=admin, action="certificate_template_deleted", entity_type="certificate_template", entity_id=template_id)
    db.commit()
    return {"status": "deleted"}


@router.post("/certificates/templates/{template_id}/asset")
async def upload_designer_certificate_asset(
    template_id: int,
    file: UploadFile = File(...),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """
    Uploads a designer-created PDF master certificate (`.pdf`) or high-resolution artwork (`.png`, `.jpg`, `.jpeg`, `.webp`).
    """
    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")

    saved = await storage_service.save_upload(
        file,
        category="certificate_templates",
        allowed_extensions={".pdf", ".png", ".jpg", ".jpeg", ".webp"},
        max_size_mb=25,
    )
    tpl.background_asset_key = str(saved["file_key"])
    tpl.background_asset_mime = str(saved["mime_type"])
    tpl.background_style = "custom_asset"
    record_audit_log(
        db,
        actor=admin,
        action="certificate_designer_asset_uploaded",
        entity_type="certificate_template",
        entity_id=tpl.id,
        details={"filename": saved["filename"], "mime_type": saved["mime_type"]},
    )
    db.commit()
    db.refresh(tpl)
    return _serialize_cert_template(tpl)


@router.delete("/certificates/templates/{template_id}/asset")
def remove_designer_certificate_asset(
    template_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")
    if tpl.background_asset_key:
        storage_service.delete_object(tpl.background_asset_key)
    tpl.background_asset_key = None
    tpl.background_asset_mime = None
    if tpl.background_style == "custom_asset":
        tpl.background_style = "codesphere_royal"
    db.commit()
    db.refresh(tpl)
    return _serialize_cert_template(tpl)


@router.post("/certificates/templates/{template_id}/font")
async def upload_custom_certificate_font(
    template_id: int,
    file: UploadFile = File(...),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """
    Uploads a custom TrueType (`.ttf`) font file for a certificate template and binds it into `layout_config`
    so the Admin can select `'custom'` for the Student Name, Primary Headings, or Body copy!
    """
    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")

    saved = await storage_service.save_upload(
        file,
        category="certificate_fonts",
        allowed_extensions={".ttf"},
        max_size_mb=15,
    )
    lc = dict(tpl.layout_config or {})
    if lc.get("custom_font_asset_key"):
        try:
            storage_service.delete_object(str(lc["custom_font_asset_key"]))
        except Exception:
            pass

    lc["custom_font_asset_key"] = str(saved["file_key"])
    lc["custom_font_filename"] = str(saved["filename"])
    # Automatically apply the newly uploaded font to the Student Name so the Admin sees it immediately
    lc["student_name_font"] = "custom"
    tpl.layout_config = lc
    record_audit_log(
        db,
        actor=admin,
        action="certificate_custom_font_uploaded",
        entity_type="certificate_template",
        entity_id=tpl.id,
        details={"filename": saved["filename"]},
    )
    db.commit()
    db.refresh(tpl)
    return _serialize_cert_template(tpl)


@router.delete("/certificates/templates/{template_id}/font")
def remove_custom_certificate_font(
    template_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")

    lc = dict(tpl.layout_config or {})
    if lc.get("custom_font_asset_key"):
        try:
            storage_service.delete_object(str(lc["custom_font_asset_key"]))
        except Exception:
            pass
    lc["custom_font_asset_key"] = None
    lc["custom_font_filename"] = None
    for k in ("primary_font", "student_name_font", "body_font", "mono_font"):
        if lc.get(k) == "custom":
            lc[k] = "times_italic" if k == "student_name_font" else "helvetica"
    tpl.layout_config = lc
    db.commit()
    db.refresh(tpl)
    return _serialize_cert_template(tpl)


@router.get("/certificates/templates/{template_id}/sample.pdf")
def preview_certificate_template_sample_pdf(
    template_id: int,
    sample_name: str = "Sample Participant Name",
    sample_code: str = "VK-2026-001",
    sample_context: str = "Web Engineering Curriculum",
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    """
    Generates an instant live PDF preview of the template (including designer PDF/PNG overlay coordinates)
    without writing any database award record!
    """
    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")

    dummy_user = User(email="sample@example.com", full_name=sample_name, role="student", status="active")
    dummy_award = CertificateAward(
        verification_code="VKTR-SAMPLE-PREVIEW",
        template_id=tpl.id,
        student_id=0,
        context_name=sample_context,
        custom_note="",
        status="issued",
        issued_at=datetime.now(timezone.utc),
    )
    pdf_bytes = render_certificate_pdf_bytes(dummy_award, tpl, dummy_user, student_code=sample_code)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="template_{tpl.id}_sample.pdf"'},
    )


@router.post("/certificates/templates/{template_id}/regenerate-awards")
def regenerate_issued_pdfs_for_template(
    template_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """
    When a designer uploads a brand-new PDF template later, this endpoint re-renders all already-issued
    certificates for that template with the new artwork while preserving every verification ID!
    """
    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")

    awards = (
        db.query(CertificateAward)
        .filter(CertificateAward.template_id == tpl.id, CertificateAward.status == "issued")
        .all()
    )
    regenerated = 0
    for aw in awards:
        stu = db.query(User).filter(User.id == aw.student_id).first()
        if not stu:
            continue
        sp = db.query(StudentProfile).filter(StudentProfile.user_id == stu.id).first()
        aw.pdf_file_key = generate_certificate_pdf(aw, tpl, stu, student_code=sp.student_code if sp else None)
        regenerated += 1

    record_audit_log(
        db,
        actor=admin,
        action="certificate_pdfs_regenerated",
        entity_type="certificate_template",
        entity_id=tpl.id,
        details={"regenerated_count": regenerated},
    )
    db.commit()
    return {"regenerated_count": regenerated}


@router.post("/certificates/awards/{award_id}/revoke")
def revoke_certificate_award(
    award_id: int,
    payload: dict[str, str],
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    aw = db.query(CertificateAward).filter(CertificateAward.id == award_id).first()
    if not aw:
        raise HTTPException(status_code=404, detail="Certificate award not found.")
    reason = payload.get("reason", "Revoked by administrator")
    aw.status = "revoked"
    aw.revoked_reason = reason
    record_audit_log(
        db,
        actor=admin,
        action="certificate_revoked",
        entity_type="certificate_award",
        entity_id=aw.id,
        details={"verification_code": aw.verification_code, "reason": reason},
    )
    db.commit()
    return {"status": "revoked"}


class AdminIssueCertificateRequest(BaseModel):
    student_id: int
    template_id: int
    context_name: str
    segment_id: int | None = None
    contest_id: int | None = None
    custom_note: str | None = None


@router.post("/certificates/issue")
def admin_issue_certificate(
    body: AdminIssueCertificateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    stu = db.query(User).filter(User.id == body.student_id, User.role == "student").first()
    if not stu:
        raise HTTPException(status_code=404, detail="Student not found.")
    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == body.template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")

    import secrets as _secrets
    vcode = f"VKTR-2026-{_secrets.token_hex(4).upper()}"
    aw = CertificateAward(
        verification_code=vcode,
        template_id=tpl.id,
        student_id=stu.id,
        segment_id=body.segment_id,
        contest_id=body.contest_id,
        context_name=body.context_name.strip(),
        custom_note=body.custom_note or "",
        status="issued",
        issued_by_id=admin.id,
    )
    db.add(aw)
    db.flush()
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == stu.id).first()
    aw.pdf_file_key = generate_certificate_pdf(aw, tpl, stu, student_code=sp.student_code if sp else None)

    push_notification(
        db,
        user_id=stu.id,
        title="Certificate Issued",
        message=f"You have been awarded '{tpl.name}' for {body.context_name}.",
        category="certificate",
        link_url="/student/certificates",
    )
    record_audit_log(
        db, actor=admin, action="certificate_issued", entity_type="certificate_award", entity_id=aw.id, details={"verification_code": vcode}
    )
    db.commit()
    return {
        "id": aw.id,
        "verification_code": vcode,
        "download_url": storage_service.build_signed_download_url(aw.pdf_file_key),
    }


class AdminUpdateCertificateAwardRequest(BaseModel):
    context_name: str | None = None
    custom_note: str | None = None
    template_id: int | None = None
    status: str | None = None


@router.patch("/certificates/awards/{award_id}")
def admin_update_certificate_award(
    award_id: int,
    body: AdminUpdateCertificateAwardRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    aw = db.query(CertificateAward).filter(CertificateAward.id == award_id).first()
    if not aw:
        raise HTTPException(status_code=404, detail="Certificate award not found.")
    if body.context_name is not None:
        aw.context_name = body.context_name.strip()
    if body.custom_note is not None:
        aw.custom_note = body.custom_note
    if body.template_id is not None:
        aw.template_id = body.template_id
    if body.status in ("issued", "revoked"):
        aw.status = body.status
        if body.status == "issued":
            aw.revoked_reason = None

    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == aw.template_id).first()
    stu = db.query(User).filter(User.id == aw.student_id).first()
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == aw.student_id).first()
    if tpl and stu and aw.status == "issued":
        aw.pdf_file_key = generate_certificate_pdf(aw, tpl, stu, student_code=sp.student_code if sp else None)

    record_audit_log(db, actor=admin, action="certificate_award_updated", entity_type="certificate_award", entity_id=aw.id)
    db.commit()
    return {"id": aw.id, "status": aw.status}


@router.delete("/certificates/awards/{award_id}")
def admin_delete_certificate_award(
    award_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    aw = db.query(CertificateAward).filter(CertificateAward.id == award_id).first()
    if not aw:
        raise HTTPException(status_code=404, detail="Certificate award not found.")
    db.delete(aw)
    record_audit_log(db, actor=admin, action="certificate_award_deleted", entity_type="certificate_award", entity_id=award_id)
    db.commit()
    return {"status": "deleted"}


class AchievementUpsertRequest(BaseModel):
    code: str = Field(..., min_length=2)
    title: str = Field(..., min_length=2)
    description: str
    category: str = "side_quest"  # milestone | side_quest | easter_egg | contest
    icon_name: str = "Sparkles"
    points: float = 25.0
    is_hidden: bool = False
    secret_trigger: str | None = None
    is_active: bool = True


@router.get("/achievements")
def admin_list_achievements(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    rows = db.query(Achievement).order_by(Achievement.id.asc()).all()
    return [
        {
            "id": a.id,
            "code": a.code,
            "title": a.title,
            "description": a.description,
            "category": a.category,
            "icon_name": a.icon_name,
            "points": a.points,
            "is_hidden": a.is_hidden,
            "secret_trigger": a.secret_trigger,
            "is_active": a.is_active,
            "unlocked_count": db.query(StudentAchievement).filter(StudentAchievement.achievement_id == a.id).count(),
        }
        for a in rows
    ]


@router.post("/achievements")
def admin_create_achievement(
    body: AchievementUpsertRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    code = body.code.strip().upper()
    if db.query(Achievement).filter(Achievement.code == code).first():
        raise HTTPException(status_code=409, detail="Achievement code already exists.")
    a = Achievement(
        code=code,
        title=body.title.strip(),
        description=body.description,
        category=body.category,
        icon_name=body.icon_name,
        points=body.points,
        is_hidden=body.is_hidden,
        secret_trigger=body.secret_trigger.strip() if body.secret_trigger else None,
        is_active=body.is_active,
    )
    db.add(a)
    db.commit()
    db.refresh(a)
    return {"id": a.id, "code": a.code}


@router.put("/achievements/{achievement_id}")
def admin_update_achievement(
    achievement_id: int,
    body: AchievementUpsertRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    a = db.query(Achievement).filter(Achievement.id == achievement_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Achievement not found.")
    code = body.code.strip().upper()
    if code != a.code and db.query(Achievement).filter(Achievement.code == code, Achievement.id != a.id).first():
        raise HTTPException(status_code=409, detail="Another achievement already uses that code.")
    a.code = code
    a.title = body.title.strip()
    a.description = body.description
    a.category = body.category
    a.icon_name = body.icon_name
    a.points = body.points
    a.is_hidden = body.is_hidden
    a.secret_trigger = body.secret_trigger.strip() if body.secret_trigger else None
    a.is_active = body.is_active
    record_audit_log(db, actor=admin, action="achievement_updated", entity_type="achievement", entity_id=a.id)
    db.commit()
    return {"id": a.id, "code": a.code}


@router.delete("/achievements/{achievement_id}")
def admin_delete_achievement(
    achievement_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    a = db.query(Achievement).filter(Achievement.id == achievement_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Achievement not found.")
    db.delete(a)
    record_audit_log(db, actor=admin, action="achievement_deleted", entity_type="achievement", entity_id=achievement_id)
    db.commit()
    return {"status": "deleted"}


@router.post("/achievements/{code}/grant")
def admin_grant_achievement_to_student(
    code: str,
    payload: dict[str, int],
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    student_id = payload.get("student_id")
    if not student_id:
        raise HTTPException(status_code=400, detail="student_id is required.")
    res = grant_achievement_by_code(db, student_id, code.upper(), actor_id=admin.id)
    if not res:
        raise HTTPException(status_code=404, detail="Achievement not found.")
    record_audit_log(
        db, actor=admin, action="achievement_granted", entity_type="achievement", entity_id=code, details={"student_id": student_id}
    )
    db.commit()
    return {"status": "granted"}


class AnnouncementCreateRequest(BaseModel):
    title: str = Field(..., min_length=2)
    body: str = Field(..., min_length=2)
    scope: str = "platform"  # platform | segment | contest
    segment_id: int | None = None
    contest_id: int | None = None
    priority: str = "normal"  # normal | important | urgent
    send_email: bool = False


@router.get("/announcements")
def list_announcements_admin(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    rows = db.query(Announcement).order_by(Announcement.created_at.desc()).all()
    return [
        {
            "id": a.id,
            "title": a.title,
            "body": a.body,
            "scope": a.scope,
            "segment_id": a.segment_id,
            "contest_id": a.contest_id,
            "priority": a.priority,
            "is_published": a.is_published,
            "send_email": a.send_email,
            "created_at": a.created_at.isoformat(),
        }
        for a in rows
    ]


@router.post("/announcements")
def create_announcement_admin(
    body: AnnouncementCreateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    an = Announcement(
        title=body.title.strip(),
        body=body.body.strip(),
        scope=body.scope,
        segment_id=body.segment_id,
        contest_id=body.contest_id,
        priority=body.priority,
        is_published=True,
        send_email=body.send_email,
        created_by_id=admin.id,
    )
    db.add(an)
    db.flush()

    # Dispatch in-app notifications & optional Brevo emails to target students
    if body.scope == "segment" and body.segment_id:
        target_ids = [
            r.student_id
            for r in db.query(SegmentRegistration).filter(SegmentRegistration.segment_id == body.segment_id).all()
        ]
        recipients = db.query(User).filter(User.id.in_(target_ids if target_ids else [-1])).all()
    else:
        recipients = db.query(User).filter(User.role == "student", User.status.in_(["active", "invited"])).all()

    for stu in recipients:
        push_notification(
            db,
            user_id=stu.id,
            title=an.title,
            message=an.body[:180],
            category="announcement",
            link_url="/student",
        )
        if body.send_email:
            send_templated_email(
                db,
                recipient_email=stu.email,
                template_slug="announcement",
                context={"announcement_title": an.title, "announcement_body": an.body},
            )

    record_audit_log(db, actor=admin, action="announcement_published", entity_type="announcement", entity_id=an.id)
    db.commit()
    return {"id": an.id, "recipients_notified": len(recipients)}


class AnnouncementUpdateRequest(BaseModel):
    title: str
    body: str
    scope: str = "platform"
    segment_id: int | None = None
    contest_id: int | None = None
    priority: str = "normal"
    is_published: bool = True


@router.put("/announcements/{announcement_id}")
def update_announcement_admin(
    announcement_id: int,
    body: AnnouncementUpdateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    an = db.query(Announcement).filter(Announcement.id == announcement_id).first()
    if not an:
        raise HTTPException(status_code=404, detail="Announcement not found.")
    an.title = body.title.strip()
    an.body = body.body.strip()
    an.scope = body.scope
    an.segment_id = body.segment_id
    an.contest_id = body.contest_id
    an.priority = body.priority
    an.is_published = body.is_published
    record_audit_log(db, actor=admin, action="announcement_updated", entity_type="announcement", entity_id=an.id)
    db.commit()
    return {"id": an.id, "status": "updated"}


@router.delete("/announcements/{announcement_id}")
def delete_announcement_admin(
    announcement_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    an = db.query(Announcement).filter(Announcement.id == announcement_id).first()
    if not an:
        raise HTTPException(status_code=404, detail="Announcement not found.")
    db.delete(an)
    record_audit_log(db, actor=admin, action="announcement_deleted", entity_type="announcement", entity_id=announcement_id)
    db.commit()
    return {"status": "deleted"}


@router.get("/emails")
def get_email_management_data(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    stored = {t.slug: t for t in db.query(EmailTemplate).all()}
    templates_list = []
    for slug, def_val in DEFAULT_TEMPLATES.items():
        if slug in stored:
            t = stored[slug]
            templates_list.append(
                {"slug": slug, "name": t.name, "subject_template": t.subject_template, "html_template": t.html_template}
            )
        else:
            templates_list.append(
                {"slug": slug, "name": def_val["name"], "subject_template": def_val["subject"], "html_template": def_val["html"]}
            )

    logs = db.query(EmailLog).order_by(EmailLog.created_at.desc()).limit(100).all()
    return {
        "templates": templates_list,
        "logs": [
            {
                "id": l.id,
                "recipient_email": l.recipient_email,
                "template_slug": l.template_slug,
                "subject": l.subject,
                "status": l.status,
                "error_message": l.error_message,
                "created_at": l.created_at.isoformat(),
            }
            for l in logs
        ],
    }


class EmailTemplateUpdateRequest(BaseModel):
    name: str
    subject_template: str
    html_template: str


@router.put("/emails/templates/{slug}")
def update_email_template_admin(
    slug: str,
    body: EmailTemplateUpdateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tpl = db.query(EmailTemplate).filter(EmailTemplate.slug == slug).first()
    if not tpl:
        tpl = EmailTemplate(
            slug=slug,
            name=body.name.strip(),
            subject_template=body.subject_template.strip(),
            html_template=body.html_template,
        )
        db.add(tpl)
    else:
        tpl.name = body.name.strip()
        tpl.subject_template = body.subject_template.strip()
        tpl.html_template = body.html_template
    record_audit_log(db, actor=admin, action="email_template_updated", entity_type="email_template", entity_id=slug)
    db.commit()
    return {"slug": slug, "status": "updated"}


@router.post("/emails/test")
def send_test_email(
    payload: dict[str, str],
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    to_email = payload.get("recipient_email") or admin.email
    slug = payload.get("template_slug") or "announcement"
    log = send_templated_email(
        db,
        recipient_email=to_email,
        template_slug=slug,
        context={
            "full_name": admin.full_name,
            "student_code": "TEST-001",
            "setup_url": "https://example.org/reset-password?token=test",
            "announcement_title": "Test Dispatch",
            "announcement_body": "Transactional email pipeline verification succeeded.",
            "question_title": "Sample Assessment",
            "marks_awarded": "10",
            "max_marks": "10",
            "feedback": "Great work!",
            "context_name": "HTML & CSS Architecture",
            "verification_code": "VKTR-TEST-0001",
        },
    )
    db.commit()
    return {"status": log.status, "log_id": log.id}


@router.get("/settings")
def get_admin_platform_settings(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return get_merged_platform_settings(db)


@router.put("/settings")
def update_admin_platform_settings(
    payload: dict[str, Any],
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    for k, v in payload.items():
        row = db.query(PlatformSetting).filter(PlatformSetting.key == k).first()
        if not row:
            db.add(PlatformSetting(key=k, value=v, updated_by_id=admin.id))
        else:
            row.value = v
            row.updated_by_id = admin.id

    record_audit_log(
        db, actor=admin, action="platform_settings_updated", entity_type="platform_settings", details={"keys": list(payload.keys())}
    )
    db.commit()
    return get_merged_platform_settings(db)


@router.post("/settings/developer-avatar")
async def upload_developer_avatar(
    file: UploadFile = File(...),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    saved = await storage_service.save_upload(
        file,
        category="developer_profile",
        allowed_extensions={".jpg", ".jpeg", ".png", ".webp"},
        max_size_mb=10,
    )
    current = get_merged_platform_settings(db).get("developer_profile") or {}
    old_key = current.get("avatar_file_key")
    if old_key:
        storage_service.delete_object(old_key)

    updated_dev = {
        **current,
        "avatar_file_key": str(saved["file_key"]),
        "avatar_url": storage_service.build_signed_download_url(str(saved["file_key"]), expires_seconds=86400),
    }
    row = db.query(PlatformSetting).filter(PlatformSetting.key == "developer_profile").first()
    if not row:
        db.add(PlatformSetting(key="developer_profile", value=updated_dev, updated_by_id=admin.id))
    else:
        row.value = updated_dev
        row.updated_by_id = admin.id

    record_audit_log(
        db,
        actor=admin,
        action="developer_avatar_uploaded",
        entity_type="platform_settings",
        entity_id="developer_profile",
        details={"file_key": saved["file_key"], "storage": storage_service.active_backend},
    )
    db.commit()
    return get_merged_platform_settings(db)


@router.get("/audit-logs")
def get_audit_And_security_logs(
    search: str | None = None,
    audit_page: int = Query(1, ge=1),
    audit_page_size: int = Query(15, ge=1, le=200),
    login_page: int = Query(1, ge=1),
    login_page_size: int = Query(15, ge=1, le=200),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    aq = db.query(AuditLog)
    lq = db.query(LoginHistory)
    if search and search.strip():
        term = f"%{search.strip()}%"
        aq = aq.filter(
            (AuditLog.action.ilike(term))
            | (AuditLog.actor_email.ilike(term))
            | (AuditLog.entity_type.ilike(term))
        )
        lq = lq.filter(
            (LoginHistory.email_attempted.ilike(term))
            | (LoginHistory.failure_reason.ilike(term))
            | (LoginHistory.ip_address.ilike(term))
        )

    audit_total = aq.count()
    audits = (
        aq.order_by(AuditLog.created_at.desc())
        .offset((audit_page - 1) * audit_page_size)
        .limit(audit_page_size)
        .all()
    )

    login_total = lq.count()
    logins = (
        lq.order_by(LoginHistory.created_at.desc())
        .offset((login_page - 1) * login_page_size)
        .limit(login_page_size)
        .all()
    )
    return {
        "audit_total": audit_total,
        "audit_page": audit_page,
        "audit_page_size": audit_page_size,
        "audit_logs": [
            {
                "id": a.id,
                "actor_email": a.actor_email,
                "action": a.action,
                "entity_type": a.entity_type,
                "entity_id": a.entity_id,
                "details": a.details,
                "ip_address": a.ip_address,
                "created_at": a.created_at.isoformat(),
            }
            for a in audits
        ],
        "login_total": login_total,
        "login_page": login_page,
        "login_page_size": login_page_size,
        "login_history": [
            {
                "id": l.id,
                "email_attempted": l.email_attempted,
                "success": l.success,
                "failure_reason": l.failure_reason,
                "ip_address": l.ip_address,
                "created_at": l.created_at.isoformat(),
            }
            for l in logins
        ],
    }


# =============================================================================
# 8. COMPREHENSIVE CSV DATA EXPORT SYSTEM (Section 20)
# =============================================================================

@router.get("/exports/{dataset}.csv")
def export_dataset_csv(
    dataset: str,
    segment_id: int | None = None,
    contest_id: int | None = None,
    only_never_logged_in: bool = False,
    only_pending: bool = False,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Response:
    buf = io.StringIO()
    buf.write("\ufeff")  # UTF-8 BOM for Excel compatibility
    writer = csv.writer(buf)

    if dataset == "students":
        writer.writerow(["student_code", "full_name", "email", "phone", "institution", "status", "segments", "first_login_at", "created_at"])
        q = db.query(User, StudentProfile).join(StudentProfile, StudentProfile.user_id == User.id).filter(User.role == "student")
        if only_never_logged_in:
            q = q.filter(User.first_login_at.is_(None))
        if segment_id:
            sids = [r.student_id for r in db.query(SegmentRegistration).filter(SegmentRegistration.segment_id == segment_id).all()]
            q = q.filter(User.id.in_(sids if sids else [-1]))
        for u, sp in q.order_by(StudentProfile.student_code).all():
            seg_names = [
                s.name
                for s in db.query(Segment)
                .join(SegmentRegistration, SegmentRegistration.segment_id == Segment.id)
                .filter(SegmentRegistration.student_id == u.id)
                .all()
            ]
            writer.writerow(
                [
                    sanitize_csv_cell(sp.student_code),
                    sanitize_csv_cell(u.full_name),
                    sanitize_csv_cell(u.email),
                    sanitize_csv_cell(u.phone),
                    sanitize_csv_cell(u.institution),
                    u.status,
                    sanitize_csv_cell("|".join(seg_names)),
                    u.first_login_at.isoformat() if u.first_login_at else "",
                    u.created_at.isoformat(),
                ]
            )

    elif dataset == "instructors":
        writer.writerow(["id", "full_name", "email", "title", "specialization", "status", "assigned_segments"])
        for u in db.query(User).filter(User.role == "instructor").all():
            ip = db.query(InstructorProfile).filter(InstructorProfile.user_id == u.id).first()
            seg_names = [
                s.name
                for s in db.query(Segment)
                .join(InstructorAssignment, InstructorAssignment.segment_id == Segment.id)
                .filter(InstructorAssignment.instructor_id == u.id)
                .all()
            ]
            writer.writerow(
                [
                    u.id,
                    sanitize_csv_cell(u.full_name),
                    sanitize_csv_cell(u.email),
                    sanitize_csv_cell(ip.title if ip else ""),
                    sanitize_csv_cell(ip.specialization if ip else ""),
                    u.status,
                    sanitize_csv_cell("|".join(seg_names)),
                ]
            )

    elif dataset == "segment_registrations":
        writer.writerow(["segment_name", "student_code", "student_name", "email", "status", "enrolled_at", "completed_at"])
        q = (
            db.query(SegmentRegistration, Segment, User, StudentProfile)
            .join(Segment, SegmentRegistration.segment_id == Segment.id)
            .join(User, SegmentRegistration.student_id == User.id)
            .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        )
        if segment_id:
            q = q.filter(Segment.id == segment_id)
        for r, seg, u, sp in q.all():
            writer.writerow(
                [
                    sanitize_csv_cell(seg.name),
                    sanitize_csv_cell(sp.student_code if sp else ""),
                    sanitize_csv_cell(u.full_name),
                    sanitize_csv_cell(u.email),
                    r.status,
                    r.enrolled_at.isoformat(),
                    r.completed_at.isoformat() if r.completed_at else "",
                ]
            )

    elif dataset == "tutorial_completion":
        writer.writerow(["segment", "tutorial_title", "student_code", "student_name", "status", "completion_percent", "completed_at"])
        q = (
            db.query(TutorialProgress, Tutorial, Segment, User, StudentProfile)
            .join(Tutorial, TutorialProgress.tutorial_id == Tutorial.id)
            .join(Segment, Tutorial.segment_id == Segment.id)
            .join(User, TutorialProgress.student_id == User.id)
            .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        )
        if segment_id:
            q = q.filter(Segment.id == segment_id)
        for tp, tut, seg, u, sp in q.all():
            writer.writerow(
                [
                    sanitize_csv_cell(seg.name),
                    sanitize_csv_cell(tut.title),
                    sanitize_csv_cell(sp.student_code if sp else ""),
                    sanitize_csv_cell(u.full_name),
                    tp.status,
                    tp.completion_percent,
                    tp.completed_at.isoformat() if tp.completed_at else "",
                ]
            )

    elif dataset in ("submissions", "evaluations"):
        writer.writerow(["submission_id", "student_code", "student_name", "question_title", "question_type", "version", "evaluation_status", "marks_awarded", "max_marks", "results_published", "submitted_at"])
        q = (
            db.query(Submission, Question, User, StudentProfile)
            .join(Question, Submission.question_id == Question.id)
            .join(User, Submission.student_id == User.id)
            .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        )
        if only_pending:
            q = q.filter(Submission.evaluation_status.in_(["pending", "pending_manual", "draft_evaluated"]))
        if contest_id:
            q = q.filter(Submission.contest_id == contest_id)
        for s, qu, u, sp in q.order_by(Submission.submitted_at.desc()).all():
            writer.writerow(
                [
                    s.id,
                    sanitize_csv_cell(sp.student_code if sp else ""),
                    sanitize_csv_cell(u.full_name),
                    sanitize_csv_cell(qu.title),
                    qu.question_type,
                    s.version,
                    s.evaluation_status,
                    s.marks_awarded,
                    s.max_marks,
                    s.results_published,
                    s.submitted_at.isoformat(),
                ]
            )

    elif dataset == "contest_results":
        scope = "contest" if contest_id else "overall"
        rows = compute_leaderboard(db, scope=scope, contest_id=contest_id, include_unpublished=True)
        writer.writerow(["rank", "student_code", "full_name", "institution", "contest_score", "total_score", "solved_questions", "last_submission_at"])
        for r in rows:
            writer.writerow(
                [
                    r["rank"],
                    sanitize_csv_cell(r["student_code"]),
                    sanitize_csv_cell(r["full_name"]),
                    sanitize_csv_cell(r["institution"]),
                    r["contest_score"],
                    r["total_score"],
                    r["solved_questions"],
                    r["last_submission_at"] or "",
                ]
            )

    elif dataset == "leaderboard":
        scope = "segment" if segment_id else ("contest" if contest_id else "overall")
        rows = compute_leaderboard(db, scope=scope, segment_id=segment_id, contest_id=contest_id, include_unpublished=False)
        writer.writerow(["rank", "student_code", "full_name", "institution", "practice_score", "contest_score", "achievement_points", "manual_adjustment", "total_score", "solved_questions"])
        for r in rows:
            writer.writerow(
                [
                    r["rank"],
                    sanitize_csv_cell(r["student_code"]),
                    sanitize_csv_cell(r["full_name"]),
                    sanitize_csv_cell(r["institution"]),
                    r["practice_score"],
                    r["contest_score"],
                    r["achievement_points"],
                    r["manual_adjustment"],
                    r["total_score"],
                    r["solved_questions"],
                ]
            )

    elif dataset == "certificates":
        writer.writerow(["verification_code", "student_code", "student_name", "template_name", "context_name", "status", "issued_at"])
        rows = (
            db.query(CertificateAward, CertificateTemplate, User, StudentProfile)
            .join(CertificateTemplate, CertificateAward.template_id == CertificateTemplate.id)
            .join(User, CertificateAward.student_id == User.id)
            .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
            .all()
        )
        for aw, tpl, u, sp in rows:
            writer.writerow(
                [
                    aw.verification_code,
                    sanitize_csv_cell(sp.student_code if sp else ""),
                    sanitize_csv_cell(u.full_name),
                    sanitize_csv_cell(tpl.name),
                    sanitize_csv_cell(aw.context_name),
                    aw.status,
                    aw.issued_at.isoformat(),
                ]
            )

    elif dataset == "achievements":
        writer.writerow(["student_code", "student_name", "achievement_code", "achievement_title", "category", "points", "earned_at"])
        rows = (
            db.query(StudentAchievement, Achievement, User, StudentProfile)
            .join(Achievement, StudentAchievement.achievement_id == Achievement.id)
            .join(User, StudentAchievement.student_id == User.id)
            .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
            .all()
        )
        for sa, ach, u, sp in rows:
            writer.writerow(
                [
                    sanitize_csv_cell(sp.student_code if sp else ""),
                    sanitize_csv_cell(u.full_name),
                    ach.code,
                    sanitize_csv_cell(ach.title),
                    ach.category,
                    ach.points,
                    sa.earned_at.isoformat(),
                ]
            )
    else:
        raise HTTPException(status_code=400, detail=f"Unknown export dataset '{dataset}'.")

    record_audit_log(db, actor=admin, action="csv_exported", entity_type="export", entity_id=dataset)
    db.commit()

    return Response(
        content=buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="vektor_{dataset}_export.csv"'},
    )

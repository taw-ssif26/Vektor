from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_session, get_current_user
from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import (
    generate_secure_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models.entities import (
    AccountInvitation,
    InstructorProfile,
    LoginHistory,
    Notification,
    StudentProfile,
    User,
    UserSession,
)
from app.services.audit import record_audit_log
from app.services.email_service import send_templated_email

router = APIRouter(prefix="/auth", tags=["Authentication"])


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, description="Email address or Student ID")
    password: str = Field(..., min_length=1)
    turnstile_token: str | None = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = None
    phone: str | None = None
    institution: str | None = None
    bio: str | None = None


def serialize_user(db: Session, user: User) -> dict[str, Any]:
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first() if user.role == "student" else None
    ip = (
        db.query(InstructorProfile).filter(InstructorProfile.user_id == user.id).first()
        if user.role == "instructor"
        else None
    )
    unread_count = (
        db.query(Notification)
        .filter(Notification.user_id == user.id, Notification.is_read == False)  # noqa: E712
        .count()
    )
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "status": user.status,
        "avatar_url": user.avatar_url,
        "phone": user.phone,
        "institution": user.institution,
        "permissions": user.permissions or [],
        "first_login_at": user.first_login_at.isoformat() if user.first_login_at else None,
        "last_login_at": user.last_login_at.isoformat() if user.last_login_at else None,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "unread_notifications": unread_count,
        "student_profile": (
            {
                "student_code": sp.student_code,
                "department": sp.department,
                "batch_year": sp.batch_year,
                "bio": sp.bio,
                "bonus_points": sp.bonus_points,
                "manual_score_adjustment": sp.manual_score_adjustment,
            }
            if sp
            else None
        ),
        "instructor_profile": (
            {
                "title": ip.title,
                "specialization": ip.specialization,
                "bio": ip.bio,
                "can_award_certificates": ip.can_award_certificates,
                "can_manage_contests": ip.can_manage_contests,
            }
            if ip
            else None
        ),
    }


def _get_effective_turnstile_site_key() -> str:
    settings = get_settings()
    return (
        settings.TURNSTILE_SITE_KEY.strip()
        or __import__("os").environ.get("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "").strip()
    )


def is_turnstile_active() -> bool:
    settings = get_settings()
    return bool(
        settings.TURNSTILE_ENABLED
        and settings.TURNSTILE_SECRET_KEY.strip()
        and _get_effective_turnstile_site_key()
    )


def _verify_turnstile_if_enabled(token: str | None, remote_ip: str | None) -> None:
    settings = get_settings()
    if not is_turnstile_active():
        return
    if not token:
        raise HTTPException(status_code=400, detail="Cloudflare Turnstile verification token is required.")
    resp = httpx.post(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        data={"secret": settings.TURNSTILE_SECRET_KEY.strip(), "response": token, "remoteip": remote_ip or ""},
        timeout=8.0,
    )
    if resp.status_code != 200 or not resp.json().get("success"):
        raise HTTPException(status_code=400, detail="Bot verification failed.")


@router.get("/config")
def get_auth_public_config() -> dict[str, Any]:
    active = is_turnstile_active()
    return {
        "turnstile_enabled": active,
        "turnstile_site_key": _get_effective_turnstile_site_key() if active else "",
    }


@router.post("/register")
def block_public_registration() -> None:
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Public student registration is disabled. All participant accounts are provisioned by administrators.",
    )


@router.post("/login")
def login(
    body: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    settings = get_settings()
    client_ip = request.client.host if request.client else None
    ua = request.headers.get("user-agent", "")[:500]

    # Simple DB-backed brute-force protection: max 10 failed attempts in last 5 minutes from IP/identifier
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=5)
    recent_failures = (
        db.query(LoginHistory)
        .filter(
            LoginHistory.email_attempted == body.identifier.strip().lower(),
            LoginHistory.success == False,  # noqa: E712
            LoginHistory.created_at >= cutoff,
        )
        .count()
    )
    if recent_failures >= 10:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please wait 5 minutes before retrying.",
        )

    _verify_turnstile_if_enabled(body.turnstile_token, client_ip)

    ident = body.identifier.strip()
    user = db.query(User).filter(User.email == ident.lower()).first()
    if not user:
        sp = db.query(StudentProfile).filter(StudentProfile.student_code == ident).first()
        if sp:
            user = db.query(User).filter(User.id == sp.user_id).first()

    if not user or not user.password_hash or not verify_password(body.password, user.password_hash):
        db.add(
            LoginHistory(
                user_id=user.id if user else None,
                email_attempted=ident.lower(),
                success=False,
                failure_reason="invalid_credentials",
                ip_address=client_ip,
                user_agent=ua,
            )
        )
        db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials.")

    if user.status in ("suspended", "deactivated"):
        db.add(
            LoginHistory(
                user_id=user.id,
                email_attempted=user.email,
                success=False,
                failure_reason=f"account_{user.status}",
                ip_address=client_ip,
                user_agent=ua,
            )
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Account is {user.status}. Please contact event administration.",
        )

    now = datetime.now(timezone.utc)
    if user.status == "invited":
        user.status = "active"
    if not user.first_login_at:
        user.first_login_at = now
    user.last_login_at = now

    raw_session_token = generate_secure_token(32)
    csrf_token = generate_secure_token(24)
    expires_at = now + timedelta(hours=settings.SESSION_EXPIRE_HOURS)

    sess = UserSession(
        user_id=user.id,
        token_hash=hash_token(raw_session_token),
        csrf_token=csrf_token,
        ip_address=client_ip,
        user_agent=ua,
        expires_at=expires_at,
    )
    db.add(sess)
    db.add(
        LoginHistory(
            user_id=user.id,
            email_attempted=user.email,
            success=True,
            ip_address=client_ip,
            user_agent=ua,
        )
    )
    db.commit()
    db.refresh(user)

    max_age = settings.SESSION_EXPIRE_HOURS * 3600
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=raw_session_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=max_age,
        path="/",
    )
    response.set_cookie(
        key=settings.CSRF_COOKIE_NAME,
        value=csrf_token,
        httponly=False,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=max_age,
        path="/",
    )

    return {
        "user": serialize_user(db, user),
        "csrf_token": csrf_token,
    }


@router.post("/logout")
def logout(
    response: Response,
    sess: UserSession = Depends(get_current_session),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    settings = get_settings()
    sess.revoked_at = datetime.now(timezone.utc)
    db.commit()
    response.delete_cookie(settings.SESSION_COOKIE_NAME, path="/")
    response.delete_cookie(settings.CSRF_COOKIE_NAME, path="/")
    return {"status": "logged_out"}


@router.get("/me")
def me(
    sess: UserSession = Depends(get_current_session),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return {
        "user": serialize_user(db, user),
        "csrf_token": sess.csrf_token,
    }


@router.patch("/me")
def update_my_profile(
    body: ProfileUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if body.full_name is not None and body.full_name.strip():
        user.full_name = body.full_name.strip()
    if body.phone is not None:
        user.phone = body.phone.strip() or None
    if body.institution is not None:
        user.institution = body.institution.strip() or None
    if body.bio is not None:
        if user.role == "student" and user.student_profile:
            user.student_profile.bio = body.bio.strip()
        elif user.role == "instructor" and user.instructor_profile:
            user.instructor_profile.bio = body.bio.strip()
    db.commit()
    db.refresh(user)
    return {"user": serialize_user(db, user)}


@router.post("/change-password")
def change_password(
    body: ChangePasswordRequest,
    sess: UserSession = Depends(get_current_session),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    if not user.password_hash or not verify_password(body.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    user.password_hash = hash_password(body.new_password)
    # Revoke all other sessions
    db.query(UserSession).filter(UserSession.user_id == user.id, UserSession.id != sess.id).update(
        {"revoked_at": datetime.now(timezone.utc)}
    )
    record_audit_log(db, actor=user, action="password_changed", entity_type="user", entity_id=user.id)
    db.commit()
    return {"status": "password_updated"}


@router.post("/forgot-password")
def forgot_password(
    body: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    settings = get_settings()
    user = db.query(User).filter(User.email == body.email.lower()).first()
    dev_token: str | None = None
    if user and user.status not in ("suspended", "deactivated"):
        raw_tok = generate_secure_token(24)
        inv = AccountInvitation(
            user_id=user.id,
            purpose="reset",
            token_hash=hash_token(raw_tok),
            raw_preview_token=raw_tok if settings.ENVIRONMENT == "development" else None,
            delivery_status="sent",
            expires_at=datetime.now(timezone.utc) + timedelta(hours=2),
        )
        db.add(inv)
        setup_url = f"{settings.FRONTEND_URL}/reset-password?token={raw_tok}&mode=reset"
        send_templated_email(
            db,
            recipient_email=user.email,
            template_slug="password_reset",
            context={"full_name": user.full_name, "setup_url": setup_url},
        )
        db.commit()
        if settings.ENVIRONMENT == "development":
            dev_token = raw_tok

    return {
        "message": "If an active account matches that email address, a password reset link has been dispatched.",
        "dev_reset_token": dev_token,
    }


@router.post("/reset-password")
def reset_or_setup_password(
    body: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    inv = (
        db.query(AccountInvitation)
        .filter(AccountInvitation.token_hash == hash_token(body.token.strip()))
        .first()
    )
    if not inv or inv.accepted_at is not None:
        raise HTTPException(status_code=400, detail="Invalid or already-used setup/reset token.")

    exp = inv.expires_at if inv.expires_at.tzinfo else inv.expires_at.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="This password setup link has expired.")

    user = db.query(User).filter(User.id == inv.user_id).first()
    if not user or user.status in ("suspended", "deactivated"):
        raise HTTPException(status_code=403, detail="Account unavailable.")

    now = datetime.now(timezone.utc)
    user.password_hash = hash_password(body.new_password)
    if user.status == "invited":
        user.status = "active"
    if not user.first_login_at:
        user.first_login_at = now

    inv.accepted_at = now
    inv.delivery_status = "accepted"
    inv.raw_preview_token = None

    record_audit_log(
        db,
        actor=user,
        action=f"password_{inv.purpose}_completed",
        entity_type="user",
        entity_id=user.id,
    )
    db.commit()
    return {"status": "password_set", "email": user.email}


@router.get("/sessions")
def list_my_sessions(
    sess: UserSession = Depends(get_current_session),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    sessions = (
        db.query(UserSession)
        .filter(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
        .order_by(UserSession.created_at.desc())
        .all()
    )
    return [
        {
            "id": s.id,
            "ip_address": s.ip_address,
            "user_agent": s.user_agent,
            "created_at": s.created_at.isoformat(),
            "expires_at": s.expires_at.isoformat(),
            "is_current": s.id == sess.id,
        }
        for s in sessions
    ]


@router.delete("/sessions/{session_id}")
def revoke_my_session(
    session_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    target = db.query(UserSession).filter(UserSession.id == session_id, UserSession.user_id == user.id).first()
    if not target:
        raise HTTPException(status_code=404, detail="Session not found.")
    target.revoked_at = datetime.now(timezone.utc)
    db.commit()
    return {"status": "revoked"}

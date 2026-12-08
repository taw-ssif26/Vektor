from __future__ import annotations

from datetime import datetime, timezone
from fastapi import Cookie, Depends, Header, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import constant_time_compare, hash_token
from app.models.entities import InstructorAssignment, SegmentRegistration, User, UserSession


def _ensure_tz(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def get_current_session(
    request: Request,
    db: Session = Depends(get_db),
) -> UserSession:
    settings = get_settings()
    raw_token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    if not raw_token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            raw_token = auth_header.removeprefix("Bearer ").strip()

    if not raw_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required.")

    tok_hash = hash_token(raw_token)
    sess = db.query(UserSession).filter(UserSession.token_hash == tok_hash).first()
    if not sess or sess.revoked_at is not None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or revoked session.")

    if _ensure_tz(sess.expires_at) < datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired.")

    # Enforce CSRF header on state-changing requests using cookie auth
    if request.method in ("POST", "PUT", "PATCH", "DELETE") and request.cookies.get(settings.SESSION_COOKIE_NAME):
        csrf_header = request.headers.get("X-CSRF-Token", "")
        if not csrf_header or not constant_time_compare(csrf_header, sess.csrf_token):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid or missing CSRF token.")

    return sess


def get_current_user(
    sess: UserSession = Depends(get_current_session),
    db: Session = Depends(get_db),
) -> User:
    user = db.query(User).filter(User.id == sess.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account not found.")
    if user.status in ("suspended", "deactivated"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Your account is currently {user.status}. Please contact an administrator.",
        )
    return user


def get_optional_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User | None:
    settings = get_settings()
    raw_token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    if not raw_token:
        return None
    sess = db.query(UserSession).filter(UserSession.token_hash == hash_token(raw_token)).first()
    if not sess or sess.revoked_at is not None or _ensure_tz(sess.expires_at) < datetime.now(timezone.utc):
        return None
    user = db.query(User).filter(User.id == sess.user_id).first()
    if not user or user.status in ("suspended", "deactivated"):
        return None
    return user


def require_roles(*allowed_roles: str):
    def _dep(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role}' is not authorized for this resource.",
            )
        return user

    return _dep


require_admin = require_roles("admin")
require_staff = require_roles("admin", "instructor")
require_student = require_roles("student")


def assert_student_segment_access(db: Session, user: User, segment_id: int) -> None:
    if user.role == "admin":
        return
    if user.role == "instructor":
        assigned = (
            db.query(InstructorAssignment)
            .filter(
                InstructorAssignment.segment_id == segment_id,
                InstructorAssignment.instructor_id == user.id,
            )
            .first()
        )
        if not assigned:
            raise HTTPException(status_code=403, detail="Instructor not assigned to this segment.")
        return

    reg = (
        db.query(SegmentRegistration)
        .filter(
            SegmentRegistration.segment_id == segment_id,
            SegmentRegistration.student_id == user.id,
            SegmentRegistration.status.in_(["enrolled", "completed"]),
        )
        .first()
    )
    if not reg:
        raise HTTPException(status_code=403, detail="You are not enrolled in this learning segment.")


def assert_instructor_segment_scope(db: Session, user: User, segment_id: int) -> None:
    if user.role == "admin":
        return
    if user.role != "instructor":
        raise HTTPException(status_code=403, detail="Staff authorization required.")
    assigned = (
        db.query(InstructorAssignment)
        .filter(
            InstructorAssignment.segment_id == segment_id,
            InstructorAssignment.instructor_id == user.id,
        )
        .first()
    )
    if not assigned:
        raise HTTPException(status_code=403, detail="You are only authorized to manage your assigned segments.")

from __future__ import annotations

from typing import Any
from sqlalchemy.orm import Session

from app.models.entities import AuditLog, Notification, User


def record_audit_log(
    db: Session,
    *,
    actor: User | None,
    action: str,
    entity_type: str,
    entity_id: str | int | None = None,
    details: dict[str, Any] | None = None,
    ip_address: str | None = None,
) -> AuditLog:
    entry = AuditLog(
        actor_id=actor.id if actor else None,
        actor_email=actor.email if actor else "system",
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        details=details or {},
        ip_address=ip_address,
    )
    db.add(entry)
    return entry


def push_notification(
    db: Session,
    *,
    user_id: int,
    title: str,
    message: str,
    category: str = "general",
    link_url: str | None = None,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        category=category,
        link_url=link_url,
    )
    db.add(notif)
    return notif

from __future__ import annotations

import time
from typing import Any
import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.entities import EmailLog, EmailTemplate

DEFAULT_TEMPLATES: dict[str, dict[str, str]] = {
    "student_invitation": {
        "name": "Student Account Invitation & Password Setup",
        "subject": "[{{platform_name}}] Activate Your Student Account",
        "html": (
            "<div style='font-family:Inter,sans-serif;max-width:560px;margin:auto;padding:24px;background:#09090b;color:#f4f4f5;border:1px solid #27272a;border-radius:8px'>"
            "<h2 style='margin:0 0 12px;color:#10b981'>Welcome to {{platform_name}}</h2>"
            "<p>Hello <strong>{{full_name}}</strong> (Student ID: <code>{{student_code}}</code>),</p>"
            "<p>An administrator has provisioned your event account. Use the secure time-limited link below to set your password and access your assigned segments:</p>"
            "<p style='margin:20px 0'><a href='{{setup_url}}' style='background:#10b981;color:#052e16;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600'>Set Up Your Password</a></p>"
            "<p style='font-size:12px;color:#a1a1aa'>This link expires in 72 hours.</p></div>"
        ),
    },
    "password_reset": {
        "name": "Password Reset Request",
        "subject": "[{{platform_name}}] Password Reset Link",
        "html": (
            "<div style='font-family:Inter,sans-serif;padding:24px'>"
            "<h3>Password Reset</h3><p>Hello {{full_name}}, reset your password using this link:</p>"
            "<p><a href='{{setup_url}}'>{{setup_url}}</a></p></div>"
        ),
    },
    "evaluation_published": {
        "name": "Evaluation Published Notification",
        "subject": "[{{platform_name}}] Your submission for {{question_title}} has been evaluated",
        "html": (
            "<div style='font-family:Inter,sans-serif;padding:24px'>"
            "<h3>Evaluation Published</h3>"
            "<p>Hello {{full_name}}, your submission for <strong>{{question_title}}</strong> received <strong>{{marks_awarded}} / {{max_marks}}</strong>.</p>"
            "<p>Feedback: {{feedback}}</p></div>"
        ),
    },
    "certificate_issued": {
        "name": "Certificate Awarded Notification",
        "subject": "[{{platform_name}}] Certificate Issued — {{context_name}}",
        "html": (
            "<div style='font-family:Inter,sans-serif;padding:24px'>"
            "<h3>Congratulations, {{full_name}}!</h3>"
            "<p>You have earned an official certificate for <strong>{{context_name}}</strong>.</p>"
            "<p>Verification ID: <code>{{verification_code}}</code></p></div>"
        ),
    },
    "announcement": {
        "name": "Official Event Announcement",
        "subject": "[{{platform_name}}] {{announcement_title}}",
        "html": (
            "<div style='font-family:Inter,sans-serif;padding:24px'>"
            "<h3>{{announcement_title}}</h3><p>{{announcement_body}}</p></div>"
        ),
    },
}


def render_template_str(template: str, context: dict[str, Any]) -> str:
    rendered = template
    for k, v in context.items():
        rendered = rendered.replace(f"{{{{{k}}}}}", str(v if v is not None else ""))
    return rendered


def send_templated_email(
    db: Session,
    *,
    recipient_email: str,
    template_slug: str,
    context: dict[str, Any],
) -> EmailLog:
    settings = get_settings()
    context = {"platform_name": settings.APP_NAME, **context}

    tpl = db.query(EmailTemplate).filter(EmailTemplate.slug == template_slug).first()
    if tpl:
        subject = render_template_str(tpl.subject_template, context)
        html_content = render_template_str(tpl.html_template, context)
    else:
        fallback = DEFAULT_TEMPLATES.get(
            template_slug,
            {
                "subject": "[{{platform_name}}] Notification",
                "html": "<p>{{message}}</p>",
            },
        )
        subject = render_template_str(fallback["subject"], context)
        html_content = render_template_str(fallback["html"], context)

    log = EmailLog(
        recipient_email=recipient_email,
        template_slug=template_slug,
        subject=subject,
        status="queued",
        payload_preview={k: str(v)[:180] for k, v in context.items()},
    )
    db.add(log)
    db.flush()

    if settings.BREVO_ENABLED and settings.BREVO_API_KEY:
        payload = {
            "sender": {"name": settings.BREVO_SENDER_NAME, "email": settings.BREVO_SENDER_EMAIL},
            "to": [{"email": recipient_email}],
            "subject": subject,
            "htmlContent": html_content,
        }
        headers = {
            "accept": "application/json",
            "api-key": settings.BREVO_API_KEY,
            "content-type": "application/json",
        }
        last_err = None
        for attempt in range(3):
            try:
                resp = httpx.post("https://api.brevo.com/v3/smtp/email", json=payload, headers=headers, timeout=10.0)
                if resp.status_code in (200, 201, 202):
                    data = resp.json()
                    log.status = "sent"
                    log.provider_message_id = data.get("messageId")
                    db.flush()
                    return log
                last_err = f"HTTP {resp.status_code}: {resp.text[:200]}"
            except Exception as exc:
                last_err = str(exc)
            time.sleep(0.3 * (attempt + 1))

        log.status = "failed"
        log.error_message = last_err
    else:
        log.status = "simulated"
        log.provider_message_id = f"sim-{log.id}"

    db.flush()
    return log

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import (
    CertificateAward,
    CertificateTemplate,
    Contest,
    InstructorAssignment,
    InstructorProfile,
    PlatformSetting,
    Segment,
    StudentProfile,
    Tutorial,
    User,
)
from app.services.grading_service import compute_leaderboard
from app.services.storage import storage_service

router = APIRouter(prefix="/public", tags=["Public Experience"])

DEFAULT_PLATFORM_SETTINGS: dict[str, Any] = {
    "platform_name": "Vektor Web Engineering Championship",
    "platform_tagline": "Learn. Build. Solve. Compete.",
    "hero_subtitle": (
        "An invitation-only web engineering academy, multi-file browser code playground, "
        "instructor assessment suite, and Grand Final Programming Contest."
    ),
    "organization_name": "Vektor Engineering Academy",
    "registration_policy": "invite_only",
    "public_leaderboard_enabled": True,
    "maintenance_mode": False,
    "contact_email": "operations@vektor-event.org",
    "location": "Dhaka, Bangladesh",
    "social_links": {
        "github": "https://github.com/vektor-championship",
        "website": "https://vektor-event.org",
        "linkedin": "https://linkedin.com",
    },
    "rules_markdown": (
        "1. **Invitation-Only Access**: All student accounts are provisioned by Event Administration. Never share your session credentials.\n"
        "2. **Original Engineering**: All code, descriptive responses, and project uploads must be authored solely by the assigned participant.\n"
        "3. **Authoritative Server Deadlines**: Tutorial deadlines, per-question timers, and Grand Contest windows are strictly enforced on the backend.\n"
        "4. **Sandbox Integrity**: Student code executes in an isolated sandbox. Attempting to attack platform infrastructure leads to immediate disqualification.\n"
        "5. **Verified Rankings**: Official leaderboard rankings reflect published evaluations and deterministic tie-breaking by completion timestamp."
    ),
    "about_markdown": (
        "Vektor Web Engineering Championship is a structured multi-segment educational event engineered to take students "
        "from semantic HTML and modern CSS layout architecture through asynchronous JavaScript systems—culminating in a live Grand Final Contest."
    ),
    "privacy_markdown": (
        "We collect only administrator-provisioned student profile fields, video watch telemetry, code submissions, and evaluation records "
        "strictly required to operate the educational event and verify issued certificates."
    ),
    "terms_markdown": (
        "By activating your provisioned student or instructor account, you agree to abide by event integrity guidelines, "
        "segment confidentiality rules, and fair competition standards."
    ),
    "developer_profile": {
        "name": "Arian Mahmud",
        "role": "Lead Systems Architect & Full-Stack Product Engineer",
        "headline": "Engineering precision learning environments where technical craft meets competitive clarity.",
        "location": "Dhaka, BD // UTC+6",
        "introduction": (
            "I design and build high-reliability web systems, interactive browser runtimes, and developer-grade interfaces. "
            "This platform was architected from first principles so hundreds of students can learn, write multi-file code, "
            "receive structured mentorship, and compete under real contest load without friction."
        ),
        "philosophy": (
            "Software for learners should respect their intelligence: zero visual clutter, sub-100ms feedback loops, "
            "honest error messages, and rock-solid backend invariants."
        ),
        "skills": [
            "Distributed Web Systems",
            "TypeScript & Next.js App Router",
            "Python FastAPI & SQLAlchemy 2.0",
            "PostgreSQL Schema Design",
            "Browser Sandbox Security",
            "Design Systems & Motion Craft",
        ],
        "technologies": ["Next.js", "TypeScript", "FastAPI", "PostgreSQL", "Tailwind CSS", "Framer Motion", "Cloudflare R2", "Argon2id"],
        "projects": [
            {
                "title": "Vektor Championship Engine",
                "tag": "LMS + Contest Runtime",
                "summary": "Unified multi-segment curriculum engine, isolated HTML/CSS/JS workspace, hybrid grading pipeline, and cryptographic PDF certificate issuer.",
            },
            {
                "title": "IsolateDOM Sandbox Runner",
                "tag": "Browser Security",
                "summary": "Zero-origin CSP-locked iframe code evaluator with deterministic DOM & JavaScript unit test assertions and live console telemetry.",
            },
            {
                "title": "PulseStream Telemetry",
                "tag": "EdTech Analytics",
                "summary": "Granular video checkpoint tracker and server-authoritative exam countdown synchronization protocol.",
            },
        ],
        "links": {
            "github": "https://github.com",
            "portfolio": "https://vektor-event.org/developer",
            "email": "architect@vektor-event.org",
            "linkedin": "https://linkedin.com",
        },
    },
}


def get_merged_platform_settings(db: Session) -> dict[str, Any]:
    merged = dict(DEFAULT_PLATFORM_SETTINGS)
    for row in db.query(PlatformSetting).all():
        merged[row.key] = row.value
    return merged


@router.get("/landing")
def get_landing_data(db: Session = Depends(get_db)) -> dict[str, Any]:
    settings_map = get_merged_platform_settings(db)

    segments = (
        db.query(Segment)
        .filter(Segment.status == "active", Segment.visibility == "public")
        .order_by(Segment.display_order.asc(), Segment.id.asc())
        .all()
    )
    segment_cards: list[dict[str, Any]] = []
    for seg in segments:
        assigns = (
            db.query(InstructorAssignment, User, InstructorProfile)
            .join(User, InstructorAssignment.instructor_id == User.id)
            .outerjoin(InstructorProfile, InstructorProfile.user_id == User.id)
            .filter(InstructorAssignment.segment_id == seg.id)
            .all()
        )
        pub_tuts = db.query(Tutorial).filter(Tutorial.segment_id == seg.id, Tutorial.status == "published").count()
        segment_cards.append(
            {
                "id": seg.id,
                "slug": seg.slug,
                "name": seg.name,
                "description": seg.description,
                "accent_color": seg.accent_color,
                "objectives": seg.objectives or [],
                "published_tutorials_count": pub_tuts,
                "start_at": seg.start_at.isoformat() if seg.start_at else None,
                "end_at": seg.end_at.isoformat() if seg.end_at else None,
                "instructors": [
                    {
                        "name": u.full_name,
                        "title": ip.title if ip else "Instructor",
                    }
                    for _, u, ip in assigns
                ],
            }
        )

    grand_contest = (
        db.query(Contest)
        .filter(Contest.is_grand_contest == True, Contest.status != "draft")  # noqa: E712
        .order_by(Contest.start_at.desc())
        .first()
    )

    cert_templates = (
        db.query(CertificateTemplate)
        .filter(CertificateTemplate.is_active == True)  # noqa: E712
        .all()
    )

    leaderboard_preview = (
        compute_leaderboard(db, scope="overall")[:8]
        if settings_map.get("public_leaderboard_enabled", True)
        else []
    )

    return {
        "settings": settings_map,
        "segments": segment_cards,
        "grand_contest": (
            {
                "id": grand_contest.id,
                "slug": grand_contest.slug,
                "title": grand_contest.title,
                "subtitle": grand_contest.subtitle,
                "description": grand_contest.description,
                "status": grand_contest.status,
                "start_at": grand_contest.start_at.isoformat(),
                "end_at": grand_contest.end_at.isoformat(),
                "duration_minutes": grand_contest.duration_minutes,
                "rules": grand_contest.rules or [],
                "results_published": grand_contest.results_published,
            }
            if grand_contest
            else None
        ),
        "certificate_showcase": [
            {
                "id": ct.id,
                "name": ct.name,
                "certificate_type": ct.certificate_type,
                "title_text": ct.title_text,
                "accent_hex": ct.accent_hex,
                "background_style": ct.background_style,
            }
            for ct in cert_templates
        ],
        "leaderboard_preview": leaderboard_preview,
        "server_time": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/leaderboard")
def public_leaderboard(
    scope: str = "overall",
    segment_id: int | None = None,
    contest_id: int | None = None,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    settings_map = get_merged_platform_settings(db)
    if not settings_map.get("public_leaderboard_enabled", True):
        raise HTTPException(status_code=403, detail="Public leaderboard is currently hidden by event administration.")

    if scope == "contest" and contest_id:
        contest = db.query(Contest).filter(Contest.id == contest_id).first()
        if not contest or not contest.leaderboard_visible:
            raise HTTPException(status_code=403, detail="Contest leaderboard is not yet published.")

    rows = compute_leaderboard(
        db,
        scope=scope,
        segment_id=segment_id,
        contest_id=contest_id,
        include_unpublished=False,
    )
    segments = [
        {"id": s.id, "name": s.name}
        for s in db.query(Segment).filter(Segment.status == "active").order_by(Segment.display_order).all()
    ]
    contests = [
        {"id": c.id, "title": c.title}
        for c in db.query(Contest).filter(Contest.leaderboard_visible == True).all()  # noqa: E712
    ]
    return {
        "scope": scope,
        "entries": rows,
        "segments": segments,
        "contests": contests,
    }


@router.get("/certificates/verify/{code}")
def verify_certificate(code: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    cleaned = code.strip().upper()
    award = db.query(CertificateAward).filter(CertificateAward.verification_code == cleaned).first()
    if not award:
        return {"valid": False, "verification_code": cleaned, "message": "No certificate matches this verification ID."}

    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == award.template_id).first()
    student = db.query(User).filter(User.id == award.student_id).first()
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == award.student_id).first()

    if award.status != "issued":
        return {
            "valid": False,
            "verification_code": award.verification_code,
            "status": award.status,
            "revoked_reason": award.revoked_reason,
            "message": "This certificate was revoked by event administration.",
        }

    return {
        "valid": True,
        "verification_code": award.verification_code,
        "status": award.status,
        "recipient_name": student.full_name if student else "Participant",
        "student_code": sp.student_code if sp else None,
        "institution": student.institution if student else None,
        "certificate_title": tpl.title_text if tpl else "Certificate",
        "certificate_type": tpl.certificate_type if tpl else "achievement",
        "organization_name": tpl.organization_name if tpl else "Vektor Engineering Academy",
        "signatory_name": tpl.signatory_name if tpl else "",
        "signatory_title": tpl.signatory_title if tpl else "",
        "context_name": award.context_name,
        "custom_note": award.custom_note,
        "issued_at": award.issued_at.isoformat(),
        "download_url": storage_service.build_signed_download_url(award.pdf_file_key) if award.pdf_file_key else None,
    }

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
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
    "platform_name": "CodeSphere",
    "platform_subline": "Learn • Practice • Compete",
    "platform_tagline": "Learn. Build. Solve. Compete.",
    "hero_title_line_1": "Learn. Build. Solve.",
    "hero_title_highlight": "Compete.",
    "hero_subtitle": (
        "A premium learning platform for HTML, CSS & JavaScript "
        "with exciting challenges and a grand contest."
    ),
    "hero_primary_cta": "Explore Segments",
    "hero_secondary_cta": "View Contest",
    "hero_stats": [
        {"value": "Live", "label": "Tutorials"},
        {"value": "1 Grand", "label": "Contest"},
        {"value": "Verified", "label": "Participants"},
        {"value": "PDF", "label": "Certificates"},
    ],
    "footer_motto": "Built for Learners. Designed for Champions.",
    "footer_description": (
        "A premium learning platform for HTML, CSS & JavaScript "
        "with interactive challenges, verifiable certificates, and a grand contest."
    ),
    "footer_badges": [
        "Interactive Coding",
        "Video Lessons",
        "Multi-format Questions",
        "Leaderboards",
        "Certificates",
        "Achievements",
        "Secure Platform",
        "CSV Management",
    ],
    "organization_name": "CodeSphere Academy",
    "registration_policy": "invite_only",
    "public_leaderboard_enabled": True,
    "maintenance_mode": False,
    "contact_email": "operations@codesphere.org",
    "location": "Dhaka, Bangladesh",
    "social_links": {
        "github": "https://github.com/taw-ssif26",
        "website": "https://tawsif-dev.vercel.app",
        "linkedin": "",
    },
    "rules_markdown": (
        "1. **Invitation-Only Access**: All student accounts are provisioned by Event Administration. Never share your session credentials.\n"
        "2. **Original Engineering**: All code, descriptive responses, and project uploads must be authored solely by the assigned participant.\n"
        "3. **Authoritative Server Deadlines**: Tutorial deadlines, per-question timers, and Grand Contest windows are strictly enforced on the backend.\n"
        "4. **Sandbox Integrity**: Student code executes in an isolated sandbox. Attempting to attack platform infrastructure leads to immediate disqualification.\n"
        "5. **Verified Rankings**: Official leaderboard rankings reflect published evaluations and deterministic tie-breaking by completion timestamp."
    ),
    "about_markdown": (
        "CodeSphere is a structured multi-segment web engineering platform designed to guide students "
        "through semantic HTML, modern CSS, and interactive JavaScript—culminating in a live Grand Contest."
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
        "name": "Md Abu Tawsif",
        "brand": "AI FOUNDRY",
        "role": "AI Automation / Python / Software Architect",
        "status": "ONLINE · BUILDING",
        "focus": "Intelligent Systems & AI Automation",
        "state": "Learning. Building. Experimenting.",
        "avatar_url": "/developer/md-abu-tawsif.jpg",
        "avatar_file_key": "",
        "headline": "I build things because I want to understand how they work — Automation, Python & AI systems that turn repetitive work into processes that think a little.",
        "location": "Dhaka, Bangladesh // UTC+6",
        "introduction": (
            "I'm Md Abu Tawsif — a passionate self-taught developer behind AI Foundry and the creator of CodeSphere. "
            "I build the systems that do the boring work so people can spend their time on the work that matters, "
            "and I love building the platforms and tools that make other things easier to build."
        ),
        "philosophy": (
            "I build the systems that do the boring work, so people can spend their time on the work that matters. "
            "Logging first, features second — obsessed with making AI and software systems that fail gracefully."
        ),
        "skills": [
            "Build · Python, FastAPI, Next.js & APIs",
            "Automate · n8n, Workflow Systems & Integrations",
            "Intelligence · LLMs, AI Agents, RAG & Computer Vision",
            "Engineer · System Architecture, Backend, Deployment & Security",
            "Design · UI Systems, Interaction & Motion",
            "Data · PostgreSQL, Retrieval Quality & Evaluation",
        ],
        "technologies": [
            "Python",
            "FastAPI",
            "Next.js",
            "React",
            "TypeScript",
            "PostgreSQL",
            "LLMs & Claude API",
            "RAG & AI Agents",
            "n8n Workflows",
            "OpenCV",
            "Google Sheets API",
            "Tailwind CSS",
        ],
        "currently": [
            {"label": "EXPLORING", "value": "A step in the digital world — https://tawsifdigital.onrender.com"},
            {"label": "BUILDING", "value": "AI Foundry systems & a monitoring tool for n8n workflows"},
            {"label": "LEARNING", "value": "Retrieval quality, RAG pipelines, and model evaluation"},
            {"label": "AGENTS", "value": "Exploring AI agents that ask before they act"},
            {"label": "OBSESSED WITH", "value": "Making AI & automation systems that fail gracefully"},
        ],
        "projects": [
            {
                "tag": "SYS.01 · AI WEBSITE ASSISTANCE · ACTIVE",
                "title": "ChatbotForWeb",
                "stack": "FastAPI, PostgreSQL, Claude API, Retrieval",
                "summary": (
                    "Lets a website owner embed an assistant grounded strictly in their own site content — "
                    "crawl, chunk, embed, retrieve, and answer via an embeddable widget."
                ),
            },
            {
                "tag": "SYS.02 · EMAIL AUTOMATION · ACTIVE",
                "title": "SheetMail",
                "stack": "Python, Google Sheets API, n8n",
                "summary": (
                    "Turns spreadsheet rows into AI-personalised, sent, and logged email dispatches "
                    "through automated template and workflow pipelines."
                ),
            },
            {
                "tag": "SYS.03 · WEB APPLICATION · ACTIVE",
                "title": "White-Collar English Care",
                "stack": "FastAPI, PostgreSQL, React",
                "summary": (
                    "End-to-end coaching centre management platform unifying students, batches, "
                    "payments, and role-based workflows in one operational hub."
                ),
            },
            {
                "tag": "SYS.04 · COMPUTER VISION · LAB",
                "title": "ArchVision",
                "stack": "Python, OpenCV",
                "summary": (
                    "Reads architectural floorplan drawings and extracts structural geometry "
                    "to automate material and quantity estimation."
                ),
            },
            {
                "tag": "SYS.05 · HEALTHCARE PLATFORM · ACTIVE",
                "title": "Clinibook",
                "stack": "FastAPI, PostgreSQL, React",
                "summary": (
                    "Full clinic operations platform featuring dedicated Admin, Doctor, and Patient "
                    "role-based panels for appointments and medical records."
                ),
            },
        ],
        "experiments": [
            {
                "date": "2026 / 11",
                "status": "ITERATING",
                "title": "Self-healing n8n retries",
                "summary": "An automation workflow that reads its own error log and dynamically picks a retry strategy.",
            },
            {
                "date": "2026 / 10",
                "status": "PAUSED",
                "title": "Floorplan line detector",
                "summary": "Computer-vision wall geometry detection across clean architectural CAD drawings and scans.",
            },
            {
                "date": "2026 / 09",
                "status": "EXPERIMENT",
                "title": "Prompt regression harness",
                "summary": "Evaluation harness designed to benchmark and compare LLM answers across prompt versions.",
            },
        ],
        "links": {
            "github": "https://github.com/taw-ssif26",
            "portfolio": "https://tawsif-dev.vercel.app",
            "digital": "https://tawsifdigital.onrender.com",
            "email": "",
            "linkedin": "",
        },
    },
}


def _enrich_developer_profile_urls(settings_map: dict[str, Any]) -> dict[str, Any]:
    dev = dict(settings_map.get("developer_profile") or {})
    file_key = dev.get("avatar_file_key")
    if file_key:
        dev["avatar_url"] = storage_service.build_signed_download_url(file_key, expires_seconds=86400)
    elif not dev.get("avatar_url"):
        dev["avatar_url"] = "/developer/md-abu-tawsif.jpg"
    settings_map["developer_profile"] = dev
    return settings_map


def get_merged_platform_settings(db: Session) -> dict[str, Any]:
    merged = dict(DEFAULT_PLATFORM_SETTINGS)
    for row in db.query(PlatformSetting).all():
        if row.key == "developer_profile" and isinstance(row.value, dict):
            merged["developer_profile"] = {**DEFAULT_PLATFORM_SETTINGS["developer_profile"], **row.value}
        else:
            merged[row.key] = row.value
    return _enrich_developer_profile_urls(merged)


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
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    settings_map = get_merged_platform_settings(db)
    if not settings_map.get("public_leaderboard_enabled", True):
        raise HTTPException(status_code=403, detail="Public leaderboard is currently hidden by event administration.")

    if scope == "contest" and contest_id:
        contest = db.query(Contest).filter(Contest.id == contest_id).first()
        if not contest or not contest.leaderboard_visible:
            raise HTTPException(status_code=403, detail="Contest leaderboard is not yet published.")

    all_rows = compute_leaderboard(
        db,
        scope=scope,
        segment_id=segment_id,
        contest_id=contest_id,
        include_unpublished=False,
    )
    if search and search.strip():
        term = search.strip().lower()
        all_rows = [
            r
            for r in all_rows
            if term in str(r.get("full_name", "")).lower()
            or term in str(r.get("student_code", "")).lower()
            or term in str(r.get("institution", "")).lower()
        ]

    total = len(all_rows)
    start = (page - 1) * page_size
    paged_rows = all_rows[start : start + page_size]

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
        "total": total,
        "page": page,
        "page_size": page_size,
        "entries": paged_rows,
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

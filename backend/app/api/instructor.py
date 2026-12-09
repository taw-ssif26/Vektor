from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import assert_instructor_segment_scope, require_staff
from app.core.database import get_db
from app.models.entities import (
    CertificateAward,
    CertificateTemplate,
    Contest,
    EvaluationHistory,
    InstructorAssignment,
    InstructorProfile,
    Notification,
    Question,
    Segment,
    SegmentRegistration,
    StudentProfile,
    Submission,
    Tutorial,
    TutorialResource,
    TutorialVideo,
    User,
)
from app.services.audit import push_notification, record_audit_log
from app.services.certificate_service import generate_certificate_pdf
from app.services.email_service import send_templated_email
from app.services.grading_service import recompute_tutorial_and_segment_progress
from app.services.storage import storage_service
from app.utils.helpers import parse_youtube_url, slugify

router = APIRouter(prefix="/instructor", tags=["Instructor Workspace"])


def _authorized_segment_ids(db: Session, user: User) -> list[int]:
    if user.role == "admin":
        return [s.id for s in db.query(Segment.id).all()]
    return [
        a.segment_id
        for a in db.query(InstructorAssignment).filter(InstructorAssignment.instructor_id == user.id).all()
    ]


@router.get("/dashboard")
def instructor_dashboard(
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    seg_ids = _authorized_segment_ids(db, user)
    segments = (
        db.query(Segment)
        .filter(Segment.id.in_(seg_ids if seg_ids else [-1]))
        .order_by(Segment.display_order.asc())
        .all()
    )
    tuts = db.query(Tutorial).filter(Tutorial.segment_id.in_(seg_ids if seg_ids else [-1])).all()
    tut_ids = [t.id for t in tuts]

    pending_subs = (
        db.query(Submission, Question, User)
        .join(Question, Submission.question_id == Question.id)
        .join(User, Submission.student_id == User.id)
        .filter(
            (Submission.tutorial_id.in_(tut_ids if tut_ids else [-1])) | (User.role == "student" if user.role == "admin" else False),
            Submission.evaluation_status.in_(["pending_manual", "draft_evaluated", "pending"]),
        )
        .order_by(Submission.submitted_at.asc())
        .all()
    )

    enrolled_students = (
        db.query(SegmentRegistration)
        .filter(SegmentRegistration.segment_id.in_(seg_ids if seg_ids else [-1]))
        .count()
    )

    return {
        "metrics": {
            "assigned_segments": len(segments),
            "tutorials_total": len(tuts),
            "tutorials_published": sum(1 for t in tuts if t.status == "published"),
            "enrolled_registrations": enrolled_students,
            "pending_evaluations": len(pending_subs),
        },
        "segments": [
            {
                "id": s.id,
                "slug": s.slug,
                "name": s.name,
                "description": s.description,
                "accent_color": s.accent_color,
                "status": s.status,
                "tutorials_count": sum(1 for t in tuts if t.segment_id == s.id),
                "students_count": db.query(SegmentRegistration)
                .filter(SegmentRegistration.segment_id == s.id)
                .count(),
            }
            for s in segments
        ],
        "pending_queue": [
            {
                "submission_id": sub.id,
                "question_id": q.id,
                "question_title": q.title,
                "question_type": q.question_type,
                "student_id": stu.id,
                "student_name": stu.full_name,
                "submitted_at": sub.submitted_at.isoformat(),
                "evaluation_status": sub.evaluation_status,
                "max_marks": sub.max_marks,
            }
            for sub, q, stu in pending_subs[:20]
        ],
    }


@router.post("/youtube/parse")
def parse_youtube_endpoint(
    payload: dict[str, str],
    user: User = Depends(require_staff),
) -> dict[str, Any]:
    url = payload.get("url", "")
    parsed = parse_youtube_url(url)
    if not parsed["video_id"] and not parsed["playlist_id"]:
        raise HTTPException(status_code=400, detail="Could not extract a valid YouTube Video ID or Playlist ID.")
    return parsed


class TutorialUpsertRequest(BaseModel):
    segment_id: int
    title: str = Field(..., min_length=2, max_length=255)
    summary: str = ""
    content_markdown: str = ""
    learning_objectives: list[str] = Field(default_factory=list)
    estimated_minutes: int = 30
    status: str = "draft"  # draft | scheduled | published
    publish_at: datetime | None = None
    due_at: datetime | None = None
    allow_late_submissions: bool = True
    completion_rules: dict[str, Any] = Field(
        default_factory=lambda: {
            "video_watch_threshold": 90,
            "require_all_videos": True,
            "require_mandatory_questions": True,
            "minimum_question_score_percent": 50,
        }
    )
    display_order: int = 0


@router.get("/tutorials")
def list_managed_tutorials(
    segment_id: int | None = None,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    seg_ids = _authorized_segment_ids(db, user)
    if segment_id is not None:
        assert_instructor_segment_scope(db, user, segment_id)
        seg_ids = [segment_id]

    tuts = (
        db.query(Tutorial)
        .filter(Tutorial.segment_id.in_(seg_ids if seg_ids else [-1]))
        .order_by(Tutorial.segment_id.asc(), Tutorial.display_order.asc(), Tutorial.id.asc())
        .all()
    )
    return [
        {
            "id": t.id,
            "segment_id": t.segment_id,
            "segment_name": t.segment.name,
            "slug": t.slug,
            "title": t.title,
            "summary": t.summary,
            "status": t.status,
            "estimated_minutes": t.estimated_minutes,
            "due_at": t.due_at.isoformat() if t.due_at else None,
            "display_order": t.display_order,
            "videos_count": len(t.videos),
            "resources_count": len(t.resources),
            "questions_count": len(t.questions),
            "updated_at": t.updated_at.isoformat(),
        }
        for t in tuts
    ]


@router.get("/tutorials/{tutorial_id}")
def get_managed_tutorial_detail(
    tutorial_id: int,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    t = db.query(Tutorial).filter(Tutorial.id == tutorial_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Tutorial not found.")
    assert_instructor_segment_scope(db, user, t.segment_id)

    return {
        "id": t.id,
        "segment_id": t.segment_id,
        "slug": t.slug,
        "title": t.title,
        "summary": t.summary,
        "content_markdown": t.content_markdown,
        "learning_objectives": t.learning_objectives or [],
        "estimated_minutes": t.estimated_minutes,
        "status": t.status,
        "publish_at": t.publish_at.isoformat() if t.publish_at else None,
        "due_at": t.due_at.isoformat() if t.due_at else None,
        "allow_late_submissions": t.allow_late_submissions,
        "completion_rules": t.completion_rules or {},
        "display_order": t.display_order,
        "videos": [
            {
                "id": v.id,
                "title": v.title,
                "description": v.description,
                "source_type": v.source_type,
                "youtube_url": v.youtube_url,
                "youtube_video_id": v.youtube_video_id,
                "playlist_id": v.playlist_id,
                "duration_seconds": v.duration_seconds,
                "completion_threshold_pct": v.completion_threshold_pct,
                "is_required": v.is_required,
                "display_order": v.display_order,
            }
            for v in t.videos
        ],
        "resources": [
            {
                "id": r.id,
                "title": r.title,
                "description": r.description,
                "resource_type": r.resource_type,
                "external_url": r.external_url,
                "download_url": storage_service.build_signed_download_url(r.file_key) if r.file_key else r.external_url,
                "file_size_bytes": r.file_size_bytes,
                "is_required": r.is_required,
                "display_order": r.display_order,
            }
            for r in t.resources
        ],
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
                "deadline_at": q.deadline_at.isoformat() if q.deadline_at else None,
                "submission_policy": q.submission_policy,
                "max_attempts": q.max_attempts,
                "results_published": q.results_published,
                "config": q.config or {},
                "display_order": q.display_order,
            }
            for q in t.questions
        ],
    }


@router.post("/tutorials")
def create_tutorial(
    body: TutorialUpsertRequest,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    assert_instructor_segment_scope(db, user, body.segment_id)
    slug = f"{slugify(body.title)}-{uuid.uuid4().hex[:5]}"
    tut = Tutorial(
        segment_id=body.segment_id,
        slug=slug,
        title=body.title.strip(),
        summary=body.summary,
        content_markdown=body.content_markdown,
        learning_objectives=body.learning_objectives,
        estimated_minutes=body.estimated_minutes,
        status=body.status,
        publish_at=body.publish_at,
        due_at=body.due_at,
        allow_late_submissions=body.allow_late_submissions,
        completion_rules=body.completion_rules,
        display_order=body.display_order,
        created_by_id=user.id,
    )
    db.add(tut)
    db.flush()
    record_audit_log(
        db, actor=user, action="tutorial_created", entity_type="tutorial", entity_id=tut.id, details={"title": tut.title}
    )
    db.commit()
    return {"id": tut.id, "slug": tut.slug, "status": tut.status}


@router.put("/tutorials/{tutorial_id}")
def update_tutorial(
    tutorial_id: int,
    body: TutorialUpsertRequest,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tut = db.query(Tutorial).filter(Tutorial.id == tutorial_id).first()
    if not tut:
        raise HTTPException(status_code=404, detail="Tutorial not found.")
    assert_instructor_segment_scope(db, user, tut.segment_id)
    assert_instructor_segment_scope(db, user, body.segment_id)

    tut.segment_id = body.segment_id
    tut.title = body.title.strip()
    tut.summary = body.summary
    tut.content_markdown = body.content_markdown
    tut.learning_objectives = body.learning_objectives
    tut.estimated_minutes = body.estimated_minutes
    tut.status = body.status
    tut.publish_at = body.publish_at
    tut.due_at = body.due_at
    tut.allow_late_submissions = body.allow_late_submissions
    tut.completion_rules = body.completion_rules
    tut.display_order = body.display_order

    record_audit_log(
        db, actor=user, action="tutorial_updated", entity_type="tutorial", entity_id=tut.id, details={"status": tut.status}
    )
    db.commit()
    return {"id": tut.id, "status": tut.status}


@router.delete("/tutorials/{tutorial_id}")
def delete_tutorial(
    tutorial_id: int,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    tut = db.query(Tutorial).filter(Tutorial.id == tutorial_id).first()
    if not tut:
        raise HTTPException(status_code=404, detail="Tutorial not found.")
    assert_instructor_segment_scope(db, user, tut.segment_id)
    record_audit_log(
        db, actor=user, action="tutorial_deleted", entity_type="tutorial", entity_id=tut.id, details={"title": tut.title}
    )
    db.delete(tut)
    db.commit()
    return {"status": "deleted"}


class VideoCreateRequest(BaseModel):
    title: str = Field(..., min_length=2)
    description: str = ""
    youtube_url: str
    duration_seconds: int = 300
    completion_threshold_pct: int = 90
    is_required: bool = True
    display_order: int = 0


@router.post("/tutorials/{tutorial_id}/videos")
def add_tutorial_video(
    tutorial_id: int,
    body: VideoCreateRequest,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tut = db.query(Tutorial).filter(Tutorial.id == tutorial_id).first()
    if not tut:
        raise HTTPException(status_code=404, detail="Tutorial not found.")
    assert_instructor_segment_scope(db, user, tut.segment_id)

    parsed = parse_youtube_url(body.youtube_url)
    if not parsed["video_id"] and not parsed["playlist_id"]:
        raise HTTPException(status_code=400, detail="Invalid YouTube URL.")

    vid = TutorialVideo(
        tutorial_id=tut.id,
        title=body.title.strip(),
        description=body.description,
        source_type="youtube",
        youtube_url=parsed["canonical_url"] or body.youtube_url,
        youtube_video_id=parsed["video_id"],
        playlist_id=parsed["playlist_id"],
        duration_seconds=body.duration_seconds,
        completion_threshold_pct=body.completion_threshold_pct,
        is_required=body.is_required,
        display_order=body.display_order,
    )
    db.add(vid)
    db.commit()
    db.refresh(vid)
    return {"id": vid.id, "youtube_video_id": vid.youtube_video_id}


@router.put("/videos/{video_id}")
def update_tutorial_video(
    video_id: int,
    body: VideoCreateRequest,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    vid = db.query(TutorialVideo).filter(TutorialVideo.id == video_id).first()
    if not vid:
        raise HTTPException(status_code=404, detail="Video not found.")
    tut = db.query(Tutorial).filter(Tutorial.id == vid.tutorial_id).first()
    if tut:
        assert_instructor_segment_scope(db, user, tut.segment_id)

    parsed = parse_youtube_url(body.youtube_url)
    if not parsed["video_id"] and not parsed["playlist_id"]:
        raise HTTPException(status_code=400, detail="Invalid YouTube URL.")

    vid.title = body.title.strip()
    vid.description = body.description
    vid.youtube_url = parsed["canonical_url"] or body.youtube_url
    vid.youtube_video_id = parsed["video_id"]
    vid.playlist_id = parsed["playlist_id"]
    vid.duration_seconds = body.duration_seconds
    vid.completion_threshold_pct = body.completion_threshold_pct
    vid.is_required = body.is_required
    vid.display_order = body.display_order
    db.commit()
    return {"id": vid.id, "status": "updated"}


@router.delete("/videos/{video_id}")
def remove_tutorial_video(
    video_id: int,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    vid = db.query(TutorialVideo).filter(TutorialVideo.id == video_id).first()
    if not vid:
        raise HTTPException(status_code=404, detail="Video not found.")
    tut = db.query(Tutorial).filter(Tutorial.id == vid.tutorial_id).first()
    if tut:
        assert_instructor_segment_scope(db, user, tut.segment_id)
    db.delete(vid)
    db.commit()
    return {"status": "deleted"}


@router.post("/tutorials/{tutorial_id}/resources")
async def add_tutorial_resource(
    tutorial_id: int,
    title: str = Form(...),
    description: str = Form(""),
    resource_type: str = Form("pdf"),
    external_url: str | None = Form(None),
    is_required: bool = Form(False),
    display_order: int = Form(0),
    file: UploadFile | None = File(None),
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tut = db.query(Tutorial).filter(Tutorial.id == tutorial_id).first()
    if not tut:
        raise HTTPException(status_code=404, detail="Tutorial not found.")
    assert_instructor_segment_scope(db, user, tut.segment_id)

    file_key = None
    mime_type = None
    size_bytes = 0
    if file is not None and file.filename:
        saved = await storage_service.save_upload(file, category="resources")
        file_key = str(saved["file_key"])
        mime_type = str(saved["mime_type"])
        size_bytes = int(saved["size_bytes"])
    elif not external_url:
        raise HTTPException(status_code=400, detail="Provide either an uploaded file or an external URL.")

    res = TutorialResource(
        tutorial_id=tut.id,
        title=title.strip(),
        description=description,
        resource_type=resource_type,
        external_url=external_url,
        file_key=file_key,
        mime_type=mime_type,
        file_size_bytes=size_bytes,
        is_required=is_required,
        display_order=display_order,
        uploaded_by_id=user.id,
    )
    db.add(res)
    db.commit()
    db.refresh(res)
    return {"id": res.id, "title": res.title}


class ResourceUpdateRequest(BaseModel):
    title: str
    description: str = ""
    resource_type: str = "pdf"
    external_url: str | None = None
    is_required: bool = False
    display_order: int = 0


@router.put("/resources/{resource_id}")
def update_tutorial_resource(
    resource_id: int,
    body: ResourceUpdateRequest,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    res = db.query(TutorialResource).filter(TutorialResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found.")
    tut = db.query(Tutorial).filter(Tutorial.id == res.tutorial_id).first()
    if tut:
        assert_instructor_segment_scope(db, user, tut.segment_id)

    res.title = body.title.strip()
    res.description = body.description
    res.resource_type = body.resource_type
    if body.external_url is not None:
        res.external_url = body.external_url
    res.is_required = body.is_required
    res.display_order = body.display_order
    db.commit()
    return {"id": res.id, "status": "updated"}


@router.delete("/resources/{resource_id}")
def delete_tutorial_resource(
    resource_id: int,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    res = db.query(TutorialResource).filter(TutorialResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found.")
    tut = db.query(Tutorial).filter(Tutorial.id == res.tutorial_id).first()
    if tut:
        assert_instructor_segment_scope(db, user, tut.segment_id)
    db.delete(res)
    db.commit()
    return {"status": "deleted"}


class QuestionUpsertRequest(BaseModel):
    tutorial_id: int | None = None
    contest_id: int | None = None
    title: str = Field(..., min_length=2)
    prompt_markdown: str = Field(..., min_length=2)
    question_type: str  # mcq | fill_blank | textbox | descriptive | coding | file_upload
    marks: float = 10.0
    negative_marks: float = 0.0
    is_mandatory: bool = True
    evaluation_mode: str = "auto"  # auto | manual | hybrid
    auto_marks_weight: float = 1.0
    time_limit_seconds: int | None = None
    deadline_at: datetime | None = None
    submission_policy: str = "multiple_best"
    max_attempts: int | None = None
    results_published: bool = True
    config: dict[str, Any] = Field(default_factory=dict)
    display_order: int = 0


@router.post("/questions")
def create_question(
    body: QuestionUpsertRequest,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if not body.tutorial_id and not body.contest_id:
        raise HTTPException(status_code=400, detail="Question must belong to either a tutorial or a contest.")

    if body.tutorial_id:
        tut = db.query(Tutorial).filter(Tutorial.id == body.tutorial_id).first()
        if not tut:
            raise HTTPException(status_code=404, detail="Tutorial not found.")
        assert_instructor_segment_scope(db, user, tut.segment_id)
    elif body.contest_id and user.role != "admin":
        ip = db.query(InstructorProfile).filter(InstructorProfile.user_id == user.id).first()
        if not ip or not ip.can_manage_contests:
            raise HTTPException(status_code=403, detail="Contest question creation requires contest management authorization.")

    q = Question(
        tutorial_id=body.tutorial_id,
        contest_id=body.contest_id,
        title=body.title.strip(),
        prompt_markdown=body.prompt_markdown,
        question_type=body.question_type,
        marks=body.marks,
        negative_marks=body.negative_marks,
        is_mandatory=body.is_mandatory,
        evaluation_mode=body.evaluation_mode,
        auto_marks_weight=body.auto_marks_weight,
        time_limit_seconds=body.time_limit_seconds,
        deadline_at=body.deadline_at,
        submission_policy=body.submission_policy,
        max_attempts=body.max_attempts,
        results_published=body.results_published,
        config=body.config,
        display_order=body.display_order,
        created_by_id=user.id,
    )
    db.add(q)
    db.commit()
    db.refresh(q)
    return {"id": q.id, "title": q.title}


@router.put("/questions/{question_id}")
def update_question(
    question_id: int,
    body: QuestionUpsertRequest,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    if q.tutorial_id:
        tut = db.query(Tutorial).filter(Tutorial.id == q.tutorial_id).first()
        if tut:
            assert_instructor_segment_scope(db, user, tut.segment_id)

    q.title = body.title.strip()
    q.prompt_markdown = body.prompt_markdown
    q.question_type = body.question_type
    q.marks = body.marks
    q.negative_marks = body.negative_marks
    q.is_mandatory = body.is_mandatory
    q.evaluation_mode = body.evaluation_mode
    q.auto_marks_weight = body.auto_marks_weight
    q.time_limit_seconds = body.time_limit_seconds
    q.deadline_at = body.deadline_at
    q.submission_policy = body.submission_policy
    q.max_attempts = body.max_attempts
    q.results_published = body.results_published
    q.config = body.config
    q.display_order = body.display_order
    db.commit()
    return {"id": q.id, "status": "updated"}


@router.delete("/questions/{question_id}")
def delete_question(
    question_id: int,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    if q.tutorial_id:
        tut = db.query(Tutorial).filter(Tutorial.id == q.tutorial_id).first()
        if tut:
            assert_instructor_segment_scope(db, user, tut.segment_id)
    db.delete(q)
    db.commit()
    return {"status": "deleted"}


# =============================================================================
# SUBMISSIONS REVIEW & MANUAL / HYBRID EVALUATION
# =============================================================================

@router.get("/submissions", response_model=None)
def list_submissions_for_review(
    status_filter: str | None = None,
    segment_id: int | None = None,
    contest_id: int | None = None,
    search: str | None = None,
    page: int | None = Query(None, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> Any:
    seg_ids = _authorized_segment_ids(db, user)
    if segment_id is not None:
        assert_instructor_segment_scope(db, user, segment_id)
        seg_ids = [segment_id]

    tut_ids = [t.id for t in db.query(Tutorial.id).filter(Tutorial.segment_id.in_(seg_ids if seg_ids else [-1])).all()]

    query = (
        db.query(Submission, Question, User, StudentProfile)
        .join(Question, Submission.question_id == Question.id)
        .join(User, Submission.student_id == User.id)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
    )

    if user.role != "admin":
        query = query.filter(Submission.tutorial_id.in_(tut_ids if tut_ids else [-1]))

    if contest_id is not None:
        query = query.filter(Submission.contest_id == contest_id)

    if status_filter:
        query = query.filter(Submission.evaluation_status == status_filter)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            (User.full_name.ilike(term))
            | (StudentProfile.student_code.ilike(term))
            | (Question.title.ilike(term))
        )

    total = query.count()
    ordered = query.order_by(Submission.submitted_at.desc())
    rows = (
        ordered.offset((page - 1) * page_size).limit(page_size).all()
        if page is not None
        else ordered.limit(200).all()
    )

    items = [
        {
            "id": s.id,
            "version": s.version,
            "student_id": u.id,
            "student_name": u.full_name,
            "student_code": sp.student_code if sp else f"ST-{u.id}",
            "question_id": q.id,
            "question_title": q.title,
            "question_type": q.question_type,
            "evaluation_mode": q.evaluation_mode,
            "tutorial_id": s.tutorial_id,
            "contest_id": s.contest_id,
            "is_late": s.is_late,
            "evaluation_status": s.evaluation_status,
            "auto_marks": s.auto_marks,
            "manual_marks": s.manual_marks,
            "marks_awarded": s.marks_awarded,
            "max_marks": s.max_marks,
            "feedback": s.feedback,
            "results_published": s.results_published,
            "submitted_at": s.submitted_at.isoformat(),
        }
        for s, q, u, sp in rows
    ]
    if page is not None:
        return {"total": total, "page": page, "page_size": page_size, "items": items}
    return items


@router.get("/submissions/{submission_id}")
def get_submission_detail(
    submission_id: int,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    row = (
        db.query(Submission, Question, User, StudentProfile)
        .join(Question, Submission.question_id == Question.id)
        .join(User, Submission.student_id == User.id)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .filter(Submission.id == submission_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Submission not found.")
    s, q, stu, sp = row

    if s.tutorial_id and user.role != "admin":
        tut = db.query(Tutorial).filter(Tutorial.id == s.tutorial_id).first()
        if tut:
            assert_instructor_segment_scope(db, user, tut.segment_id)

    history = (
        db.query(EvaluationHistory, User)
        .outerjoin(User, EvaluationHistory.evaluator_id == User.id)
        .filter(EvaluationHistory.submission_id == s.id)
        .order_by(EvaluationHistory.created_at.desc())
        .all()
    )

    enriched_files = [
        {
            **f,
            "download_url": storage_service.build_signed_download_url(str(f["file_key"])) if f.get("file_key") else None,
        }
        for f in (s.attached_files or [])
    ]

    return {
        "id": s.id,
        "version": s.version,
        "student": {
            "id": stu.id,
            "full_name": stu.full_name,
            "email": stu.email,
            "student_code": sp.student_code if sp else None,
        },
        "question": {
            "id": q.id,
            "title": q.title,
            "prompt_markdown": q.prompt_markdown,
            "question_type": q.question_type,
            "evaluation_mode": q.evaluation_mode,
            "auto_marks_weight": q.auto_marks_weight,
            "marks": q.marks,
            "config": q.config,
        },
        "answer_payload": s.answer_payload,
        "code_files": s.code_files,
        "test_results": s.test_results,
        "attached_files": enriched_files,
        "is_late": s.is_late,
        "evaluation_status": s.evaluation_status,
        "auto_marks": s.auto_marks,
        "manual_marks": s.manual_marks,
        "marks_awarded": s.marks_awarded,
        "max_marks": s.max_marks,
        "feedback": s.feedback,
        "results_published": s.results_published,
        "submitted_at": s.submitted_at.isoformat(),
        "history": [
            {
                "id": h.id,
                "evaluation_type": h.evaluation_type,
                "marks_awarded": h.marks_awarded,
                "max_marks": h.max_marks,
                "feedback": h.feedback,
                "status": h.status,
                "evaluator_name": ev.full_name if ev else "Automated Engine",
                "created_at": h.created_at.isoformat(),
            }
            for h, ev in history
        ],
    }


class EvaluateSubmissionRequest(BaseModel):
    manual_marks: float = Field(..., ge=0)
    feedback: str = ""
    publish: bool = True


@router.post("/submissions/{submission_id}/evaluate")
def evaluate_submission(
    submission_id: int,
    body: EvaluateSubmissionRequest,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    s = db.query(Submission).filter(Submission.id == submission_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Submission not found.")
    q = db.query(Question).filter(Question.id == s.question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")

    if s.tutorial_id and user.role != "admin":
        tut = db.query(Tutorial).filter(Tutorial.id == s.tutorial_id).first()
        if tut:
            assert_instructor_segment_scope(db, user, tut.segment_id)

    if q.evaluation_mode == "hybrid":
        max_manual = float(q.marks) * (1.0 - float(q.auto_marks_weight))
        if body.manual_marks > max_manual + 0.01:
            raise HTTPException(
                status_code=400,
                detail=f"Manual marks cannot exceed {max_manual:.2f} for this hybrid question.",
            )
        total = round(float(s.auto_marks) + body.manual_marks, 2)
    else:
        if body.manual_marks > float(q.marks) + 0.01:
            raise HTTPException(status_code=400, detail=f"Marks cannot exceed maximum marks ({q.marks}).")
        total = round(body.manual_marks, 2)

    s.manual_marks = body.manual_marks
    s.marks_awarded = total
    s.feedback = body.feedback
    s.evaluated_at = datetime.now(timezone.utc)
    s.evaluation_status = "published" if body.publish else "draft_evaluated"
    s.results_published = body.publish

    db.add(
        EvaluationHistory(
            submission_id=s.id,
            student_id=s.student_id,
            question_id=q.id,
            evaluator_id=user.id,
            evaluation_type="manual",
            marks_awarded=total,
            max_marks=float(q.marks),
            feedback=body.feedback,
            status="published" if body.publish else "draft",
        )
    )

    record_audit_log(
        db,
        actor=user,
        action="submission_evaluated",
        entity_type="submission",
        entity_id=s.id,
        details={"marks_awarded": total, "published": body.publish},
    )

    if body.publish:
        stu = db.query(User).filter(User.id == s.student_id).first()
        if stu:
            push_notification(
                db,
                user_id=stu.id,
                title=f"Evaluation Published: {q.title}",
                message=f"Score: {total} / {q.marks}. {body.feedback[:100]}",
                category="evaluation",
                link_url="/student/submissions",
            )
            send_templated_email(
                db,
                recipient_email=stu.email,
                template_slug="evaluation_published",
                context={
                    "full_name": stu.full_name,
                    "question_title": q.title,
                    "marks_awarded": total,
                    "max_marks": q.marks,
                    "feedback": body.feedback or "Reviewed by instructor.",
                },
            )
        if s.tutorial_id:
            recompute_tutorial_and_segment_progress(db, s.student_id, s.tutorial_id)

    db.commit()
    return {
        "id": s.id,
        "marks_awarded": s.marks_awarded,
        "evaluation_status": s.evaluation_status,
        "results_published": s.results_published,
    }


class AwardCertificateRequest(BaseModel):
    template_id: int
    student_ids: list[int]
    segment_id: int | None = None
    contest_id: int | None = None
    context_name: str
    custom_note: str = ""


@router.post("/certificates/award")
def instructor_award_certificates(
    body: AwardCertificateRequest,
    user: User = Depends(require_staff),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if user.role == "instructor":
        ip = db.query(InstructorProfile).filter(InstructorProfile.user_id == user.id).first()
        if not ip or not ip.can_award_certificates:
            raise HTTPException(status_code=403, detail="Certificate issuance is not enabled on your instructor profile.")
        if body.segment_id:
            assert_instructor_segment_scope(db, user, body.segment_id)

    tpl = db.query(CertificateTemplate).filter(CertificateTemplate.id == body.template_id).first()
    if not tpl:
        raise HTTPException(status_code=404, detail="Certificate template not found.")

    issued_codes: list[str] = []
    for sid in body.student_ids:
        stu = db.query(User).filter(User.id == sid, User.role == "student").first()
        if not stu:
            continue
        sp = db.query(StudentProfile).filter(StudentProfile.user_id == stu.id).first()
        code = f"VKTR-{datetime.now(timezone.utc).year}-{uuid.uuid4().hex[:8].upper()}"
        award = CertificateAward(
            verification_code=code,
            template_id=tpl.id,
            student_id=stu.id,
            segment_id=body.segment_id,
            contest_id=body.contest_id,
            context_name=body.context_name,
            custom_note=body.custom_note,
            issued_by_id=user.id,
            status="issued",
        )
        db.add(award)
        db.flush()
        award.pdf_file_key = generate_certificate_pdf(award, tpl, stu, student_code=sp.student_code if sp else None)
        push_notification(
            db,
            user_id=stu.id,
            title=f"Certificate Issued: {body.context_name}",
            message=f"Verification ID: {code}. View and download your official PDF in Certificates.",
            category="certificate",
            link_url="/student/certificates",
        )
        send_templated_email(
            db,
            recipient_email=stu.email,
            template_slug="certificate_issued",
            context={"full_name": stu.full_name, "context_name": body.context_name, "verification_code": code},
        )
        issued_codes.append(code)

    record_audit_log(
        db,
        actor=user,
        action="certificates_awarded",
        entity_type="certificate_award",
        details={"count": len(issued_codes), "context_name": body.context_name},
    )
    db.commit()
    return {"issued_count": len(issued_codes), "verification_codes": issued_codes}

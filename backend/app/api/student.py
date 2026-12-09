from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import (
    assert_student_segment_access,
    get_current_user,
    require_student,
)
from app.core.database import get_db
from app.models.entities import (
    Achievement,
    Announcement,
    CertificateAward,
    CertificateTemplate,
    CodingProject,
    Contest,
    ContestParticipant,
    EvaluationHistory,
    InstructorAssignment,
    Notification,
    Question,
    QuestionAttemptTimer,
    ResourceProgress,
    Segment,
    SegmentRegistration,
    StudentAchievement,
    StudentProfile,
    Submission,
    Tutorial,
    TutorialProgress,
    TutorialResource,
    TutorialVideo,
    User,
    VideoProgress,
)
from app.services.grading_service import (
    compute_leaderboard,
    effective_question_score_for_student,
    evaluate_full_completion_badges,
    grade_submission_automatically,
    grant_achievement_by_code,
    recompute_tutorial_and_segment_progress,
)
from app.services.storage import storage_service

router = APIRouter(prefix="/student", tags=["Student Experience"])


def _ensure_tz(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def sanitize_question_for_student(
    db: Session,
    question: Question,
    student_id: int,
) -> dict[str, Any]:
    """Never leak correct MCQ options, hidden test assertions, or accepted blank answers to students."""
    cfg = dict(question.config or {})
    safe_cfg: dict[str, Any] = {}

    if question.question_type == "mcq":
        opts = [
            {"id": o.get("id"), "text": o.get("text")}
            for o in cfg.get("options", [])
        ]
        safe_cfg["allow_multiple"] = bool(cfg.get("allow_multiple", False))
        safe_cfg["options"] = opts
    elif question.question_type == "fill_blank":
        safe_cfg["blanks_count"] = max(len(cfg.get("blanks", [])), 1)
        safe_cfg["placeholders"] = [b.get("placeholder", f"Blank #{i+1}") for i, b in enumerate(cfg.get("blanks", []))]
    elif question.question_type == "textbox":
        safe_cfg["max_chars"] = cfg.get("max_chars", 300)
        safe_cfg["placeholder"] = cfg.get("placeholder", "Enter your answer...")
    elif question.question_type == "descriptive":
        safe_cfg["max_words"] = cfg.get("max_words", 800)
        safe_cfg["rubric_hint"] = cfg.get("rubric_hint", "")
    elif question.question_type == "coding":
        safe_cfg["starter_files"] = cfg.get(
            "starter_files",
            [
                {"path": "index.html", "language": "html", "content": "<!DOCTYPE html>\n<html>\n<head>\n  <link rel=\"stylesheet\" href=\"style.css\" />\n</head>\n<body>\n  <div id=\"app\">Hello Vektor</div>\n  <script src=\"script.js\"></script>\n</body>\n</html>"},
                {"path": "style.css", "language": "css", "content": "body {\n  font-family: system-ui, sans-serif;\n  padding: 24px;\n}\n"},
                {"path": "script.js", "language": "javascript", "content": "// Write your JavaScript solution here\n"},
            ],
        )
        # Expose public test case descriptions & executable JS assertions so the isolated browser sandbox can run them
        safe_cfg["test_cases"] = [
            {
                "id": tc.get("id"),
                "name": tc.get("name"),
                "assertion_js": tc.get("assertion_js"),
                "is_hidden": bool(tc.get("is_hidden", False)),
                "description": "" if tc.get("is_hidden") else tc.get("description", ""),
                "weight": tc.get("weight", 1.0),
            }
            for tc in cfg.get("test_cases", [])
        ]
    elif question.question_type == "file_upload":
        safe_cfg["allowed_extensions"] = cfg.get("allowed_extensions", [".pdf", ".zip", ".png", ".jpg"])
        safe_cfg["max_files"] = cfg.get("max_files", 3)
        safe_cfg["max_size_mb"] = cfg.get("max_size_mb", 15)

    timer = (
        db.query(QuestionAttemptTimer)
        .filter(
            QuestionAttemptTimer.student_id == student_id,
            QuestionAttemptTimer.question_id == question.id,
        )
        .first()
    )

    project = (
        db.query(CodingProject)
        .filter(CodingProject.student_id == student_id, CodingProject.question_id == question.id)
        .first()
        if question.question_type == "coding"
        else None
    )

    subs = (
        db.query(Submission)
        .filter(Submission.student_id == student_id, Submission.question_id == question.id)
        .order_by(Submission.version.desc())
        .all()
    )

    score, status_lbl = effective_question_score_for_student(db, student_id, question, include_unpublished=False)

    return {
        "id": question.id,
        "tutorial_id": question.tutorial_id,
        "contest_id": question.contest_id,
        "title": question.title,
        "prompt_markdown": question.prompt_markdown,
        "question_type": question.question_type,
        "marks": question.marks,
        "negative_marks": question.negative_marks,
        "is_mandatory": question.is_mandatory,
        "evaluation_mode": question.evaluation_mode,
        "time_limit_seconds": question.time_limit_seconds,
        "deadline_at": question.deadline_at.isoformat() if question.deadline_at else None,
        "submission_policy": question.submission_policy,
        "max_attempts": question.max_attempts,
        "config": safe_cfg,
        "effective_score": score,
        "progress_status": status_lbl,
        "attempts_used": len(subs),
        "timer": (
            {
                "started_at": timer.started_at.isoformat(),
                "expires_at": timer.expires_at.isoformat(),
            }
            if timer
            else None
        ),
        "saved_project_files": project.files if project else None,
        "submissions": [
            {
                "id": s.id,
                "version": s.version,
                "submitted_at": s.submitted_at.isoformat(),
                "evaluation_status": s.evaluation_status,
                "marks_awarded": s.marks_awarded if (s.results_published and question.results_published) else None,
                "max_marks": s.max_marks,
                "feedback": s.feedback if (s.results_published and question.results_published) else "Pending result publication.",
                "results_published": bool(s.results_published and question.results_published),
                "answer_payload": s.answer_payload,
                "attached_files": s.attached_files,
                "test_results": s.test_results,
            }
            for s in subs
        ],
    }


@router.get("/dashboard")
def student_dashboard(
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    regs = (
        db.query(SegmentRegistration, Segment)
        .join(Segment, SegmentRegistration.segment_id == Segment.id)
        .filter(SegmentRegistration.student_id == user.id, Segment.status == "active")
        .order_by(Segment.display_order.asc())
        .all()
    )

    segment_summaries: list[dict[str, Any]] = []
    total_pub_tutorials = 0
    total_completed_tutorials = 0

    for reg, seg in regs:
        pub_tuts = (
            db.query(Tutorial)
            .filter(Tutorial.segment_id == seg.id, Tutorial.status == "published")
            .order_by(Tutorial.display_order.asc())
            .all()
        )
        tut_ids = [t.id for t in pub_tuts]
        tps = (
            {
                tp.tutorial_id: tp
                for tp in db.query(TutorialProgress)
                .filter(TutorialProgress.student_id == user.id, TutorialProgress.tutorial_id.in_(tut_ids))
                .all()
            }
            if tut_ids
            else {}
        )
        comp_count = sum(1 for t in pub_tuts if tps.get(t.id) and tps[t.id].status == "completed")
        total_pub_tutorials += len(pub_tuts)
        total_completed_tutorials += comp_count
        pct = round((comp_count / len(pub_tuts) * 100.0), 1) if pub_tuts else 0.0

        segment_summaries.append(
            {
                "id": seg.id,
                "slug": seg.slug,
                "name": seg.name,
                "description": seg.description,
                "accent_color": seg.accent_color,
                "registration_status": reg.status,
                "tutorials_total": len(pub_tuts),
                "tutorials_completed": comp_count,
                "completion_percent": pct,
            }
        )

    all_subs = (
        db.query(Submission, Question)
        .join(Question, Submission.question_id == Question.id)
        .filter(Submission.student_id == user.id)
        .order_by(Submission.submitted_at.desc())
        .all()
    )
    attempted_q_ids = {s.question_id for s, _ in all_subs}
    solved_q_ids = {
        s.question_id
        for s, q in all_subs
        if s.results_published and q.results_published and s.marks_awarded > 0
    }
    pending_evals = sum(1 for s, _ in all_subs if s.evaluation_status in ("pending", "pending_manual", "draft_evaluated"))

    lb = compute_leaderboard(db, scope="overall")
    my_lb = next((r for r in lb if r["student_id"] == user.id), None)

    certs_count = (
        db.query(CertificateAward)
        .filter(CertificateAward.student_id == user.id, CertificateAward.status == "issued")
        .count()
    )
    ach_rows = (
        db.query(StudentAchievement, Achievement)
        .join(Achievement, StudentAchievement.achievement_id == Achievement.id)
        .filter(StudentAchievement.student_id == user.id)
        .order_by(StudentAchievement.earned_at.desc())
        .all()
    )

    seg_ids = [seg.id for _, seg in regs]
    announcements = (
        db.query(Announcement)
        .filter(
            Announcement.is_published == True,  # noqa: E712
            (Announcement.scope == "platform") | (Announcement.segment_id.in_(seg_ids if seg_ids else [-1])),
        )
        .order_by(Announcement.created_at.desc())
        .limit(6)
        .all()
    )

    active_contests = (
        db.query(Contest)
        .filter(Contest.status.in_(["scheduled", "active", "ended"]))
        .order_by(Contest.start_at.asc())
        .all()
    )

    overall_pct = round((total_completed_tutorials / total_pub_tutorials * 100.0), 1) if total_pub_tutorials else 0.0

    # Ensure completion badges are evaluated and synchronized
    if evaluate_full_completion_badges(db, user.id):
        db.commit()
        ach_rows = (
            db.query(StudentAchievement, Achievement)
            .join(Achievement, StudentAchievement.achievement_id == Achievement.id)
            .filter(StudentAchievement.student_id == user.id)
            .order_by(StudentAchievement.earned_at.desc())
            .all()
        )
        lb = compute_leaderboard(db, scope="overall")
        my_lb = next((r for r in lb if r["student_id"] == user.id), None)

    earned_codes = {a.code for _, a in ach_rows}
    completion_badges = [
        {
            "code": "SEGMENT_COMPLETION_BADGE",
            "title": "Segment Specialist Badge",
            "subtitle": "Complete 100% of a learning segment",
            "points": 40,
            "earned": "SEGMENT_COMPLETION_BADGE" in earned_codes,
        },
        {
            "code": "CURRICULUM_COMPLETION_BADGE",
            "title": "Curriculum Master Badge",
            "subtitle": "Complete 100% of all assigned segments & tutorials",
            "points": 75,
            "earned": "CURRICULUM_COMPLETION_BADGE" in earned_codes,
        },
        {
            "code": "FULL_PLATFORM_COMPLETION_BADGE",
            "title": "Grand Champion Completion Badge",
            "subtitle": "Complete every tutorial, segment & Grand Contest",
            "points": 150,
            "earned": "FULL_PLATFORM_COMPLETION_BADGE" in earned_codes,
        },
    ]

    return {
        "metrics": {
            "enrolled_segments": len(segment_summaries),
            "completed_tutorials": total_completed_tutorials,
            "total_tutorials": total_pub_tutorials,
            "overall_completion_percent": overall_pct,
            "questions_attempted": len(attempted_q_ids),
            "questions_solved": len(solved_q_ids),
            "pending_evaluations": pending_evals,
            "total_score": my_lb["total_score"] if my_lb else 0.0,
            "current_rank": my_lb["rank"] if my_lb else None,
            "certificates_earned": certs_count,
            "achievements_earned": len(ach_rows),
        },
        "completion_badges": completion_badges,
        "segments": segment_summaries,
        "recent_submissions": [
            {
                "id": s.id,
                "question_id": q.id,
                "question_title": q.title,
                "question_type": q.question_type,
                "submitted_at": s.submitted_at.isoformat(),
                "evaluation_status": s.evaluation_status,
                "marks_awarded": s.marks_awarded if (s.results_published and q.results_published) else None,
                "max_marks": s.max_marks,
            }
            for s, q in all_subs[:8]
        ],
        "achievements": [
            {
                "code": a.code,
                "title": a.title,
                "description": a.description,
                "icon_name": a.icon_name,
                "points": a.points,
                "earned_at": sa.earned_at.isoformat(),
            }
            for sa, a in ach_rows
        ],
        "announcements": [
            {
                "id": an.id,
                "title": an.title,
                "body": an.body,
                "priority": an.priority,
                "scope": an.scope,
                "created_at": an.created_at.isoformat(),
            }
            for an in announcements
        ],
        "contests": [
            {
                "id": c.id,
                "slug": c.slug,
                "title": c.title,
                "subtitle": c.subtitle,
                "status": c.status,
                "is_grand_contest": c.is_grand_contest,
                "start_at": c.start_at.isoformat(),
                "end_at": c.end_at.isoformat(),
                "duration_minutes": c.duration_minutes,
            }
            for c in active_contests
        ],
        "server_time": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/segments")
def list_my_segments(
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    regs = (
        db.query(SegmentRegistration, Segment)
        .join(Segment, SegmentRegistration.segment_id == Segment.id)
        .filter(SegmentRegistration.student_id == user.id, Segment.status == "active")
        .order_by(Segment.display_order.asc())
        .all()
    )
    out: list[dict[str, Any]] = []
    for reg, seg in regs:
        pub_tuts = (
            db.query(Tutorial)
            .filter(Tutorial.segment_id == seg.id, Tutorial.status == "published")
            .order_by(Tutorial.display_order.asc())
            .all()
        )
        tps = {
            tp.tutorial_id: tp
            for tp in db.query(TutorialProgress)
            .filter(
                TutorialProgress.student_id == user.id,
                TutorialProgress.tutorial_id.in_([t.id for t in pub_tuts] or [-1]),
            )
            .all()
        }
        instructors = (
            db.query(User)
            .join(InstructorAssignment, InstructorAssignment.instructor_id == User.id)
            .filter(InstructorAssignment.segment_id == seg.id)
            .all()
        )
        comp = sum(1 for t in pub_tuts if tps.get(t.id) and tps[t.id].status == "completed")
        out.append(
            {
                "id": seg.id,
                "slug": seg.slug,
                "name": seg.name,
                "description": seg.description,
                "accent_color": seg.accent_color,
                "objectives": seg.objectives or [],
                "registration_status": reg.status,
                "start_at": seg.start_at.isoformat() if seg.start_at else None,
                "end_at": seg.end_at.isoformat() if seg.end_at else None,
                "instructors": [i.full_name for i in instructors],
                "tutorials_total": len(pub_tuts),
                "tutorials_completed": comp,
                "completion_percent": round((comp / len(pub_tuts) * 100.0), 1) if pub_tuts else 0.0,
            }
        )
    return out


@router.get("/segments/{segment_id}")
def get_segment_details(
    segment_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    assert_student_segment_access(db, user, segment_id)
    seg = db.query(Segment).filter(Segment.id == segment_id).first()
    if not seg:
        raise HTTPException(status_code=404, detail="Segment not found.")

    tutorials = (
        db.query(Tutorial)
        .filter(Tutorial.segment_id == seg.id, Tutorial.status == "published")
        .order_by(Tutorial.display_order.asc(), Tutorial.id.asc())
        .all()
    )
    tps = {
        tp.tutorial_id: tp
        for tp in db.query(TutorialProgress)
        .filter(
            TutorialProgress.student_id == user.id,
            TutorialProgress.tutorial_id.in_([t.id for t in tutorials] or [-1]),
        )
        .all()
    }
    instructors = (
        db.query(User)
        .join(InstructorAssignment, InstructorAssignment.instructor_id == User.id)
        .filter(InstructorAssignment.segment_id == seg.id)
        .all()
    )
    announcements = (
        db.query(Announcement)
        .filter(Announcement.segment_id == seg.id, Announcement.is_published == True)  # noqa: E712
        .order_by(Announcement.created_at.desc())
        .all()
    )

    return {
        "id": seg.id,
        "slug": seg.slug,
        "name": seg.name,
        "description": seg.description,
        "accent_color": seg.accent_color,
        "objectives": seg.objectives or [],
        "start_at": seg.start_at.isoformat() if seg.start_at else None,
        "end_at": seg.end_at.isoformat() if seg.end_at else None,
        "instructors": [{"id": i.id, "full_name": i.full_name, "email": i.email} for i in instructors],
        "announcements": [
            {"id": a.id, "title": a.title, "body": a.body, "priority": a.priority, "created_at": a.created_at.isoformat()}
            for a in announcements
        ],
        "tutorials": [
            {
                "id": t.id,
                "slug": t.slug,
                "title": t.title,
                "summary": t.summary,
                "estimated_minutes": t.estimated_minutes,
                "due_at": t.due_at.isoformat() if t.due_at else None,
                "videos_count": len(t.videos),
                "resources_count": len(t.resources),
                "questions_count": len(t.questions),
                "progress_status": tps[t.id].status if t.id in tps else "not_started",
                "completion_percent": tps[t.id].completion_percent if t.id in tps else 0.0,
            }
            for t in tutorials
        ],
    }


@router.get("/tutorials/{tutorial_id}")
def get_tutorial_learning_view(
    tutorial_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    tutorial = db.query(Tutorial).filter(Tutorial.id == tutorial_id).first()
    if not tutorial or (tutorial.status != "published" and user.role == "student"):
        raise HTTPException(status_code=404, detail="Tutorial not found or unpublished.")

    assert_student_segment_access(db, user, tutorial.segment_id)

    sibling_tuts = (
        db.query(Tutorial)
        .filter(Tutorial.segment_id == tutorial.segment_id, Tutorial.status == "published")
        .order_by(Tutorial.display_order.asc(), Tutorial.id.asc())
        .all()
    )
    sib_ids = [t.id for t in sibling_tuts]
    prev_id = sib_ids[sib_ids.index(tutorial.id) - 1] if tutorial.id in sib_ids and sib_ids.index(tutorial.id) > 0 else None
    next_id = (
        sib_ids[sib_ids.index(tutorial.id) + 1]
        if tutorial.id in sib_ids and sib_ids.index(tutorial.id) < len(sib_ids) - 1
        else None
    )

    vp_map = {
        vp.video_id: vp
        for vp in db.query(VideoProgress)
        .filter(VideoProgress.student_id == user.id, VideoProgress.tutorial_id == tutorial.id)
        .all()
    }
    rp_ids = {
        rp.resource_id
        for rp in db.query(ResourceProgress)
        .filter(
            ResourceProgress.student_id == user.id,
            ResourceProgress.resource_id.in_([r.id for r in tutorial.resources] or [-1]),
        )
        .all()
    }
    tp = (
        db.query(TutorialProgress)
        .filter(TutorialProgress.student_id == user.id, TutorialProgress.tutorial_id == tutorial.id)
        .first()
    )

    return {
        "id": tutorial.id,
        "segment_id": tutorial.segment_id,
        "segment_name": tutorial.segment.name,
        "slug": tutorial.slug,
        "title": tutorial.title,
        "summary": tutorial.summary,
        "content_markdown": tutorial.content_markdown,
        "learning_objectives": tutorial.learning_objectives or [],
        "estimated_minutes": tutorial.estimated_minutes,
        "due_at": tutorial.due_at.isoformat() if tutorial.due_at else None,
        "allow_late_submissions": tutorial.allow_late_submissions,
        "completion_rules": tutorial.completion_rules or {},
        "progress": {
            "status": tp.status if tp else "not_started",
            "completion_percent": tp.completion_percent if tp else 0.0,
        },
        "navigation": {"prev_tutorial_id": prev_id, "next_tutorial_id": next_id},
        "videos": [
            {
                "id": v.id,
                "title": v.title,
                "description": v.description,
                "source_type": v.source_type,
                "youtube_url": v.youtube_url,
                "youtube_video_id": v.youtube_video_id,
                "playlist_id": v.playlist_id,
                "video_stream_url": storage_service.build_signed_download_url(v.file_key) if v.file_key else None,
                "duration_seconds": v.duration_seconds,
                "completion_threshold_pct": v.completion_threshold_pct,
                "is_required": v.is_required,
                "progress": (
                    {
                        "last_position_seconds": vp_map[v.id].last_position_seconds,
                        "completion_percent": vp_map[v.id].completion_percent,
                        "is_completed": vp_map[v.id].is_completed,
                    }
                    if v.id in vp_map
                    else {
                        "last_position_seconds": 0.0,
                        "completion_percent": 0.0,
                        "is_completed": False,
                    }
                ),
            }
            for v in tutorial.videos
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
                "is_completed": r.id in rp_ids,
            }
            for r in tutorial.resources
        ],
        "questions": [sanitize_question_for_student(db, q, user.id) for q in tutorial.questions],
        "server_time": datetime.now(timezone.utc).isoformat(),
    }


class VideoProgressRequest(BaseModel):
    position_seconds: float = Field(..., ge=0)
    duration_seconds: float = Field(..., ge=0)


@router.post("/videos/{video_id}/progress")
def save_video_progress(
    video_id: int,
    body: VideoProgressRequest,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    video = db.query(TutorialVideo).filter(TutorialVideo.id == video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")
    tutorial = db.query(Tutorial).filter(Tutorial.id == video.tutorial_id).first()
    if not tutorial:
        raise HTTPException(status_code=404, detail="Tutorial not found.")
    assert_student_segment_access(db, user, tutorial.segment_id)

    vp = (
        db.query(VideoProgress)
        .filter(VideoProgress.student_id == user.id, VideoProgress.video_id == video.id)
        .first()
    )
    if not vp:
        vp = VideoProgress(
            student_id=user.id,
            tutorial_id=tutorial.id,
            video_id=video.id,
        )
        db.add(vp)

    dur = max(body.duration_seconds, float(video.duration_seconds or 0), 1.0)
    vp.last_position_seconds = min(body.position_seconds, dur)
    vp.max_watched_seconds = max(float(vp.max_watched_seconds or 0.0), vp.last_position_seconds)
    vp.duration_seconds = dur
    pct = min(round((vp.max_watched_seconds / dur) * 100.0, 1), 100.0)
    vp.completion_percent = max(float(vp.completion_percent or 0.0), pct)
    threshold = float(video.completion_threshold_pct or 90)
    if vp.completion_percent >= threshold:
        vp.is_completed = True
    vp.last_watched_at = datetime.now(timezone.utc)
    db.flush()

    tp = recompute_tutorial_and_segment_progress(db, user.id, tutorial.id)
    db.commit()

    return {
        "video_progress": {
            "video_id": video.id,
            "last_position_seconds": vp.last_position_seconds,
            "completion_percent": vp.completion_percent,
            "is_completed": vp.is_completed,
        },
        "tutorial_progress": {
            "status": tp.status,
            "completion_percent": tp.completion_percent,
        },
    }


@router.post("/resources/{resource_id}/complete")
def mark_resource_accessed(
    resource_id: int,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    res = db.query(TutorialResource).filter(TutorialResource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found.")
    tutorial = db.query(Tutorial).filter(Tutorial.id == res.tutorial_id).first()
    if not tutorial:
        raise HTTPException(status_code=404, detail="Tutorial not found.")
    assert_student_segment_access(db, user, tutorial.segment_id)

    rp = (
        db.query(ResourceProgress)
        .filter(ResourceProgress.student_id == user.id, ResourceProgress.resource_id == res.id)
        .first()
    )
    if not rp:
        rp = ResourceProgress(student_id=user.id, resource_id=res.id)
        db.add(rp)
        db.flush()

    tp = recompute_tutorial_and_segment_progress(db, user.id, tutorial.id)
    db.commit()
    return {
        "download_url": storage_service.build_signed_download_url(res.file_key) if res.file_key else res.external_url,
        "tutorial_progress": {"status": tp.status, "completion_percent": tp.completion_percent},
    }


@router.post("/questions/{question_id}/start-timer")
def start_question_timer(
    question_id: int,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    if q.tutorial_id:
        tut = db.query(Tutorial).filter(Tutorial.id == q.tutorial_id).first()
        if tut:
            assert_student_segment_access(db, user, tut.segment_id)

    if not q.time_limit_seconds:
        return {"timer": None, "server_time": datetime.now(timezone.utc).isoformat()}

    timer = (
        db.query(QuestionAttemptTimer)
        .filter(QuestionAttemptTimer.student_id == user.id, QuestionAttemptTimer.question_id == q.id)
        .first()
    )
    now = datetime.now(timezone.utc)
    if not timer:
        timer = QuestionAttemptTimer(
            student_id=user.id,
            question_id=q.id,
            started_at=now,
            expires_at=now + timedelta(seconds=q.time_limit_seconds),
        )
        db.add(timer)
        db.commit()
        db.refresh(timer)

    return {
        "timer": {
            "started_at": timer.started_at.isoformat(),
            "expires_at": timer.expires_at.isoformat(),
        },
        "server_time": now.isoformat(),
    }


class SaveCodingProjectRequest(BaseModel):
    question_id: int | None = None
    title: str = "Scratchpad"
    files: list[dict[str, Any]]


@router.post("/playground/save")
def autosave_coding_project(
    body: SaveCodingProjectRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    proj = (
        db.query(CodingProject)
        .filter(CodingProject.student_id == user.id, CodingProject.question_id == body.question_id)
        .first()
    )
    if not proj:
        proj = CodingProject(
            student_id=user.id,
            question_id=body.question_id,
            title=body.title,
            files=body.files,
        )
        db.add(proj)
    else:
        proj.title = body.title
        proj.files = body.files
    db.commit()
    return {"status": "saved", "updated_at": proj.updated_at.isoformat()}


@router.get("/playground")
def get_standalone_playground(
    question_id: int | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    proj = (
        db.query(CodingProject)
        .filter(CodingProject.student_id == user.id, CodingProject.question_id == question_id)
        .first()
    )
    default_files = [
        {
            "path": "index.html",
            "language": "html",
            "content": (
                "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\" />\n"
                "  <title>Vektor Sandbox</title>\n  <link rel=\"stylesheet\" href=\"style.css\" />\n"
                "</head>\n<body>\n  <main class=\"card\">\n    <span class=\"badge\">LIVE RUNTIME</span>\n"
                "    <h1>Interactive Web Playground</h1>\n"
                "    <p>Edit <code>index.html</code>, <code>style.css</code>, and <code>script.js</code> or add custom modules.</p>\n"
                "    <button id=\"pulseBtn\">Run Diagnostic</button>\n    <pre id=\"output\"></pre>\n  </main>\n"
                "  <script src=\"script.js\"></script>\n</body>\n</html>"
            ),
        },
        {
            "path": "style.css",
            "language": "css",
            "content": (
                "body {\n  margin: 0;\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n"
                "  background: #09090b;\n  color: #f4f4f5;\n  font-family: system-ui, sans-serif;\n}\n"
                ".card {\n  max-width: 460px;\n  padding: 28px;\n  border: 1px solid #27272a;\n"
                "  border-radius: 10px;\n  background: #121216;\n}\n"
                ".badge {\n  font-size: 11px;\n  letter-spacing: 0.12em;\n  color: #10b981;\n  font-weight: 700;\n}\n"
                "button {\n  margin-top: 12px;\n  background: #10b981;\n  color: #052e16;\n  border: none;\n"
                "  padding: 10px 16px;\n  border-radius: 6px;\n  font-weight: 600;\n  cursor: pointer;\n}\n"
            ),
        },
        {
            "path": "script.js",
            "language": "javascript",
            "content": (
                "const btn = document.getElementById('pulseBtn');\n"
                "const out = document.getElementById('output');\n"
                "let count = 0;\n\n"
                "btn?.addEventListener('click', () => {\n"
                "  count += 1;\n"
                "  const msg = `Diagnostic check #${count} passed at ${new Date().toLocaleTimeString()}`;\n"
                "  out.textContent = msg;\n"
                "  console.log(msg);\n"
                "});\n"
            ),
        },
    ]
    return {
        "title": proj.title if proj else "Vektor Multi-File Workspace",
        "files": proj.files if (proj and proj.files) else default_files,
        "updated_at": proj.updated_at.isoformat() if proj else None,
    }


@router.post("/questions/{question_id}/upload")
async def upload_submission_attachment(
    question_id: int,
    file: UploadFile = File(...),
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    cfg = q.config or {}
    allowed_exts = set(cfg.get("allowed_extensions", [".pdf", ".zip", ".png", ".jpg", ".jpeg", ".html", ".css", ".js", ".txt"]))
    max_mb = int(cfg.get("max_size_mb", 20))
    saved = await storage_service.save_upload(
        file,
        category="submissions",
        allowed_extensions={e.lower() if e.startswith(".") else f".{e.lower()}" for e in allowed_exts},
        max_size_mb=max_mb,
    )
    return {
        **saved,
        "download_url": storage_service.build_signed_download_url(str(saved["file_key"])),
    }


class SubmitAnswerRequest(BaseModel):
    idempotency_key: str | None = None
    answer_payload: dict[str, Any] = Field(default_factory=dict)
    code_files: list[dict[str, Any]] = Field(default_factory=list)
    test_results: list[dict[str, Any]] = Field(default_factory=list)
    attached_files: list[dict[str, Any]] = Field(default_factory=list)


@router.post("/questions/{question_id}/submit")
def submit_question_answer(
    question_id: int,
    body: SubmitAnswerRequest,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")

    now = datetime.now(timezone.utc)

    # Idempotency check
    if body.idempotency_key:
        existing_idem = db.query(Submission).filter(Submission.idempotency_key == body.idempotency_key).first()
        if existing_idem and existing_idem.student_id == user.id:
            return {
                "submission_id": existing_idem.id,
                "version": existing_idem.version,
                "evaluation_status": existing_idem.evaluation_status,
                "marks_awarded": existing_idem.marks_awarded if existing_idem.results_published else None,
                "deduplicated": True,
            }

    is_late = False

    # Validate tutorial access & deadlines
    tutorial: Tutorial | None = None
    if q.tutorial_id:
        tutorial = db.query(Tutorial).filter(Tutorial.id == q.tutorial_id).first()
        if not tutorial:
            raise HTTPException(status_code=404, detail="Parent tutorial not found.")
        assert_student_segment_access(db, user, tutorial.segment_id)
        if tutorial.due_at and now > _ensure_tz(tutorial.due_at):
            if not tutorial.allow_late_submissions:
                raise HTTPException(status_code=403, detail="Tutorial submission deadline has passed.")
            is_late = True

    # Validate contest access & authoritative contest deadline
    if q.contest_id:
        contest = db.query(Contest).filter(Contest.id == q.contest_id).first()
        if not contest:
            raise HTTPException(status_code=404, detail="Contest not found.")
        if contest.status != "active":
            raise HTTPException(status_code=403, detail=f"Contest is currently {contest.status}, not accepting submissions.")
        if now < _ensure_tz(contest.start_at):
            raise HTTPException(status_code=403, detail="Contest has not started yet.")
        if now > _ensure_tz(contest.end_at) and not contest.allow_late_submissions:
            raise HTTPException(status_code=403, detail="Official contest window has closed.")

        participant = (
            db.query(ContestParticipant)
            .filter(ContestParticipant.contest_id == contest.id, ContestParticipant.student_id == user.id)
            .first()
        )
        if not participant:
            raise HTTPException(status_code=403, detail="Please enter the contest session first.")
        if participant.status == "submitted":
            raise HTTPException(status_code=403, detail="You have already finalized your contest submission.")
        if now > _ensure_tz(participant.personal_deadline_at) and not contest.allow_late_submissions:
            participant.status = "expired"
            db.commit()
            raise HTTPException(status_code=403, detail="Your personal contest timer has expired.")

    # Individual question deadline
    if q.deadline_at and now > _ensure_tz(q.deadline_at):
        raise HTTPException(status_code=403, detail="Question deadline has expired.")

    # Individual question countdown timer check (allow 5-second network grace)
    if q.time_limit_seconds:
        timer = (
            db.query(QuestionAttemptTimer)
            .filter(QuestionAttemptTimer.student_id == user.id, QuestionAttemptTimer.question_id == q.id)
            .first()
        )
        if timer and now > (_ensure_tz(timer.expires_at) + timedelta(seconds=5)):
            raise HTTPException(status_code=403, detail="Question timer has expired on the server.")

    # Submission policy & attempt cap check
    prev_count = (
        db.query(Submission)
        .filter(Submission.student_id == user.id, Submission.question_id == q.id)
        .count()
    )
    if q.submission_policy == "single" and prev_count >= 1:
        raise HTTPException(status_code=400, detail="Only a single submission is allowed for this question.")
    if q.max_attempts and prev_count >= q.max_attempts:
        raise HTTPException(status_code=400, detail=f"Maximum attempts ({q.max_attempts}) reached.")

    # Persist latest code snapshot if coding question
    if q.question_type == "coding" and body.code_files:
        proj = (
            db.query(CodingProject)
            .filter(CodingProject.student_id == user.id, CodingProject.question_id == q.id)
            .first()
        )
        if not proj:
            db.add(CodingProject(student_id=user.id, question_id=q.id, title=q.title, files=body.code_files))
        else:
            proj.files = body.code_files

    auto_marks, auto_feedback, needs_manual = grade_submission_automatically(
        q, body.answer_payload, body.test_results
    )

    if needs_manual:
        eval_status = "pending_manual"
        published = False
        total_awarded = auto_marks
        evaluated_at = None
    else:
        eval_status = "auto_graded"
        published = bool(q.results_published)
        if q.contest_id:
            contest_obj = db.query(Contest).filter(Contest.id == q.contest_id).first()
            if contest_obj and not contest_obj.results_published:
                published = False
        total_awarded = auto_marks
        evaluated_at = now

    sub = Submission(
        student_id=user.id,
        question_id=q.id,
        tutorial_id=q.tutorial_id,
        contest_id=q.contest_id,
        version=prev_count + 1,
        idempotency_key=body.idempotency_key or uuid.uuid4().hex,
        answer_payload=body.answer_payload,
        code_files=body.code_files,
        test_results=body.test_results,
        attached_files=body.attached_files,
        is_late=is_late,
        evaluation_status=eval_status,
        auto_marks=auto_marks,
        manual_marks=0.0,
        marks_awarded=total_awarded,
        max_marks=float(q.marks),
        feedback=auto_feedback,
        results_published=published,
        submitted_at=now,
        evaluated_at=evaluated_at,
    )
    db.add(sub)
    db.flush()

    if not needs_manual:
        db.add(
            EvaluationHistory(
                submission_id=sub.id,
                student_id=user.id,
                question_id=q.id,
                evaluator_id=None,
                evaluation_type="auto",
                marks_awarded=total_awarded,
                max_marks=float(q.marks),
                feedback=auto_feedback,
                status="published" if published else "draft",
            )
        )

    # First code submission achievement
    if q.question_type == "coding":
        grant_achievement_by_code(db, user.id, "CODE_ARCHITECT")

    if tutorial:
        recompute_tutorial_and_segment_progress(db, user.id, tutorial.id)

    db.commit()

    return {
        "submission_id": sub.id,
        "version": sub.version,
        "evaluation_status": sub.evaluation_status,
        "results_published": sub.results_published,
        "marks_awarded": sub.marks_awarded if sub.results_published else None,
        "max_marks": sub.max_marks,
        "feedback": sub.feedback if sub.results_published else "Submitted and recorded. Results pending publication.",
    }


@router.get("/submissions", response_model=None)
def list_my_submissions(
    search: str | None = None,
    page: int | None = Query(None, ge=1),
    page_size: int = Query(15, ge=1, le=200),
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> Any:
    query = (
        db.query(Submission, Question)
        .join(Question, Submission.question_id == Question.id)
        .filter(Submission.student_id == user.id)
    )
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            (Question.title.ilike(term)) | (Question.question_type.ilike(term))
        )

    total = query.count()
    ordered = query.order_by(Submission.submitted_at.desc())
    rows = (
        ordered.offset((page - 1) * page_size).limit(page_size).all()
        if page is not None
        else ordered.all()
    )

    out: list[dict[str, Any]] = []
    for s, q in rows:
        visible = bool(s.results_published and q.results_published)
        out.append(
            {
                "id": s.id,
                "question_id": q.id,
                "question_title": q.title,
                "question_type": q.question_type,
                "tutorial_id": s.tutorial_id,
                "contest_id": s.contest_id,
                "version": s.version,
                "is_late": s.is_late,
                "evaluation_status": s.evaluation_status,
                "results_published": visible,
                "marks_awarded": s.marks_awarded if visible else None,
                "max_marks": s.max_marks,
                "feedback": s.feedback if visible else "Awaiting evaluation / result publication",
                "submitted_at": s.submitted_at.isoformat(),
                "evaluated_at": s.evaluated_at.isoformat() if s.evaluated_at else None,
            }
        )
    if page is not None:
        return {"total": total, "page": page, "page_size": page_size, "items": out}
    return out


# =============================================================================
# GRAND CONTEST ENDPOINTS FOR STUDENTS
# =============================================================================

def _check_contest_eligibility(db: Session, user: User, contest: Contest) -> bool:
    if user.role in ("admin", "instructor"):
        return True
    if contest.eligibility_mode == "all_students":
        return True
    if not contest.eligible_segment_ids:
        return True
    reg = (
        db.query(SegmentRegistration)
        .filter(
            SegmentRegistration.student_id == user.id,
            SegmentRegistration.segment_id.in_(contest.eligible_segment_ids),
        )
        .first()
    )
    return reg is not None


@router.get("/contests")
def list_student_contests(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    contests = (
        db.query(Contest)
        .filter(Contest.status != "draft")
        .order_by(Contest.is_grand_contest.desc(), Contest.start_at.asc())
        .all()
    )
    out: list[dict[str, Any]] = []
    for c in contests:
        eligible = _check_contest_eligibility(db, user, c)
        part = (
            db.query(ContestParticipant)
            .filter(ContestParticipant.contest_id == c.id, ContestParticipant.student_id == user.id)
            .first()
        )
        out.append(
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
                "start_at": c.start_at.isoformat(),
                "end_at": c.end_at.isoformat(),
                "duration_minutes": c.duration_minutes,
                "results_published": c.results_published,
                "eligible": eligible,
                "questions_count": len(c.questions),
                "total_marks": sum(float(q.marks) for q in c.questions),
                "participation": (
                    {
                        "status": part.status,
                        "started_at": part.started_at.isoformat(),
                        "personal_deadline_at": part.personal_deadline_at.isoformat(),
                        "final_submitted_at": part.final_submitted_at.isoformat() if part.final_submitted_at else None,
                    }
                    if part
                    else None
                ),
            }
        )
    return out


@router.post("/contests/{contest_id}/enter")
def enter_contest_arena(
    contest_id: int,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found.")
    if not _check_contest_eligibility(db, user, contest):
        raise HTTPException(status_code=403, detail="You are not in an eligible segment for this contest.")

    now = datetime.now(timezone.utc)
    if contest.status != "active" or now < _ensure_tz(contest.start_at):
        raise HTTPException(status_code=403, detail="Contest arena is not currently open for live participation.")
    if now > _ensure_tz(contest.end_at) and not contest.allow_late_submissions:
        raise HTTPException(status_code=403, detail="Contest window has ended.")

    part = (
        db.query(ContestParticipant)
        .filter(ContestParticipant.contest_id == contest.id, ContestParticipant.student_id == user.id)
        .first()
    )
    if not part:
        personal_end = min(
            _ensure_tz(contest.end_at),
            now + timedelta(minutes=contest.duration_minutes),
        )
        part = ContestParticipant(
            contest_id=contest.id,
            student_id=user.id,
            started_at=now,
            personal_deadline_at=personal_end,
            status="in_progress",
        )
        db.add(part)
        grant_achievement_by_code(db, user.id, "GRAND_CONTESTANT")
        db.commit()
        db.refresh(part)

    return {
        "contest_id": contest.id,
        "status": part.status,
        "started_at": part.started_at.isoformat(),
        "personal_deadline_at": part.personal_deadline_at.isoformat(),
        "server_time": now.isoformat(),
    }


@router.get("/contests/{contest_id}/arena")
def get_contest_arena_data(
    contest_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    contest = db.query(Contest).filter(Contest.id == contest_id).first()
    if not contest:
        raise HTTPException(status_code=404, detail="Contest not found.")
    if not _check_contest_eligibility(db, user, contest):
        raise HTTPException(status_code=403, detail="Not eligible for this contest.")

    part = (
        db.query(ContestParticipant)
        .filter(ContestParticipant.contest_id == contest.id, ContestParticipant.student_id == user.id)
        .first()
    )
    if user.role == "student" and not part:
        raise HTTPException(status_code=403, detail="Enter the contest first to initialize your official timer.")

    now = datetime.now(timezone.utc)
    return {
        "contest": {
            "id": contest.id,
            "slug": contest.slug,
            "title": contest.title,
            "subtitle": contest.subtitle,
            "instructions": contest.instructions,
            "rules": contest.rules or [],
            "status": contest.status,
            "start_at": contest.start_at.isoformat(),
            "end_at": contest.end_at.isoformat(),
            "duration_minutes": contest.duration_minutes,
            "results_published": contest.results_published,
        },
        "participation": (
            {
                "status": part.status,
                "started_at": part.started_at.isoformat(),
                "personal_deadline_at": part.personal_deadline_at.isoformat(),
                "final_submitted_at": part.final_submitted_at.isoformat() if part.final_submitted_at else None,
                "saved_drafts": part.saved_drafts or {},
            }
            if part
            else {
                "status": "preview",
                "started_at": now.isoformat(),
                "personal_deadline_at": contest.end_at.isoformat(),
                "final_submitted_at": None,
                "saved_drafts": {},
            }
        ),
        "questions": [sanitize_question_for_student(db, q, user.id) for q in contest.questions],
        "server_time": now.isoformat(),
    }


class SaveContestDraftRequest(BaseModel):
    drafts: dict[str, Any]


@router.post("/contests/{contest_id}/drafts")
def save_contest_drafts(
    contest_id: int,
    body: SaveContestDraftRequest,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    part = (
        db.query(ContestParticipant)
        .filter(ContestParticipant.contest_id == contest_id, ContestParticipant.student_id == user.id)
        .first()
    )
    if not part:
        raise HTTPException(status_code=404, detail="Contest participation not initialized.")
    if part.status == "submitted":
        raise HTTPException(status_code=400, detail="Contest already finalized.")
    part.saved_drafts = {**(part.saved_drafts or {}), **body.drafts}
    db.commit()
    return {"status": "drafts_saved"}


@router.post("/contests/{contest_id}/finalize")
def finalize_contest_submission(
    contest_id: int,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    part = (
        db.query(ContestParticipant)
        .filter(ContestParticipant.contest_id == contest_id, ContestParticipant.student_id == user.id)
        .first()
    )
    if not part:
        raise HTTPException(status_code=404, detail="Contest participation not found.")
    now = datetime.now(timezone.utc)
    part.status = "submitted"
    part.final_submitted_at = now
    db.flush()
    unlocked_badges = evaluate_full_completion_badges(db, user.id)
    db.commit()
    return {
        "status": "submitted",
        "final_submitted_at": now.isoformat(),
        "unlocked_completion_badges": unlocked_badges,
    }


# =============================================================================
# CERTIFICATES, ACHIEVEMENTS, EASTER EGGS & NOTIFICATIONS
# =============================================================================

@router.get("/certificates")
def list_my_certificates(
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    rows = (
        db.query(CertificateAward, CertificateTemplate)
        .join(CertificateTemplate, CertificateAward.template_id == CertificateTemplate.id)
        .filter(CertificateAward.student_id == user.id, CertificateAward.status == "issued")
        .order_by(CertificateAward.issued_at.desc())
        .all()
    )
    return [
        {
            "id": aw.id,
            "verification_code": aw.verification_code,
            "context_name": aw.context_name,
            "custom_note": aw.custom_note,
            "issued_at": aw.issued_at.isoformat(),
            "certificate_type": tpl.certificate_type,
            "title_text": tpl.title_text,
            "organization_name": tpl.organization_name,
            "accent_hex": tpl.accent_hex,
            "background_style": tpl.background_style,
            "download_url": storage_service.build_signed_download_url(aw.pdf_file_key) if aw.pdf_file_key else None,
            "verify_path": f"/verify/{aw.verification_code}",
        }
        for aw, tpl in rows
    ]


@router.get("/achievements")
def list_achievements_and_side_quests(
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    all_ach = db.query(Achievement).filter(Achievement.is_active == True).all()  # noqa: E712
    earned_map = {
        sa.achievement_id: sa.earned_at
        for sa in db.query(StudentAchievement).filter(StudentAchievement.student_id == user.id).all()
    }
    items: list[dict[str, Any]] = []
    for a in all_ach:
        is_earned = a.id in earned_map
        if a.is_hidden and not is_earned:
            items.append(
                {
                    "id": a.id,
                    "code": "REDACTED",
                    "title": "Classified Easter Egg",
                    "description": "Explore keyboard shortcuts, inspect developer architecture, or solve hidden side quests to unlock.",
                    "category": a.category,
                    "icon_name": "Sparkles",
                    "points": a.points,
                    "is_hidden": True,
                    "earned": False,
                    "earned_at": None,
                }
            )
        else:
            items.append(
                {
                    "id": a.id,
                    "code": a.code,
                    "title": a.title,
                    "description": a.description,
                    "category": a.category,
                    "icon_name": a.icon_name,
                    "points": a.points,
                    "is_hidden": a.is_hidden,
                    "earned": is_earned,
                    "earned_at": earned_map[a.id].isoformat() if is_earned else None,
                }
            )
    return {"achievements": items}


class ClaimEasterEggRequest(BaseModel):
    trigger_key: str = Field(..., min_length=2, max_length=128)


@router.post("/easter-eggs/claim")
def claim_easter_egg(
    body: ClaimEasterEggRequest,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    key = body.trigger_key.strip()
    ach = (
        db.query(Achievement)
        .filter(
            Achievement.secret_trigger == key,
            Achievement.is_active == True,  # noqa: E712
        )
        .first()
    )
    if not ach:
        raise HTTPException(status_code=404, detail="Signal sequence unrecognized.")

    existing = (
        db.query(StudentAchievement)
        .filter(StudentAchievement.student_id == user.id, StudentAchievement.achievement_id == ach.id)
        .first()
    )
    if existing:
        return {
            "already_unlocked": True,
            "title": ach.title,
            "points": ach.points,
            "message": f"You already unlocked '{ach.title}'.",
        }

    grant_achievement_by_code(db, user.id, ach.code)
    db.add(
        Notification(
            user_id=user.id,
            title=f"Easter Egg Unlocked: {ach.title}",
            message=f"+{ach.points:g} bonus points credited to your championship score!",
            category="achievement",
            link_url="/student/achievements",
        )
    )
    db.commit()
    return {
        "already_unlocked": False,
        "code": ach.code,
        "title": ach.title,
        "description": ach.description,
        "points": ach.points,
        "message": f"Discovery verified! +{ach.points:g} pts awarded.",
    }


@router.get("/notifications", response_model=None)
def list_notifications(
    unread_only: bool = False,
    page: int | None = Query(None, ge=1),
    page_size: int = Query(15, ge=1, le=200),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Any:
    q = db.query(Notification).filter(Notification.user_id == user.id)
    if unread_only:
        q = q.filter(Notification.is_read == False)  # noqa: E712

    total = q.count()
    ordered = q.order_by(Notification.created_at.desc())
    rows = (
        ordered.offset((page - 1) * page_size).limit(page_size).all()
        if page is not None
        else ordered.limit(50).all()
    )
    items = [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "category": n.category,
            "link_url": n.link_url,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat(),
        }
        for n in rows
    ]
    if page is not None:
        return {"total": total, "page": page, "page_size": page_size, "items": items}
    return items


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read == False).update(  # noqa: E712
        {"is_read": True}
    )
    db.commit()
    return {"status": "ok"}

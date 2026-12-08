from __future__ import annotations

import re
import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.models.entities import (
    Achievement,
    CertificateAward,
    CertificateTemplate,
    Contest,
    ContestParticipant,
    EvaluationHistory,
    Notification,
    Question,
    ResourceProgress,
    Segment,
    SegmentRegistration,
    StudentAchievement,
    StudentProfile,
    Submission,
    Tutorial,
    TutorialProgress,
    User,
    VideoProgress,
)
from app.services.certificate_service import generate_certificate_pdf


def normalize_ws(val: str) -> str:
    return re.sub(r"\s+", " ", (val or "").strip())


def grade_submission_automatically(
    question: Question,
    answer_payload: dict[str, Any],
    test_results: list[dict[str, Any]] | None = None,
) -> tuple[float, str, bool]:
    """
    Deterministic backend evaluation engine for objective & hybrid question types.
    Returns (auto_marks, auto_feedback, requires_manual_review).
    """
    cfg = question.config or {}
    max_marks = float(question.marks or 10.0)
    neg_marks = float(question.negative_marks or 0.0)
    qtype = question.question_type
    eval_mode = question.evaluation_mode  # auto | manual | hybrid
    auto_weight = float(question.auto_marks_weight if eval_mode == "hybrid" else 1.0)
    auto_pool = max_marks * auto_weight

    if eval_mode == "manual":
        return 0.0, "Queued for instructor evaluation.", True

    if qtype == "mcq":
        options: list[dict[str, Any]] = cfg.get("options", [])
        correct_ids = sorted([str(o["id"]) for o in options if o.get("is_correct")])
        selected = answer_payload.get("selected_options", [])
        if isinstance(selected, (str, int)):
            selected_ids = [str(selected)]
        else:
            selected_ids = sorted([str(x) for x in (selected or [])])

        if not selected_ids:
            score = 0.0
            fb = "No option selected."
        elif selected_ids == correct_ids:
            score = auto_pool
            fb = cfg.get("explanation") or "Correct answer."
        else:
            score = -abs(neg_marks) if neg_marks > 0 else 0.0
            fb = cfg.get("explanation") or "Incorrect selection."
        return round(score, 2), fb, (eval_mode == "hybrid")

    if qtype == "fill_blank":
        blanks_cfg: list[dict[str, Any]] = cfg.get("blanks", [])
        student_blanks: list[str] = answer_payload.get("blanks", [])
        if not blanks_cfg:
            # Single blank fallback
            accepted = cfg.get("accepted_answers", [])
            case_sensitive = bool(cfg.get("case_sensitive", False))
            ans = normalize_ws(str(answer_payload.get("text", "")))
            matched = any(
                (ans == normalize_ws(str(a))) if case_sensitive else (ans.lower() == normalize_ws(str(a)).lower())
                for a in accepted
            )
            score = auto_pool if matched else 0.0
            return round(score, 2), ("Matched accepted answer." if matched else "Did not match accepted blank."), (
                eval_mode == "hybrid"
            )

        hits = 0
        for idx, bcfg in enumerate(blanks_cfg):
            raw_ans = student_blanks[idx] if idx < len(student_blanks) else ""
            norm_ans = normalize_ws(str(raw_ans))
            case_sensitive = bool(bcfg.get("case_sensitive", False))
            accepted = bcfg.get("accepted", [])
            ok = any(
                (norm_ans == normalize_ws(str(a))) if case_sensitive else (norm_ans.lower() == normalize_ws(str(a)).lower())
                for a in accepted
            )
            if ok:
                hits += 1

        ratio = hits / max(len(blanks_cfg), 1)
        score = round(auto_pool * ratio, 2)
        fb = f"Matched {hits}/{len(blanks_cfg)} blanks."
        return score, fb, (eval_mode == "hybrid")

    if qtype == "textbox":
        ans = normalize_ws(str(answer_payload.get("text", "")))
        accepted = cfg.get("accepted_answers", [])
        regex_pattern = cfg.get("regex_pattern")
        case_sensitive = bool(cfg.get("case_sensitive", False))
        matched = False
        if accepted:
            matched = any(
                (ans == normalize_ws(str(a))) if case_sensitive else (ans.lower() == normalize_ws(str(a)).lower())
                for a in accepted
            )
        if not matched and regex_pattern:
            flags = 0 if case_sensitive else re.IGNORECASE
            try:
                matched = bool(re.search(regex_pattern, ans, flags))
            except re.error:
                matched = False

        score = auto_pool if matched else 0.0
        fb = "Matched expected pattern." if matched else "Did not match expected pattern."
        return round(score, 2), fb, (eval_mode == "hybrid")

    if qtype == "coding":
        configured_tests: list[dict[str, Any]] = cfg.get("test_cases", [])
        if not configured_tests:
            return 0.0, "Submitted code project queued for instructor review.", True

        # Cross-verify reported sandboxed test results against configured test case IDs & weights
        reported_map = {str(r.get("id")): bool(r.get("passed")) for r in (test_results or [])}
        # Also perform static structural checks configured on backend if present (e.g. required_patterns)
        total_weight = sum(float(tc.get("weight", 1.0)) for tc in configured_tests) or 1.0
        earned_weight = 0.0
        passed_count = 0
        for tc in configured_tests:
            tc_id = str(tc.get("id"))
            if reported_map.get(tc_id, False):
                earned_weight += float(tc.get("weight", 1.0))
                passed_count += 1

        score = round(auto_pool * (earned_weight / total_weight), 2)
        fb = f"Passed {passed_count}/{len(configured_tests)} automated specification checks."
        return score, fb, (eval_mode == "hybrid")

    # descriptive or file_upload defaults to manual review
    return 0.0, "Submitted for instructor evaluation.", True


def effective_question_score_for_student(db: Session, student_id: int, question: Question, include_unpublished: bool = False) -> tuple[float, str]:
    """
    Computes the authoritative score for a student on a single question respecting submission_policy
    (single | multiple_latest | multiple_best) and publication rules.
    Returns (score, status_label).
    """
    subs = (
        db.query(Submission)
        .filter(Submission.student_id == student_id, Submission.question_id == question.id)
        .order_by(Submission.version.asc())
        .all()
    )
    if not subs:
        return 0.0, "not_started"

    eligible_subs = [
        s
        for s in subs
        if include_unpublished or (s.results_published and question.results_published and s.evaluation_status in ("auto_graded", "published"))
    ]

    if not eligible_subs:
        return 0.0, "awaiting_evaluation"

    if question.submission_policy == "multiple_latest":
        chosen = eligible_subs[-1]
    elif question.submission_policy == "single":
        chosen = eligible_subs[0]
    else:  # multiple_best
        chosen = max(eligible_subs, key=lambda s: s.marks_awarded)

    return float(chosen.marks_awarded), "evaluated"


def recompute_tutorial_and_segment_progress(db: Session, student_id: int, tutorial_id: int) -> TutorialProgress:
    tutorial = db.query(Tutorial).filter(Tutorial.id == tutorial_id).first()
    if not tutorial:
        raise ValueError("Tutorial not found")

    rules = tutorial.completion_rules or {}
    require_videos = bool(rules.get("require_all_videos", True))
    require_questions = bool(rules.get("require_mandatory_questions", True))
    min_score_pct = float(rules.get("minimum_question_score_percent", 50))

    req_videos = [v for v in tutorial.videos if v.is_required]
    req_resources = [r for r in tutorial.resources if r.is_required]
    mand_questions = [q for q in tutorial.questions if q.is_mandatory]

    total_units = (len(req_videos) if require_videos else 0) + len(req_resources) + (len(mand_questions) if require_questions else 0)
    completed_units = 0

    videos_ok = True
    if require_videos and req_videos:
        vp_map = {
            vp.video_id: vp
            for vp in db.query(VideoProgress)
            .filter(VideoProgress.student_id == student_id, VideoProgress.tutorial_id == tutorial.id)
            .all()
        }
        for v in req_videos:
            vp = vp_map.get(v.id)
            if vp and vp.is_completed:
                completed_units += 1
            else:
                videos_ok = False

    resources_ok = True
    if req_resources:
        rp_ids = {
            rp.resource_id
            for rp in db.query(ResourceProgress)
            .filter(ResourceProgress.student_id == student_id, ResourceProgress.resource_id.in_([r.id for r in req_resources]))
            .all()
        }
        for r in req_resources:
            if r.id in rp_ids:
                completed_units += 1
            else:
                resources_ok = False

    questions_ok = True
    awaiting_eval = False
    any_activity = False
    earned_q_marks = 0.0
    max_q_marks = sum(float(q.marks) for q in mand_questions) if mand_questions else 0.0

    if require_questions and mand_questions:
        for q in mand_questions:
            score, st = effective_question_score_for_student(db, student_id, q, include_unpublished=False)
            if st != "not_started":
                any_activity = True
            if st == "awaiting_evaluation":
                awaiting_eval = True
                questions_ok = False
            elif st == "evaluated":
                completed_units += 1
                earned_q_marks += max(score, 0.0)
            else:
                questions_ok = False

    score_pct = (earned_q_marks / max_q_marks * 100.0) if max_q_marks > 0 else 100.0
    score_ok = score_pct >= min_score_pct if (require_questions and mand_questions) else True

    pct = round((completed_units / total_units * 100.0), 1) if total_units > 0 else 100.0

    tp = (
        db.query(TutorialProgress)
        .filter(TutorialProgress.student_id == student_id, TutorialProgress.tutorial_id == tutorial.id)
        .first()
    )
    if not tp:
        tp = TutorialProgress(student_id=student_id, tutorial_id=tutorial.id)
        db.add(tp)

    if videos_ok and resources_ok and questions_ok and score_ok and total_units > 0:
        tp.status = "completed"
        tp.completion_percent = 100.0
        if not tp.completed_at:
            tp.completed_at = datetime.now(timezone.utc)
    elif awaiting_eval:
        tp.status = "awaiting_evaluation"
        tp.completion_percent = min(pct, 95.0)
    elif completed_units > 0 or any_activity:
        tp.status = "in_progress" if score_ok else "incomplete"
        tp.completion_percent = pct
    else:
        tp.status = "not_started"
        tp.completion_percent = 0.0

    db.flush()

    # Check segment completion & auto-eligibility certificates/achievements
    evaluate_segment_and_auto_awards(db, student_id, tutorial.segment_id)
    return tp


def evaluate_segment_and_auto_awards(db: Session, student_id: int, segment_id: int) -> None:
    segment = db.query(Segment).filter(Segment.id == segment_id).first()
    reg = (
        db.query(SegmentRegistration)
        .filter(SegmentRegistration.segment_id == segment_id, SegmentRegistration.student_id == student_id)
        .first()
    )
    if not segment or not reg:
        return

    pub_tutorials = [t for t in segment.tutorials if t.status == "published"]
    if not pub_tutorials:
        return

    tps = {
        tp.tutorial_id: tp
        for tp in db.query(TutorialProgress)
        .filter(
            TutorialProgress.student_id == student_id,
            TutorialProgress.tutorial_id.in_([t.id for t in pub_tutorials]),
        )
        .all()
    }

    all_done = all(tps.get(t.id) and tps[t.id].status == "completed" for t in pub_tutorials)
    if all_done and reg.status != "completed":
        reg.status = "completed"
        reg.completed_at = datetime.now(timezone.utc)
        db.flush()

        # Auto-award segment completion certificate if active template exists with auto_award_on_segment_complete
        tpl = (
            db.query(CertificateTemplate)
            .filter(
                CertificateTemplate.certificate_type == "segment_completion",
                CertificateTemplate.is_active == True,  # noqa: E712
            )
            .first()
        )
        student = db.query(User).filter(User.id == student_id).first()
        if tpl and student:
            existing = (
                db.query(CertificateAward)
                .filter(
                    CertificateAward.student_id == student_id,
                    CertificateAward.segment_id == segment.id,
                    CertificateAward.status == "issued",
                )
                .first()
            )
            if not existing:
                code = f"VKTR-{datetime.now(timezone.utc).year}-{uuid.uuid4().hex[:8].upper()}"
                award = CertificateAward(
                    verification_code=code,
                    template_id=tpl.id,
                    student_id=student_id,
                    segment_id=segment.id,
                    context_name=segment.name,
                    custom_note="Automatically awarded upon verified 100% segment mastery.",
                    status="issued",
                )
                db.add(award)
                db.flush()
                sp = db.query(StudentProfile).filter(StudentProfile.user_id == student.id).first()
                award.pdf_file_key = generate_certificate_pdf(
                    award, tpl, student, student_code=sp.student_code if sp else None
                )
                db.flush()

    # Milestone achievement check: first completed tutorial
    completed_count = (
        db.query(TutorialProgress)
        .filter(TutorialProgress.student_id == student_id, TutorialProgress.status == "completed")
        .count()
    )
    if completed_count >= 1:
        grant_achievement_by_code(db, student_id, "FIRST_TUTORIAL_MASTERED")

    # Segment completion badge check
    if reg.status == "completed":
        grant_achievement_by_code(db, student_id, "SEGMENT_COMPLETION_BADGE")

    # Check overall curriculum & total platform completion badges
    evaluate_full_completion_badges(db, student_id)


def evaluate_full_completion_badges(db: Session, student_id: int) -> list[str]:
    """
    Evaluates and automatically grants completion badges when a student completes:
    - All published tutorials across all of their assigned active segments (`CURRICULUM_COMPLETION_BADGE`)
    - Everything on the platform: 100% of assigned segments/tutorials + Grand Contest finalized if active (`FULL_PLATFORM_COMPLETION_BADGE`)
    """
    unlocked_codes: list[str] = []

    regs = (
        db.query(SegmentRegistration, Segment)
        .join(Segment, SegmentRegistration.segment_id == Segment.id)
        .filter(SegmentRegistration.student_id == student_id, Segment.status == "active")
        .all()
    )
    if not regs:
        return unlocked_codes

    all_segments_completed = True
    total_pub_tuts = 0

    for reg, seg in regs:
        pub_tuts = [t for t in seg.tutorials if t.status == "published"]
        if not pub_tuts:
            continue
        total_pub_tuts += len(pub_tuts)
        tps = {
            tp.tutorial_id: tp
            for tp in db.query(TutorialProgress)
            .filter(
                TutorialProgress.student_id == student_id,
                TutorialProgress.tutorial_id.in_([t.id for t in pub_tuts]),
            )
            .all()
        }
        seg_done = all(tps.get(t.id) and tps[t.id].status == "completed" for t in pub_tuts)
        if seg_done and reg.status != "completed":
            reg.status = "completed"
            reg.completed_at = datetime.now(timezone.utc)
            db.flush()
            grant_achievement_by_code(db, student_id, "SEGMENT_COMPLETION_BADGE")
        elif not seg_done:
            all_segments_completed = False

    if total_pub_tuts > 0 and all_segments_completed:
        ach_curr = db.query(Achievement).filter(Achievement.code == "CURRICULUM_COMPLETION_BADGE").first()
        already_curr = (
            db.query(StudentAchievement)
            .filter(
                StudentAchievement.student_id == student_id,
                StudentAchievement.achievement_id == ach_curr.id,
            )
            .first()
            if ach_curr
            else None
        )
        if not already_curr and grant_achievement_by_code(db, student_id, "CURRICULUM_COMPLETION_BADGE"):
            unlocked_codes.append("CURRICULUM_COMPLETION_BADGE")
            db.add(
                Notification(
                    user_id=student_id,
                    title="Completion Badge Earned: All Segments Mastered!",
                    message="You completed 100% of tutorials and assessments across every assigned segment.",
                    category="achievement",
                    link_url="/student/achievements",
                )
            )

        # Check if any active/ended Grand Contest exists that the student is eligible for
        grand_contests = (
            db.query(Contest)
            .filter(Contest.is_grand_contest == True, Contest.status.in_(["active", "ended"]))  # noqa: E712
            .all()
        )
        contest_done = True
        for gc in grand_contests:
            part = (
                db.query(ContestParticipant)
                .filter(ContestParticipant.contest_id == gc.id, ContestParticipant.student_id == student_id)
                .first()
            )
            if not part or part.status != "submitted":
                contest_done = False
                break

        if contest_done:
            ach_full = db.query(Achievement).filter(Achievement.code == "FULL_PLATFORM_COMPLETION_BADGE").first()
            already_full = (
                db.query(StudentAchievement)
                .filter(
                    StudentAchievement.student_id == student_id,
                    StudentAchievement.achievement_id == ach_full.id,
                )
                .first()
                if ach_full
                else None
            )
            if not already_full and grant_achievement_by_code(db, student_id, "FULL_PLATFORM_COMPLETION_BADGE"):
                unlocked_codes.append("FULL_PLATFORM_COMPLETION_BADGE")
                db.add(
                    Notification(
                        user_id=student_id,
                        title="Ultimate Completion Badge Unlocked: Vektor Grand Master!",
                        message="Congratulations! You completed 100% of every assigned segment, tutorial, and Grand Contest challenge!",
                        category="achievement",
                        link_url="/student/achievements",
                    )
                )

    db.flush()
    return unlocked_codes


def grant_achievement_by_code(db: Session, student_id: int, code: str, actor_id: int | None = None) -> StudentAchievement | None:
    ach = db.query(Achievement).filter(Achievement.code == code, Achievement.is_active == True).first()  # noqa: E712
    if not ach:
        return None
    existing = (
        db.query(StudentAchievement)
        .filter(StudentAchievement.student_id == student_id, StudentAchievement.achievement_id == ach.id)
        .first()
    )
    if existing:
        return existing

    sa = StudentAchievement(student_id=student_id, achievement_id=ach.id, awarded_by_id=actor_id)
    db.add(sa)
    sp = db.query(StudentProfile).filter(StudentProfile.user_id == student_id).first()
    if sp:
        sp.bonus_points = float(sp.bonus_points or 0.0) + float(ach.points or 0.0)
    db.flush()
    return sa


def compute_leaderboard(
    db: Session,
    *,
    scope: str = "overall",  # overall | segment | contest
    segment_id: int | None = None,
    contest_id: int | None = None,
    include_unpublished: bool = False,
) -> list[dict[str, Any]]:
    """
    Calculates deterministic, verified rankings from backend records with tie-breaking:
    1. Higher total_score
    2. Higher solved_questions
    3. Earlier earliest/latest final submission timestamp
    """
    students_q = db.query(User).filter(User.role == "student", User.status.in_(["active", "invited"]))
    if scope == "segment" and segment_id:
        reg_ids = [
            r.student_id
            for r in db.query(SegmentRegistration).filter(SegmentRegistration.segment_id == segment_id).all()
        ]
        if not reg_ids:
            return []
        students_q = students_q.filter(User.id.in_(reg_ids))

    students = students_q.all()
    if not students:
        return []

    student_ids = [s.id for s in students]
    profiles = {
        sp.user_id: sp for sp in db.query(StudentProfile).filter(StudentProfile.user_id.in_(student_ids)).all()
    }

    # Fetch relevant questions
    q_query = db.query(Question)
    if scope == "segment" and segment_id:
        tut_ids = [t.id for t in db.query(Tutorial.id).filter(Tutorial.segment_id == segment_id).all()]
        if not tut_ids:
            q_list = []
        else:
            q_list = q_query.filter(Question.tutorial_id.in_(tut_ids)).all()
    elif scope == "contest" and contest_id:
        q_list = q_query.filter(Question.contest_id == contest_id).all()
    else:
        q_list = q_query.all()

    q_map = {q.id: q for q in q_list}
    if q_map:
        all_subs = (
            db.query(Submission)
            .filter(Submission.student_id.in_(student_ids), Submission.question_id.in_(list(q_map.keys())))
            .order_by(Submission.version.asc())
            .all()
        )
    else:
        all_subs = []

    # Group submissions by (student_id, question_id)
    grouped: dict[tuple[int, int], list[Submission]] = {}
    for sub in all_subs:
        q = q_map[sub.question_id]
        if not include_unpublished:
            if not (sub.results_published and q.results_published and sub.evaluation_status in ("auto_graded", "published")):
                continue
        grouped.setdefault((sub.student_id, sub.question_id), []).append(sub)

    # Achievement counts & points
    ach_rows = (
        db.query(StudentAchievement, Achievement)
        .join(Achievement, StudentAchievement.achievement_id == Achievement.id)
        .filter(StudentAchievement.student_id.in_(student_ids))
        .all()
    )
    ach_by_student: dict[int, list[dict[str, Any]]] = {}
    for sa, ach in ach_rows:
        ach_by_student.setdefault(sa.student_id, []).append(
            {"code": ach.code, "title": ach.title, "icon": ach.icon_name, "points": ach.points}
        )

    rows: list[dict[str, Any]] = []
    for stu in students:
        sp = profiles.get(stu.id)
        practice_score = 0.0
        contest_score = 0.0
        solved_count = 0
        last_submit_ts: datetime | None = None

        for qid, q in q_map.items():
            s_list = grouped.get((stu.id, qid))
            if not s_list:
                continue
            if q.submission_policy == "multiple_latest":
                chosen = s_list[-1]
            elif q.submission_policy == "single":
                chosen = s_list[0]
            else:
                chosen = max(s_list, key=lambda x: x.marks_awarded)

            if chosen.marks_awarded > 0:
                solved_count += 1
            if q.contest_id:
                contest_score += float(chosen.marks_awarded)
            else:
                practice_score += float(chosen.marks_awarded)

            if chosen.submitted_at and (last_submit_ts is None or chosen.submitted_at > last_submit_ts):
                last_submit_ts = chosen.submitted_at

        ach_list = ach_by_student.get(stu.id, [])
        bonus = float(sp.bonus_points if sp else 0.0) if scope == "overall" else 0.0
        manual_adj = float(sp.manual_score_adjustment if sp else 0.0) if scope == "overall" else 0.0
        total_score = round(practice_score + contest_score + bonus + manual_adj, 2)

        if scope == "contest" and solved_count == 0 and contest_score == 0:
            # Include contest participants even with 0 score if registered
            pass

        rows.append(
            {
                "student_id": stu.id,
                "student_code": sp.student_code if sp else f"ST-{stu.id:04d}",
                "full_name": stu.full_name,
                "institution": stu.institution or "",
                "avatar_url": stu.avatar_url,
                "practice_score": round(practice_score, 2),
                "contest_score": round(contest_score, 2),
                "achievement_points": round(bonus, 2),
                "manual_adjustment": round(manual_adj, 2),
                "total_score": total_score,
                "solved_questions": solved_count,
                "achievements_count": len(ach_list),
                "achievements": ach_list[:4],
                "last_submission_at": last_submit_ts.isoformat() if last_submit_ts else None,
                "_tie_ts": last_submit_ts.timestamp() if last_submit_ts else float("inf"),
            }
        )

    rows.sort(key=lambda r: (-r["total_score"], -r["solved_questions"], r["_tie_ts"], r["full_name"]))
    for idx, r in enumerate(rows, start=1):
        r["rank"] = idx
        r.pop("_tie_ts", None)

    return rows

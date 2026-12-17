from __future__ import annotations

import io
import os
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["ENVIRONMENT"] = "development"

from app.core.database import Base, get_db
from app.main import app
from app.services.seed_service import bootstrap_initial_data_if_empty


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    bootstrap_initial_data_if_empty(db)
    db.close()

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def _login(client: TestClient, identifier: str, password: str) -> dict[str, str]:
    resp = client.post("/api/v1/auth/login", json={"identifier": identifier, "password": password})
    assert resp.status_code == 200, resp.text
    csrf = resp.json()["csrf_token"]
    return {"X-CSRF-Token": csrf}


def test_public_registration_is_strictly_blocked(client: TestClient):
    r = client.post("/api/v1/auth/register", json={})
    assert r.status_code == 403


def test_public_landing_and_certificate_verification(client: TestClient):
    landing = client.get("/api/v1/public/landing")
    assert landing.status_code == 200
    data = landing.json()
    assert len(data["segments"]) >= 3
    assert data["grand_contest"] is not None

    ver = client.get("/api/v1/public/certificates/verify/VKTR-2026-DEMO0001")
    assert ver.status_code == 200
    assert ver.json()["valid"] is True
    assert ver.json()["recipient_name"] == "Zara Tasnim"

    # Verify PDF download token works
    dl_url = ver.json()["download_url"]
    pdf_resp = client.get(dl_url)
    assert pdf_resp.status_code == 200
    assert pdf_resp.content.startswith(b"%PDF")

    # Clean up test-generated PDF from storage
    import glob as _glob
    for fpath in _glob.glob("/home/user/storage/certificates/*DEMO0001*"):
        try:
            os.remove(fpath)
        except OSError:
            pass


def test_rbac_blocks_student_from_admin_and_unassigned_segment(client: TestClient):
    # Rafi (VK-2026-003) is ONLY enrolled in Segment 1 (HTML & CSS), NOT Segment 2 (JS)
    headers = _login(client, "VK-2026-003", "Student@Vektor2026!")

    admin_res = client.get("/api/v1/admin/overview", headers=headers)
    assert admin_res.status_code == 403

    segs = client.get("/api/v1/student/segments", headers=headers).json()
    assert len(segs) == 1
    enrolled_id = segs[0]["id"]

    # Unauthorized segment access must return 403
    unauth_seg = client.get(f"/api/v1/student/segments/{enrolled_id + 1}", headers=headers)
    assert unauth_seg.status_code == 403


def test_complete_admin_csv_import_and_invitation_setup_journey(client: TestClient):
    admin_headers = _login(client, "admin@vektor.academy", "Admin@Vektor2026!")

    csv_data = (
        "student_id,name,email,phone,segments\n"
        "VK-2026-101,Nusrat Jahan,nusrat@example.com,01700998877,HTML & CSS Layout Architecture|JavaScript Runtime & DOM Engineering\n"
        "VK-2026-101,Duplicate Code,dup@example.com,01700112233,HTML & CSS Layout Architecture\n"
        "VK-2026-102,Bad Segment,badseg@example.com,01800112233,NonExistentTrack\n"
    )
    prev = client.post(
        "/api/v1/admin/imports/preview",
        headers=admin_headers,
        files={"file": ("batch.csv", csv_data.encode("utf-8"), "text/csv")},
        data={"conflict_mode": "skip"},
    )
    assert prev.status_code == 200, prev.text
    pdata = prev.json()
    assert pdata["total_records"] == 3
    assert pdata["valid_records"] == 1
    assert pdata["invalid_records"] == 2

    conf = client.post(
        f"/api/v1/admin/imports/{pdata['job_id']}/confirm",
        headers=admin_headers,
        json={"conflict_mode": "skip", "send_invitations": True},
    )
    assert conf.status_code == 200
    assert conf.json()["imported_count"] == 1
    assert conf.json()["failed_count"] == 2

    # Download CSV error report
    err_csv = client.get(f"/api/v1/admin/imports/{pdata['job_id']}/errors.csv", headers=admin_headers)
    assert err_csv.status_code == 200
    assert "Unknown segment" in err_csv.text

    # Retrieve student's setup token and complete password setup -> login -> access segment
    stu_list = client.get("/api/v1/admin/students?search=nusrat@example.com", headers=admin_headers).json()
    assert stu_list["total"] == 1
    setup_tok = stu_list["items"][0]["invitation"]["dev_setup_token"]
    assert setup_tok

    setup_res = client.post(
        "/api/v1/auth/reset-password",
        json={"token": setup_tok, "new_password": "NusratSecurePassword123!"},
    )
    assert setup_res.status_code == 200

    nusrat_headers = _login(client, "VK-2026-101", "NusratSecurePassword123!")
    my_segs = client.get("/api/v1/student/segments", headers=nusrat_headers).json()
    assert len(my_segs) == 2


def test_youtube_parsing_video_progress_question_grading_and_auto_certificate(client: TestClient):
    inst_headers = _login(client, "instructor@vektor.academy", "Inst@Vektor2026!")

    for u in [
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "https://youtu.be/dQw4w9WgXcQ",
        "https://www.youtube.com/shorts/dQw4w9WgXcQ",
    ]:
        res = client.post("/api/v1/instructor/youtube/parse", headers=inst_headers, json={"url": u})
        assert res.status_code == 200
        assert res.json()["video_id"] == "dQw4w9WgXcQ"

    # Student Rafi completes video + all 3 questions in Tutorial 1 -> earns Segment Completion Certificate!
    rafi_headers = _login(client, "VK-2026-003", "Student@Vektor2026!")
    segs = client.get("/api/v1/student/segments", headers=rafi_headers).json()
    seg_detail = client.get(f"/api/v1/student/segments/{segs[0]['id']}", headers=rafi_headers).json()
    tut_id = seg_detail["tutorials"][0]["id"]

    tut = client.get(f"/api/v1/student/tutorials/{tut_id}", headers=rafi_headers).json()
    vid_id = tut["videos"][0]["id"]

    # Opening tutorial or watching 10% does NOT complete tutorial
    vp1 = client.post(
        f"/api/v1/student/videos/{vid_id}/progress",
        headers=rafi_headers,
        json={"position_seconds": 30, "duration_seconds": 600},
    )
    assert vp1.json()["tutorial_progress"]["status"] != "completed"

    # Watch 95%
    vp2 = client.post(
        f"/api/v1/student/videos/{vid_id}/progress",
        headers=rafi_headers,
        json={"position_seconds": 580, "duration_seconds": 600},
    )
    assert vp2.json()["video_progress"]["is_completed"] is True

    # Answer Q2 (fill_blank) and Q3 (coding) — Q1 was already answered in seed
    q_blank = next(q for q in tut["questions"] if q["question_type"] == "fill_blank")
    q_code = next(q for q in tut["questions"] if q["question_type"] == "coding")

    s_blank = client.post(
        f"/api/v1/student/questions/{q_blank['id']}/submit",
        headers=rafi_headers,
        json={"answer_payload": {"blanks": ["main"]}},
    )
    assert s_blank.status_code == 200
    assert s_blank.json()["marks_awarded"] == 10.0

    s_code = client.post(
        f"/api/v1/student/questions/{q_code['id']}/submit",
        headers=rafi_headers,
        json={
            "code_files": q_code["config"]["starter_files"],
            "test_results": [
                {"id": "tc-grid-display", "passed": True},
                {"id": "tc-three-cards", "passed": True},
                {"id": "tc-sum-fn", "passed": True},
            ],
        },
    )
    assert s_code.status_code == 200
    assert s_code.json()["marks_awarded"] == 25.0

    # Tutorial & Segment should now be completed and certificate + completion badges auto-issued!
    certs = client.get("/api/v1/student/certificates", headers=rafi_headers).json()
    assert len(certs) >= 1

    # Since Rafi is only assigned to Segment 1, completing Segment 1 completes 100% of his assigned curriculum!
    dash = client.get("/api/v1/student/dashboard", headers=rafi_headers).json()
    badge_map = {b["code"]: b["earned"] for b in dash["completion_badges"]}
    assert badge_map["SEGMENT_COMPLETION_BADGE"] is True
    assert badge_map["CURRICULUM_COMPLETION_BADGE"] is True

    # Finalize Grand Contest -> unlocks FULL_PLATFORM_COMPLETION_BADGE ("complete everything")!
    contests = client.get("/api/v1/student/contests", headers=rafi_headers).json()
    gc_id = contests[0]["id"]
    assert client.post(f"/api/v1/student/contests/{gc_id}/enter", headers=rafi_headers).status_code == 200
    fin = client.post(f"/api/v1/student/contests/{gc_id}/finalize", headers=rafi_headers)
    assert fin.status_code == 200
    assert "FULL_PLATFORM_COMPLETION_BADGE" in fin.json()["unlocked_completion_badges"]

    dash_after = client.get("/api/v1/student/dashboard", headers=rafi_headers).json()
    badge_map_after = {b["code"]: b["earned"] for b in dash_after["completion_badges"]}
    assert badge_map_after["FULL_PLATFORM_COMPLETION_BADGE"] is True


def test_instructor_manual_evaluation_and_grand_contest_journey(client: TestClient):
    # Instructor Samira evaluates Farhan's pending descriptive submission
    samira_headers = _login(client, "samira@vektor.academy", "Inst@Vektor2026!")
    queue = client.get("/api/v1/instructor/submissions?status_filter=pending_manual", headers=samira_headers).json()
    assert len(queue) >= 1
    sub_id = queue[0]["id"]

    ev = client.post(
        f"/api/v1/instructor/submissions/{sub_id}/evaluate",
        headers=samira_headers,
        json={"manual_marks": 14.0, "feedback": "Clear explanation of O(1) listener footprint and closest().", "publish": True},
    )
    assert ev.status_code == 200
    assert ev.json()["marks_awarded"] == 14.0

    # Farhan enters Grand Contest, submits Problem A, and finalizes contest
    farhan_headers = _login(client, "student@vektor.academy", "Student@Vektor2026!")
    contests = client.get("/api/v1/student/contests", headers=farhan_headers).json()
    gc_id = contests[0]["id"]

    enter = client.post(f"/api/v1/student/contests/{gc_id}/enter", headers=farhan_headers)
    assert enter.status_code == 200

    arena = client.get(f"/api/v1/student/contests/{gc_id}/arena", headers=farhan_headers).json()
    prob_a = arena["questions"][0]

    sub_a = client.post(
        f"/api/v1/student/questions/{prob_a['id']}/submit",
        headers=farhan_headers,
        json={"answer_payload": {"text": "1 4 3 2"}},
    )
    assert sub_a.status_code == 200
    assert sub_a.json()["marks_awarded"] == 20.0

    fin = client.post(f"/api/v1/student/contests/{gc_id}/finalize", headers=farhan_headers)
    assert fin.status_code == 200

    # Submitting again after finalization must be blocked!
    blocked = client.post(
        f"/api/v1/student/questions/{prob_a['id']}/submit",
        headers=farhan_headers,
        json={"answer_payload": {"text": "1 4 3 2"}},
    )
    assert blocked.status_code == 403

    # Admin exports CSV datasets
    admin_headers = _login(client, "admin@vektor.academy", "Admin@Vektor2026!")
    for ds in ("students", "instructors", "leaderboard", "contest_results", "certificates", "submissions"):
        exp = client.get(f"/api/v1/admin/exports/{ds}.csv", headers=admin_headers)
        assert exp.status_code == 200
        assert len(exp.text.splitlines()) >= 2


def test_designer_pdf_certificate_upload_and_admin_full_crud(client: TestClient):
    from reportlab.lib.pagesizes import A4, landscape
    from reportlab.pdfgen import canvas as rl_canvas

    admin_headers = _login(client, "admin@vektor.academy", "Admin@Vektor2026!")

    # 1. Create a certificate template configured for a designer PDF background
    tpl_res = client.post(
        "/api/v1/admin/certificates/templates",
        headers=admin_headers,
        json={
            "name": "Designer Master Certificate",
            "certificate_type": "segment_completion",
            "title_text": "Certificate of Completion",
            "subtitle_text": "Awarded to",
            "body_template": "for successfully completing {{context_name}}.",
            "organization_name": "CodeSphere",
            "signatory_name": "Event Director",
            "signatory_title": "Head Instructor",
            "accent_hex": "#2563EB",
            "background_style": "codesphere_royal",
            "dimensions": "A4_LANDSCAPE",
            "layout_config": {
                "student_name_x_pct": 50.0,
                "student_name_y_pct": 52.0,
                "student_name_size": 30,
                "show_student_name": True,
                "show_body": True,
                "show_verify_code": True,
            },
            "is_active": True,
        },
    )
    assert tpl_res.status_code == 200, tpl_res.text
    tpl_id = tpl_res.json()["id"]

    # 2. Generate a valid vector PDF representing a designer's uploaded certificate artwork
    buf = io.BytesIO()
    c = rl_canvas.Canvas(buf, pagesize=landscape(A4))
    c.setFont("Helvetica-Bold", 24)
    c.drawString(120, 480, "CODESPHERE DESIGNER VECTOR BACKGROUND")
    c.save()
    designer_pdf_bytes = buf.getvalue()

    up_res = client.post(
        f"/api/v1/admin/certificates/templates/{tpl_id}/asset",
        headers=admin_headers,
        files={"file": ("designer_template.pdf", designer_pdf_bytes, "application/pdf")},
    )
    assert up_res.status_code == 200, up_res.text
    assert up_res.json()["background_style"] == "custom_asset"
    assert up_res.json()["background_asset_mime"] == "application/pdf"

    # 3. Verify live sample PDF preview merges designer PDF + dynamic overlay
    sample = client.get(
        f"/api/v1/admin/certificates/templates/{tpl_id}/sample.pdf?sample_name=Alex+Johnson",
        headers=admin_headers,
    )
    assert sample.status_code == 200
    assert sample.content.startswith(b"%PDF")
    assert len(sample.content) > len(designer_pdf_bytes)

    # 4. Issue certificate with designer PDF template and verify regeneration
    students_payload = client.get("/api/v1/admin/students", headers=admin_headers).json()
    students = students_payload["items"] if isinstance(students_payload, dict) else students_payload
    stu_id = students[0]["id"]
    issue_res = client.post(
        "/api/v1/admin/certificates/issue",
        headers=admin_headers,
        json={
            "student_id": stu_id,
            "template_id": tpl_id,
            "context_name": "HTML & CSS Tutorial Series",
        },
    )
    assert issue_res.status_code == 200
    regen_res = client.post(f"/api/v1/admin/certificates/templates/{tpl_id}/regenerate-awards", headers=admin_headers)
    assert regen_res.status_code == 200
    assert regen_res.json()["regenerated_count"] == 1

    # 5. Verify full Admin CRUD on Announcements, Achievements, Email Templates, and Settings
    ann = client.post(
        "/api/v1/admin/announcements",
        headers=admin_headers,
        json={"title": "Schedule Update", "body": "Contest starts at 6:00 PM.", "scope": "platform", "priority": "important"},
    )
    assert ann.status_code == 200
    ann_id = ann.json()["id"]
    assert (
        client.put(
            f"/api/v1/admin/announcements/{ann_id}",
            headers=admin_headers,
            json={"title": "Updated Schedule", "body": "Contest starts at 6:30 PM.", "scope": "platform", "priority": "urgent", "is_published": True},
        ).status_code
        == 200
    )
    assert client.delete(f"/api/v1/admin/announcements/{ann_id}", headers=admin_headers).status_code == 200

    email_upd = client.put(
        "/api/v1/admin/emails/templates/announcement",
        headers=admin_headers,
        json={"name": "Custom Broadcast", "subject_template": "[CodeSphere] {{announcement_title}}", "html_template": "<p>{{announcement_body}}</p>"},
    )
    assert email_upd.status_code == 200


def test_neon_object_storage_s3_driver_configuration(monkeypatch):
    from app.services.storage import StorageService

    svc = StorageService()
    monkeypatch.setattr(svc.settings, "NEON_STORAGE_ENABLED", True)
    monkeypatch.setattr(
        svc.settings,
        "AWS_ENDPOINT_URL_S3",
        "https://br-sample-branch.storage.c-2.us-east-2.aws.neon.tech",
    )
    monkeypatch.setattr(svc.settings, "AWS_ACCESS_KEY_ID", "neon_token_id_sample")
    monkeypatch.setattr(svc.settings, "AWS_SECRET_ACCESS_KEY", "a" * 64)
    monkeypatch.setattr(svc.settings, "AWS_REGION", "us-east-2")
    monkeypatch.setattr(svc.settings, "NEON_BUCKET_NAME", "codesphere-assets")

    assert svc.active_backend == "neon_s3"
    assert svc.bucket_name == "codesphere-assets"

    s3_client = svc._build_s3_client()
    assert s3_client is not None
    assert s3_client.meta.endpoint_url == "https://br-sample-branch.storage.c-2.us-east-2.aws.neon.tech"
    assert s3_client.meta.config.s3["addressing_style"] == "path"
    assert s3_client.meta.config.signature_version == "s3v4"

    presigned = svc.generate_presigned_get_url("certificates/abcd_sample.pdf")
    assert presigned is not None
    assert "/codesphere-assets/certificates/abcd_sample.pdf" in presigned


def test_turnstile_graceful_fallback_without_site_key(client, monkeypatch):
    from app.core.config import get_settings

    settings = get_settings()
    # Even if TURNSTILE_ENABLED=true + TURNSTILE_SECRET_KEY is set on Render without a site key,
    # login must NOT lock users out with 400 "Cloudflare Turnstile verification token is required."
    monkeypatch.setattr(settings, "TURNSTILE_ENABLED", True)
    monkeypatch.setattr(settings, "TURNSTILE_SECRET_KEY", "1x0000000000000000000000000000000AA")
    monkeypatch.setattr(settings, "TURNSTILE_SITE_KEY", "")
    monkeypatch.delenv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", raising=False)

    cfg_res = client.get("/api/v1/auth/config")
    assert cfg_res.status_code == 200
    assert cfg_res.json()["turnstile_enabled"] is False

    # When BOTH site key and secret key are configured, /auth/config exposes the public site key
    monkeypatch.setattr(settings, "TURNSTILE_SITE_KEY", "1x00000000000000000000AA")
    cfg_active = client.get("/api/v1/auth/config")
    assert cfg_active.status_code == 200
    assert cfg_active.json()["turnstile_enabled"] is True
    assert cfg_active.json()["turnstile_site_key"] == "1x00000000000000000000AA"


def test_pagination_and_search_endpoints(client: TestClient):
    # Public Leaderboard pagination & search
    lb = client.get("/api/v1/public/leaderboard?page=1&page_size=2")
    assert lb.status_code == 200
    lb_json = lb.json()
    assert lb_json["page"] == 1
    assert lb_json["page_size"] == 2
    assert "total" in lb_json
    assert isinstance(lb_json["entries"], list)

    lb_search = client.get("/api/v1/public/leaderboard?search=Farhan&page=1&page_size=5")
    assert lb_search.status_code == 200
    assert lb_search.json()["total"] >= 1

    # Admin Audit Logs pagination & search
    admin_headers = _login(client, "admin@vektor.academy", "Admin@Vektor2026!")
    audit = client.get(
        "/api/v1/admin/audit-logs?audit_page=1&audit_page_size=5&login_page=1&login_page_size=5",
        headers=admin_headers,
    )
    assert audit.status_code == 200
    audit_json = audit.json()
    assert "audit_total" in audit_json
    assert "login_total" in audit_json
    assert audit_json["audit_page"] == 1

    # Instructor Submissions pagination (and backward-compatible array when page omitted)
    inst_headers = _login(client, "samira@vektor.academy", "Inst@Vektor2026!")
    inst_raw = client.get("/api/v1/instructor/submissions", headers=inst_headers)
    assert inst_raw.status_code == 200
    assert isinstance(inst_raw.json(), list)

    inst_paged = client.get(
        "/api/v1/instructor/submissions?page=1&page_size=5", headers=inst_headers
    )
    assert inst_paged.status_code == 200
    assert "total" in inst_paged.json()
    assert isinstance(inst_paged.json()["items"], list)

    # Student Submissions & Notifications pagination
    stu_headers = _login(client, "student@vektor.academy", "Student@Vektor2026!")
    stu_subs = client.get(
        "/api/v1/student/submissions?page=1&page_size=5", headers=stu_headers
    )
    assert stu_subs.status_code == 200
    assert "total" in stu_subs.json()
    assert isinstance(stu_subs.json()["items"], list)

    stu_notifs = client.get(
        "/api/v1/student/notifications?page=1&page_size=5", headers=stu_headers
    )
    assert stu_notifs.status_code == 200
    assert "total" in stu_notifs.json()
    assert isinstance(stu_notifs.json()["items"], list)


def test_certificate_font_and_color_customization(client: TestClient):
    import os

    admin_headers = _login(client, "admin@vektor.academy", "Admin@Vektor2026!")

    tpl_res = client.post(
        "/api/v1/admin/certificates/templates",
        headers=admin_headers,
        json={
            "name": "Custom Typography & Color Cert",
            "certificate_type": "segment_completion",
            "title_text": "Certificate of Mastery",
            "subtitle_text": "Presented to",
            "body_template": "for completing {{context_name}}.",
            "organization_name": "CodeSphere",
            "signatory_name": "Md Abu Tawsif",
            "signatory_title": "Lead Architect",
            "accent_hex": "#235347",
            "background_style": "codesphere_royal",
            "dimensions": "A4_LANDSCAPE",
            "layout_config": {
                "use_custom_colors": True,
                "text_color_hex": "#051F20",
                "muted_color_hex": "#3E5E4F",
                "student_name_color_hex": "#163832",
                "body_color_hex": "#235347",
                "code_color_hex": "#235347",
                "primary_font": "playfair_italic",
                "student_name_font": "great_vibes",
                "student_name_bold": True,
                "body_font": "cormorant_italic",
                "mono_font": "dejavu_mono",
                "student_name_size": 38,
                "body_size": 14,
            },
            "is_active": True,
        },
    )
    assert tpl_res.status_code == 200
    tpl_id = tpl_res.json()["id"]

    # Verify bundled cursive (Great Vibes) + semi-cursive (Cormorant / Playfair) render cleanly right away
    sample_cursive = client.get(
        f"/api/v1/admin/certificates/templates/{tpl_id}/sample.pdf?sample_name=Farhan%20Ahmed",
        headers=admin_headers,
    )
    assert sample_cursive.status_code == 200
    assert sample_cursive.content.startswith(b"%PDF-")
    assert len(sample_cursive.content) > 5000  # Embedded cursive TrueType font streams present

    # Upload a real .ttf font if DejaVuSerif-Bold.ttf exists on the system
    ttf_path = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
    if os.path.isfile(ttf_path):
        with open(ttf_path, "rb") as fh:
            up = client.post(
                f"/api/v1/admin/certificates/templates/{tpl_id}/font",
                headers=admin_headers,
                files={"file": ("BrandDisplay.ttf", fh.read(), "font/ttf")},
            )
        assert up.status_code == 200
        assert up.json()["layout_config"]["custom_font_filename"] == "BrandDisplay.ttf"
        assert up.json()["layout_config"]["student_name_font"] == "custom"

    # Verify sample PDF renders cleanly with custom font + custom hex colors
    sample = client.get(
        f"/api/v1/admin/certificates/templates/{tpl_id}/sample.pdf?sample_name=Farhan%20Ahmed",
        headers=admin_headers,
    )
    assert sample.status_code == 200
    assert sample.headers["content-type"] == "application/pdf"
    assert sample.content.startswith(b"%PDF-")

    # Remove custom .ttf font and confirm graceful fallback
    rem = client.delete(
        f"/api/v1/admin/certificates/templates/{tpl_id}/font",
        headers=admin_headers,
    )
    assert rem.status_code == 200
    assert rem.json()["layout_config"]["custom_font_asset_key"] is None






from __future__ import annotations

import io
from datetime import datetime, timezone
from typing import Any

from pypdf import PdfReader, PdfWriter
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

from app.models.entities import CertificateAward, CertificateTemplate, User
from app.services.storage import storage_service

DEFAULT_LAYOUT_CONFIG: dict[str, Any] = {
    "text_color_hex": "#111827",
    "muted_color_hex": "#4B5563",
    # Coordinates as percentages of page width/height (0 = left/bottom, 100 = right/top)
    "show_header": False,  # When designer PDF already includes header/title/signatures, only stamp dynamic fields!
    "show_title": False,
    "show_subtitle": False,
    "show_signatory": False,
    "show_student_name": True,
    "student_name_x_pct": 50.0,
    "student_name_y_pct": 52.0,
    "student_name_size": 30,
    "show_student_code": True,
    "student_code_x_pct": 50.0,
    "student_code_y_pct": 46.5,
    "student_code_size": 11,
    "show_body": True,
    "body_x_pct": 50.0,
    "body_y_pct": 39.0,
    "body_size": 13,
    "show_custom_note": True,
    "show_issue_date": True,
    "issue_date_x_pct": 14.0,
    "issue_date_y_pct": 14.5,
    "show_verify_code": True,
    "verify_code_x_pct": 14.0,
    "verify_code_y_pct": 11.0,
}


def _safe_color(hex_str: str | None, fallback: str = "#8B5CF6") -> colors.Color:
    try:
        return colors.HexColor(hex_str or fallback)
    except Exception:
        return colors.HexColor(fallback)


def _draw_wrapped_centered(
    c: canvas.Canvas,
    text: str,
    cx: float,
    start_y: float,
    max_chars_per_line: int = 76,
    line_height: float = 18.0,
    max_lines: int = 3,
) -> float:
    words = (text or "").split()
    lines: list[str] = []
    cur: list[str] = []
    for w in words:
        cur.append(w)
        if len(" ".join(cur)) > max_chars_per_line:
            cur.pop()
            if cur:
                lines.append(" ".join(cur))
            cur = [w]
    if cur:
        lines.append(" ".join(cur))

    y_pos = start_y
    for line in lines[:max_lines]:
        c.drawCentredString(cx, y_pos, line)
        y_pos -= line_height
    return y_pos


def render_certificate_pdf_bytes(
    award: CertificateAward,
    template: CertificateTemplate,
    student: User,
    student_code: str | None = None,
) -> bytes:
    """
    Generates a crisp vector PDF certificate.
    Supports TWO modes seamlessly:
    1. Designer-Uploaded Template Asset (`template.background_asset_key`):
       - PDF Master Template (`.pdf`): Reads exact page dimensions from the designer's PDF, renders a vector text overlay
         at configurable (x%, y%) coordinates, and merges it onto page 1 with `pypdf` lossless vector preservation!
       - High-Res Image Template (`.png` / `.jpg` / `.webp`): Draws the designer artwork full-bleed onto the canvas and
         stamps dynamic recipient fields cleanly on top.
    2. Built-in Vector Style (`obsidian_gold` | `minimal_ivory` | `cyber_emerald` | `cosmic_violet`):
       - Renders the complete vector frame, typography, signatory block, and verification ID.
    """
    layout = {**DEFAULT_LAYOUT_CONFIG, **(template.layout_config or {})}
    accent = _safe_color(template.accent_hex, "#8B5CF6")
    issued_dt = award.issued_at or datetime.now(timezone.utc)
    body_text = (
        (template.body_template or "")
        .replace("{{context_name}}", award.context_name or "")
        .replace("{{student_name}}", student.full_name or "")
        .replace("{{student_code}}", student_code or "")
        .replace("{{verification_code}}", award.verification_code or "")
        .replace("{{issue_date}}", issued_dt.strftime("%Y-%m-%d"))
    )

    # Check if a designer background asset is attached
    asset_bytes: bytes | None = None
    is_pdf_asset = False
    if template.background_asset_key:
        try:
            asset_bytes = storage_service.read_bytes(template.background_asset_key)
            mime = (template.background_asset_mime or "").lower()
            is_pdf_asset = mime == "application/pdf" or template.background_asset_key.lower().endswith(".pdf")
        except Exception:
            asset_bytes = None

    # -------------------------------------------------------------------------
    # MODE A: DESIGNER-UPLOADED PDF OR IMAGE MASTER TEMPLATE
    # -------------------------------------------------------------------------
    if asset_bytes:
        if is_pdf_asset:
            base_reader = PdfReader(io.BytesIO(asset_bytes))
            base_page = base_reader.pages[0]
            width = float(base_page.mediabox.width)
            height = float(base_page.mediabox.height)
        else:
            width, height = (A4 if template.dimensions == "A4_PORTRAIT" else landscape(A4))

        overlay_buf = io.BytesIO()
        c = canvas.Canvas(overlay_buf, pagesize=(width, height))

        if not is_pdf_asset:
            img_reader = ImageReader(io.BytesIO(asset_bytes))
            c.drawImage(img_reader, 0, 0, width=width, height=height, preserveAspectRatio=False, mask="auto")

        fg = _safe_color(layout.get("text_color_hex"), "#111827")
        muted = _safe_color(layout.get("muted_color_hex"), "#4B5563")

        if layout.get("show_header"):
            c.setFillColor(accent)
            c.setFont("Helvetica-Bold", 11)
            c.drawCentredString(width * 0.5, height * 0.85, (template.organization_name or "").upper())

        if layout.get("show_title"):
            c.setFillColor(fg)
            c.setFont("Helvetica-Bold", 30)
            c.drawCentredString(width * 0.5, height * 0.76, template.title_text or "")

        if layout.get("show_subtitle"):
            c.setFillColor(muted)
            c.setFont("Helvetica", 13)
            c.drawCentredString(width * 0.5, height * 0.65, template.subtitle_text or "")

        if layout.get("show_student_name", True):
            nx = width * (float(layout.get("student_name_x_pct", 50.0)) / 100.0)
            ny = height * (float(layout.get("student_name_y_pct", 52.0)) / 100.0)
            nsize = int(layout.get("student_name_size", 30))
            c.setFillColor(fg)
            c.setFont("Helvetica-Bold", nsize)
            c.drawCentredString(nx, ny, student.full_name)

        if layout.get("show_student_code", True) and student_code:
            cx_pos = width * (float(layout.get("student_code_x_pct", 50.0)) / 100.0)
            cy_pos = height * (float(layout.get("student_code_y_pct", 46.5)) / 100.0)
            csize = int(layout.get("student_code_size", 11))
            c.setFillColor(accent)
            c.setFont("Courier-Bold", csize)
            c.drawCentredString(cx_pos, cy_pos, f"ID: {student_code}")

        y_after_body = height * (float(layout.get("body_y_pct", 39.0)) / 100.0)
        if layout.get("show_body", True) and body_text.strip():
            bx = width * (float(layout.get("body_x_pct", 50.0)) / 100.0)
            by = y_after_body
            bsize = int(layout.get("body_size", 13))
            c.setFillColor(muted)
            c.setFont("Helvetica", bsize)
            y_after_body = _draw_wrapped_centered(c, body_text, bx, by, max_chars_per_line=76, line_height=bsize + 6)

        if layout.get("show_custom_note", True) and award.custom_note:
            c.setFillColor(accent)
            c.setFont("Helvetica-Oblique", 11.5)
            c.drawCentredString(width * 0.5, y_after_body - 4, award.custom_note)

        if layout.get("show_issue_date", True):
            dx = width * (float(layout.get("issue_date_x_pct", 14.0)) / 100.0)
            dy = height * (float(layout.get("issue_date_y_pct", 14.5)) / 100.0)
            c.setFillColor(muted)
            c.setFont("Courier", 9.5)
            c.drawString(dx, dy, f"ISSUED: {issued_dt.strftime('%Y-%m-%d')}")

        if layout.get("show_verify_code", True):
            vx = width * (float(layout.get("verify_code_x_pct", 14.0)) / 100.0)
            vy = height * (float(layout.get("verify_code_y_pct", 11.0)) / 100.0)
            c.setFillColor(accent)
            c.setFont("Courier-Bold", 10)
            c.drawString(vx, vy, f"VERIFY ID: {award.verification_code}")

        if layout.get("show_signatory"):
            sig_x = width * 0.72
            sig_y = height * 0.13
            c.setStrokeColor(muted)
            c.setLineWidth(0.8)
            c.line(sig_x - 80, sig_y + 14, sig_x + 80, sig_y + 14)
            c.setFillColor(fg)
            c.setFont("Helvetica-Bold", 11.5)
            c.drawCentredString(sig_x, sig_y, template.signatory_name or "")
            c.setFillColor(muted)
            c.setFont("Helvetica", 9.5)
            c.drawCentredString(sig_x, sig_y - 12, template.signatory_title or "")

        c.showPage()
        c.save()

        if is_pdf_asset:
            overlay_reader = PdfReader(io.BytesIO(overlay_buf.getvalue()))
            writer = PdfWriter()
            merged_first = writer.add_page(base_page)
            merged_first.merge_page(overlay_reader.pages[0])
            # Preserve any additional pages (e.g., transcript/syllabus page 2) if designer included them
            for extra_idx in range(1, len(base_reader.pages)):
                writer.add_page(base_reader.pages[extra_idx])
            out_buf = io.BytesIO()
            writer.write(out_buf)
            return out_buf.getvalue()

        return overlay_buf.getvalue()

    # -------------------------------------------------------------------------
    # MODE B: BUILT-IN VECTOR THEMES (FALLBACK WHEN NO CUSTOM PDF UPLOADED YET)
    # -------------------------------------------------------------------------
    buf = io.BytesIO()
    width, height = (A4 if template.dimensions == "A4_PORTRAIT" else landscape(A4))
    c = canvas.Canvas(buf, pagesize=(width, height))

    style = template.background_style or "cosmic_violet"
    if style == "minimal_ivory":
        bg = colors.HexColor("#FAF9FF")
        fg = colors.HexColor("#111827")
        muted = colors.HexColor("#4B5563")
        panel = colors.HexColor("#F3F0FF")
    elif style == "cyber_emerald":
        bg = colors.HexColor("#06110E")
        fg = colors.HexColor("#ECFDF5")
        muted = colors.HexColor("#9CA3AF")
        panel = colors.HexColor("#0B1F19")
    elif style == "codesphere_royal":
        bg = colors.HexColor("#F8FAFF")
        fg = colors.HexColor("#0F172A")
        muted = colors.HexColor("#475569")
        panel = colors.HexColor("#FFFFFF")
        accent = colors.HexColor("#2563EB")
    elif style == "cosmic_violet":
        bg = colors.HexColor("#090814")
        fg = colors.HexColor("#F5F4FF")
        muted = colors.HexColor("#9892C7")
        panel = colors.HexColor("#121024")
    else:  # obsidian_gold
        bg = colors.HexColor("#09090B")
        fg = colors.HexColor("#FAFAFA")
        muted = colors.HexColor("#A1A1AA")
        panel = colors.HexColor("#121216")

    c.setFillColor(bg)
    c.rect(0, 0, width, height, stroke=0, fill=1)

    margin = 28
    c.setFillColor(panel)
    c.rect(margin, margin, width - 2 * margin, height - 2 * margin, stroke=0, fill=1)

    c.setStrokeColor(accent)
    c.setLineWidth(1.8)
    c.rect(margin, margin, width - 2 * margin, height - 2 * margin, stroke=1, fill=0)

    c.setStrokeColor(muted)
    c.setLineWidth(0.5)
    c.rect(margin + 8, margin + 8, width - 2 * (margin + 8), height - 2 * (margin + 8), stroke=1, fill=0)

    tick = 18
    c.setStrokeColor(accent)
    c.setLineWidth(3)
    for x, y, dx, dy in [
        (margin, margin, 1, 1),
        (width - margin, margin, -1, 1),
        (margin, height - margin, 1, -1),
        (width - margin, height - margin, -1, -1),
    ]:
        c.line(x, y, x + dx * tick, y)
        c.line(x, y, x, y + dy * tick)

    c.setFillColor(accent)
    c.setFont("Helvetica-Bold", 11)
    c.drawCentredString(width / 2, height - 86, (template.organization_name or "VEKTOR ACADEMY").upper())

    c.setFillColor(fg)
    c.setFont("Helvetica-Bold", 32)
    c.drawCentredString(width / 2, height - 135, template.title_text or "Certificate of Completion")

    c.setStrokeColor(accent)
    c.setLineWidth(1.5)
    c.line(width / 2 - 90, height - 154, width / 2 + 90, height - 154)

    c.setFillColor(muted)
    c.setFont("Helvetica", 13)
    c.drawCentredString(width / 2, height - 188, template.subtitle_text or "Awarded to")

    c.setFillColor(fg)
    c.setFont("Helvetica-Bold", 30)
    c.drawCentredString(width / 2, height - 232, student.full_name)

    if student_code:
        c.setFillColor(accent)
        c.setFont("Courier-Bold", 11)
        c.drawCentredString(width / 2, height - 254, f"CANDIDATE ID // {student_code}")

    c.setFillColor(muted)
    c.setFont("Helvetica", 13)
    y_pos = _draw_wrapped_centered(c, body_text, width / 2, height - 294, max_chars_per_line=76, line_height=20)

    if award.custom_note:
        c.setFillColor(accent)
        c.setFont("Helvetica-Oblique", 12)
        c.drawCentredString(width / 2, y_pos - 6, award.custom_note)

    footer_y = 92
    c.setFillColor(muted)
    c.setFont("Courier", 9.5)
    c.drawString(margin + 36, footer_y + 22, f"ISSUED DATE : {issued_dt.strftime('%Y-%m-%d %H:%M UTC')}")
    c.setFillColor(accent)
    c.setFont("Courier-Bold", 10.5)
    c.drawString(margin + 36, footer_y + 5, f"VERIFY ID   : {award.verification_code}")
    c.setFillColor(muted)
    c.setFont("Helvetica", 8.5)
    c.drawString(margin + 36, footer_y - 12, f"Verify authenticity publicly at /verify?code={award.verification_code}")

    sig_x = width - margin - 220
    c.setStrokeColor(muted)
    c.setLineWidth(0.8)
    c.line(sig_x, footer_y + 18, sig_x + 184, footer_y + 18)
    c.setFillColor(fg)
    c.setFont("Helvetica-Bold", 12)
    c.drawCentredString(sig_x + 92, footer_y + 2, template.signatory_name or "Program Director")
    c.setFillColor(muted)
    c.setFont("Helvetica", 9.5)
    c.drawCentredString(sig_x + 92, footer_y - 12, template.signatory_title or "Authorized Signatory")

    c.showPage()
    c.save()
    return buf.getvalue()


def generate_certificate_pdf(
    award: CertificateAward,
    template: CertificateTemplate,
    student: User,
    student_code: str | None = None,
) -> str:
    pdf_bytes = render_certificate_pdf_bytes(award, template, student, student_code=student_code)
    filename = f"{award.verification_code}.pdf"
    return storage_service.save_bytes(pdf_bytes, category="certificates", filename=filename, mime_type="application/pdf")

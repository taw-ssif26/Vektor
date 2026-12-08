from __future__ import annotations

import io
from datetime import datetime, timezone

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.pdfgen import canvas

from app.models.entities import CertificateAward, CertificateTemplate, User
from app.services.storage import storage_service


def generate_certificate_pdf(
    award: CertificateAward,
    template: CertificateTemplate,
    student: User,
    student_code: str | None = None,
) -> str:
    """
    Renders a crisp, publication-grade vector A4 Landscape PDF certificate with verification ID
    and saves it via storage_service. Returns pdf_file_key.
    """
    buf = io.BytesIO()
    width, height = landscape(A4)
    c = canvas.Canvas(buf, pagesize=(width, height))

    style = template.background_style or "obsidian_gold"
    if style == "minimal_ivory":
        bg = colors.HexColor("#FAF9F5")
        fg = colors.HexColor("#111827")
        muted = colors.HexColor("#4B5563")
        panel = colors.HexColor("#F3F1EA")
    elif style == "cyber_emerald":
        bg = colors.HexColor("#06110E")
        fg = colors.HexColor("#ECFDF5")
        muted = colors.HexColor("#9CA3AF")
        panel = colors.HexColor("#0B1F19")
    else:  # obsidian_gold
        bg = colors.HexColor("#09090B")
        fg = colors.HexColor("#FAFAFA")
        muted = colors.HexColor("#A1A1AA")
        panel = colors.HexColor("#121216")

    try:
        accent = colors.HexColor(template.accent_hex or "#10B981")
    except Exception:
        accent = colors.HexColor("#10B981")

    # Background fill
    c.setFillColor(bg)
    c.rect(0, 0, width, height, stroke=0, fill=1)

    # Inner architectural frame
    margin = 28
    c.setFillColor(panel)
    c.rect(margin, margin, width - 2 * margin, height - 2 * margin, stroke=0, fill=1)

    c.setStrokeColor(accent)
    c.setLineWidth(1.8)
    c.rect(margin, margin, width - 2 * margin, height - 2 * margin, stroke=1, fill=0)

    c.setStrokeColor(muted)
    c.setLineWidth(0.5)
    c.rect(margin + 8, margin + 8, width - 2 * (margin + 8), height - 2 * (margin + 8), stroke=1, fill=0)

    # Corner technical ticks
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

    # Header Organization
    c.setFillColor(accent)
    c.setFont("Helvetica-Bold", 11)
    c.drawCentredString(width / 2, height - 86, (template.organization_name or "VEKTOR ACADEMY").upper())

    # Certificate Title
    c.setFillColor(fg)
    c.setFont("Helvetica-Bold", 32)
    c.drawCentredString(width / 2, height - 135, template.title_text or "Certificate of Excellence")

    # Divider line
    c.setStrokeColor(accent)
    c.setLineWidth(1.5)
    c.line(width / 2 - 90, height - 154, width / 2 + 90, height - 154)

    # Subtitle
    c.setFillColor(muted)
    c.setFont("Helvetica", 13)
    c.drawCentredString(width / 2, height - 188, template.subtitle_text or "This certifies that")

    # Recipient Name
    c.setFillColor(fg)
    c.setFont("Helvetica-Bold", 30)
    c.drawCentredString(width / 2, height - 232, student.full_name)

    if student_code:
        c.setFillColor(accent)
        c.setFont("Courier-Bold", 11)
        c.drawCentredString(width / 2, height - 254, f"CANDIDATE ID // {student_code}")

    # Body text wrapped
    body_text = (template.body_template or "").replace("{{context_name}}", award.context_name).replace(
        "{{student_name}}", student.full_name
    )
    c.setFillColor(muted)
    c.setFont("Helvetica", 13)
    words = body_text.split()
    lines: list[str] = []
    cur: list[str] = []
    for w in words:
        cur.append(w)
        if len(" ".join(cur)) > 76:
            cur.pop()
            lines.append(" ".join(cur))
            cur = [w]
    if cur:
        lines.append(" ".join(cur))

    y_pos = height - 294
    for line in lines[:3]:
        c.drawCentredString(width / 2, y_pos, line)
        y_pos -= 20

    if award.custom_note:
        c.setFillColor(accent)
        c.setFont("Helvetica-Oblique", 12)
        c.drawCentredString(width / 2, y_pos - 6, award.custom_note)

    # Footer Signatures & Verification Block
    footer_y = 92
    # Left: Issue Date & Verification Code
    c.setFillColor(muted)
    c.setFont("Courier", 9.5)
    issued_dt = award.issued_at or datetime.now(timezone.utc)
    c.drawString(margin + 36, footer_y + 22, f"ISSUED DATE : {issued_dt.strftime('%Y-%m-%d %H:%M UTC')}")
    c.setFillColor(accent)
    c.setFont("Courier-Bold", 10.5)
    c.drawString(margin + 36, footer_y + 5, f"VERIFY ID   : {award.verification_code}")
    c.setFillColor(muted)
    c.setFont("Helvetica", 8.5)
    c.drawString(margin + 36, footer_y - 12, f"Verify authenticity publicly at /verify/{award.verification_code}")

    # Right: Signatory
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

    pdf_bytes = buf.getvalue()
    filename = f"{award.verification_code}.pdf"
    return storage_service.save_bytes(pdf_bytes, category="certificates", filename=filename, mime_type="application/pdf")

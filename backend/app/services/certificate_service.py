from __future__ import annotations

import hashlib
import io
import os
from datetime import datetime, timezone
from typing import Any

from pypdf import PdfReader, PdfWriter
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

from app.models.entities import CertificateAward, CertificateTemplate, User
from app.services.storage import storage_service

# Register bundled calligraphic/semi-cursive TrueType fonts + system DejaVu TrueType fonts
_BUNDLED_FONTS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "fonts")
_DEJAVU_DIR = "/usr/share/fonts/truetype/dejavu"
_REGISTERED_TTF: set[str] = set()


def _ensure_system_ttfonts() -> None:
    bundled_candidates = [
        ("GreatVibes", "GreatVibes-Regular.ttf"),
        ("AlexBrush", "AlexBrush-Regular.ttf"),
        ("Allura", "Allura-Regular.ttf"),
        ("PinyonScript", "PinyonScript-Regular.ttf"),
        ("Sacramento", "Sacramento-Regular.ttf"),
        ("DancingScript", "DancingScript-Regular.ttf"),
        ("Satisfy", "Satisfy-Regular.ttf"),
        ("Caveat", "Caveat-Regular.ttf"),
        ("CormorantItalic", "CormorantGaramond-Italic.ttf"),
        ("PlayfairItalic", "PlayfairDisplay-Italic.ttf"),
    ]
    for font_name, filename in bundled_candidates:
        if font_name in _REGISTERED_TTF:
            continue
        full_path = os.path.join(_BUNDLED_FONTS_DIR, filename)
        if os.path.isfile(full_path):
            try:
                pdfmetrics.registerFont(TTFont(font_name, full_path))
                _REGISTERED_TTF.add(font_name)
            except Exception:
                pass

    dejavu_candidates = [
        ("DejaVuSans", "DejaVuSans.ttf"),
        ("DejaVuSans-Bold", "DejaVuSans-Bold.ttf"),
        ("DejaVuSerif", "DejaVuSerif.ttf"),
        ("DejaVuSerif-Bold", "DejaVuSerif-Bold.ttf"),
        ("DejaVuSansMono", "DejaVuSansMono.ttf"),
        ("DejaVuSansMono-Bold", "DejaVuSansMono-Bold.ttf"),
        ("DejaVuSansMono-Oblique", "DejaVuSansMono-Oblique.ttf"),
    ]
    for font_name, filename in dejavu_candidates:
        if font_name in _REGISTERED_TTF:
            continue
        full_path = os.path.join(_DEJAVU_DIR, filename)
        if os.path.isfile(full_path):
            try:
                pdfmetrics.registerFont(TTFont(font_name, full_path))
                _REGISTERED_TTF.add(font_name)
            except Exception:
                pass


FONT_CATALOG: dict[str, dict[str, str]] = {
    "helvetica": {
        "regular": "Helvetica",
        "bold": "Helvetica-Bold",
        "italic": "Helvetica-Oblique",
        "bold_italic": "Helvetica-BoldOblique",
    },
    "times": {
        "regular": "Times-Roman",
        "bold": "Times-Bold",
        "italic": "Times-Italic",
        "bold_italic": "Times-BoldItalic",
    },
    "times_italic": {
        "regular": "Times-Italic",
        "bold": "Times-BoldItalic",
        "italic": "Times-Italic",
        "bold_italic": "Times-BoldItalic",
    },
    "courier": {
        "regular": "Courier",
        "bold": "Courier-Bold",
        "italic": "Courier-Oblique",
        "bold_italic": "Courier-BoldOblique",
    },
    "dejavu_sans": {
        "regular": "DejaVuSans",
        "bold": "DejaVuSans-Bold",
        "italic": "DejaVuSans",
        "bold_italic": "DejaVuSans-Bold",
    },
    "dejavu_serif": {
        "regular": "DejaVuSerif",
        "bold": "DejaVuSerif-Bold",
        "italic": "DejaVuSerif",
        "bold_italic": "DejaVuSerif-Bold",
    },
    "dejavu_mono": {
        "regular": "DejaVuSansMono",
        "bold": "DejaVuSansMono-Bold",
        "italic": "DejaVuSansMono-Oblique",
        "bold_italic": "DejaVuSansMono-Bold",
    },
    # Cursive / Calligraphic Script Fonts
    "great_vibes": {
        "regular": "GreatVibes",
        "bold": "GreatVibes",
        "italic": "GreatVibes",
        "bold_italic": "GreatVibes",
    },
    "alex_brush": {
        "regular": "AlexBrush",
        "bold": "AlexBrush",
        "italic": "AlexBrush",
        "bold_italic": "AlexBrush",
    },
    "allura": {
        "regular": "Allura",
        "bold": "Allura",
        "italic": "Allura",
        "bold_italic": "Allura",
    },
    "pinyon_script": {
        "regular": "PinyonScript",
        "bold": "PinyonScript",
        "italic": "PinyonScript",
        "bold_italic": "PinyonScript",
    },
    "sacramento": {
        "regular": "Sacramento",
        "bold": "Sacramento",
        "italic": "Sacramento",
        "bold_italic": "Sacramento",
    },
    # Semi-Cursive / Flowing Script & Chancery Italic Fonts
    "dancing_script": {
        "regular": "DancingScript",
        "bold": "DancingScript",
        "italic": "DancingScript",
        "bold_italic": "DancingScript",
    },
    "satisfy": {
        "regular": "Satisfy",
        "bold": "Satisfy",
        "italic": "Satisfy",
        "bold_italic": "Satisfy",
    },
    "caveat": {
        "regular": "Caveat",
        "bold": "Caveat",
        "italic": "Caveat",
        "bold_italic": "Caveat",
    },
    "cormorant_italic": {
        "regular": "CormorantItalic",
        "bold": "CormorantItalic",
        "italic": "CormorantItalic",
        "bold_italic": "CormorantItalic",
    },
    "playfair_italic": {
        "regular": "PlayfairItalic",
        "bold": "PlayfairItalic",
        "italic": "PlayfairItalic",
        "bold_italic": "PlayfairItalic",
    },
}

DEFAULT_LAYOUT_CONFIG: dict[str, Any] = {
    # Global Typography & Color Defaults (Customizable in Admin Studio for both Designer PDF & Vector Themes)
    "use_custom_colors": False,
    "text_color_hex": "#051F20",
    "muted_color_hex": "#475569",
    "student_name_color_hex": "",  # Empty = inherit text_color_hex (or theme fg)
    "body_color_hex": "",          # Empty = inherit muted_color_hex
    "code_color_hex": "",          # Empty = inherit accent_hex
    "meta_color_hex": "",          # Empty = inherit muted_color_hex / accent_hex
    "primary_font": "helvetica",
    "student_name_font": "great_vibes",
    "student_name_bold": True,
    "body_font": "helvetica",
    "mono_font": "courier",
    "custom_font_asset_key": None,
    "custom_font_filename": None,
    # Coordinates as percentages of page width/height (0 = left/bottom, 100 = right/top)
    "show_header": False,  # When designer PDF already includes header/title/signatures, only stamp dynamic fields!
    "show_title": False,
    "show_subtitle": False,
    "show_signatory": False,
    "show_student_name": True,
    "student_name_x_pct": 50.0,
    "student_name_y_pct": 52.0,
    "student_name_size": 36,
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


def _safe_color(hex_str: str | None, fallback: str = "#235347") -> colors.Color:
    cleaned = (hex_str or "").strip()
    if not cleaned:
        return colors.HexColor(fallback)
    try:
        return colors.HexColor(cleaned)
    except Exception:
        return colors.HexColor(fallback)


def _register_custom_ttf_from_storage(asset_key: str | None) -> str | None:
    """
    Loads an admin-uploaded `.ttf` font from storage (local or Neon S3) and registers it with ReportLab
    under a deterministic font name so custom brand/calligraphy fonts render cleanly in generated PDFs.
    """
    if not asset_key:
        return None
    font_id = "CustomCertFont_" + hashlib.sha1(asset_key.encode("utf-8")).hexdigest()[:12]
    if font_id in _REGISTERED_TTF:
        return font_id
    try:
        ttf_bytes = storage_service.read_bytes(asset_key)
        pdfmetrics.registerFont(TTFont(font_id, io.BytesIO(ttf_bytes)))
        _REGISTERED_TTF.add(font_id)
        return font_id
    except Exception:
        return None


def _resolve_font(
    choice: str | None,
    variant: str = "regular",
    custom_font_name: str | None = None,
) -> str:
    _ensure_system_ttfonts()
    key = (choice or "helvetica").strip().lower()
    if key == "custom":
        if custom_font_name:
            return custom_font_name
        key = "helvetica"

    spec = FONT_CATALOG.get(key) or FONT_CATALOG["helvetica"]
    font_name = spec.get(variant) or spec["regular"]

    # Graceful fallback if a TrueType font wasn't present
    if font_name not in {
        "Helvetica",
        "Helvetica-Bold",
        "Helvetica-Oblique",
        "Helvetica-BoldOblique",
        "Times-Roman",
        "Times-Bold",
        "Times-Italic",
        "Times-BoldItalic",
        "Courier",
        "Courier-Bold",
        "Courier-Oblique",
        "Courier-BoldOblique",
    } and font_name not in _REGISTERED_TTF:
        fallback_key = "times_italic" if key in {
            "great_vibes",
            "alex_brush",
            "allura",
            "pinyon_script",
            "sacramento",
            "dancing_script",
            "satisfy",
            "caveat",
            "cormorant_italic",
            "playfair_italic",
        } else "times" if "Serif" in font_name else "courier" if "Mono" in font_name else "helvetica"
        return FONT_CATALOG[fallback_key].get(variant, "Helvetica")
    return font_name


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
    Generates a crisp vector PDF certificate with customizable font families, custom uploaded `.ttf` fonts,
    and per-element hex colors across both Designer PDF Overlays and Built-in Vector Themes.
    """
    layout = {**DEFAULT_LAYOUT_CONFIG, **(template.layout_config or {})}
    accent = _safe_color(template.accent_hex, "#235347")
    issued_dt = award.issued_at or datetime.now(timezone.utc)
    body_text = (
        (template.body_template or "")
        .replace("{{context_name}}", award.context_name or "")
        .replace("{{student_name}}", student.full_name or "")
        .replace("{{student_code}}", student_code or "")
        .replace("{{verification_code}}", award.verification_code or "")
        .replace("{{issue_date}}", issued_dt.strftime("%Y-%m-%d"))
    )

    # Resolve typography selections (including optional custom uploaded .ttf font)
    custom_ttf = _register_custom_ttf_from_storage(layout.get("custom_font_asset_key"))
    primary_choice = layout.get("primary_font") or "helvetica"
    name_choice = layout.get("student_name_font") or primary_choice
    body_choice = layout.get("body_font") or primary_choice
    mono_choice = layout.get("mono_font") or "courier"
    name_variant = "bold" if layout.get("student_name_bold", True) else "regular"

    header_font = _resolve_font(primary_choice, "bold", custom_ttf)
    title_font = _resolve_font(primary_choice, "bold", custom_ttf)
    subtitle_font = _resolve_font(primary_choice, "regular", custom_ttf)
    name_font = _resolve_font(name_choice, name_variant, custom_ttf)
    body_font_name = _resolve_font(body_choice, "regular", custom_ttf)
    note_font_name = _resolve_font(body_choice, "italic", custom_ttf)
    mono_reg_font = _resolve_font(mono_choice, "regular", custom_ttf)
    mono_bold_font = _resolve_font(mono_choice, "bold", custom_ttf)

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

        fg = _safe_color(layout.get("text_color_hex"), "#051F20")
        muted = _safe_color(layout.get("muted_color_hex"), "#475569")
        name_color = _safe_color(layout.get("student_name_color_hex"), layout.get("text_color_hex") or "#051F20")
        body_color = _safe_color(layout.get("body_color_hex"), layout.get("muted_color_hex") or "#475569")
        code_color = _safe_color(layout.get("code_color_hex"), template.accent_hex or "#235347")
        meta_color = _safe_color(layout.get("meta_color_hex"), layout.get("muted_color_hex") or "#475569")

        if layout.get("show_header"):
            c.setFillColor(accent)
            c.setFont(header_font, 11)
            c.drawCentredString(width * 0.5, height * 0.85, (template.organization_name or "").upper())

        if layout.get("show_title"):
            c.setFillColor(fg)
            c.setFont(title_font, 30)
            c.drawCentredString(width * 0.5, height * 0.76, template.title_text or "")

        if layout.get("show_subtitle"):
            c.setFillColor(muted)
            c.setFont(subtitle_font, 13)
            c.drawCentredString(width * 0.5, height * 0.65, template.subtitle_text or "")

        if layout.get("show_student_name", True):
            nx = width * (float(layout.get("student_name_x_pct", 50.0)) / 100.0)
            ny = height * (float(layout.get("student_name_y_pct", 52.0)) / 100.0)
            nsize = int(layout.get("student_name_size", 30))
            c.setFillColor(name_color)
            c.setFont(name_font, nsize)
            c.drawCentredString(nx, ny, student.full_name)

        if layout.get("show_student_code", True) and student_code:
            cx_pos = width * (float(layout.get("student_code_x_pct", 50.0)) / 100.0)
            cy_pos = height * (float(layout.get("student_code_y_pct", 46.5)) / 100.0)
            csize = int(layout.get("student_code_size", 11))
            c.setFillColor(code_color)
            c.setFont(mono_bold_font, csize)
            c.drawCentredString(cx_pos, cy_pos, f"ID: {student_code}")

        y_after_body = height * (float(layout.get("body_y_pct", 39.0)) / 100.0)
        if layout.get("show_body", True) and body_text.strip():
            bx = width * (float(layout.get("body_x_pct", 50.0)) / 100.0)
            by = y_after_body
            bsize = int(layout.get("body_size", 13))
            c.setFillColor(body_color)
            c.setFont(body_font_name, bsize)
            y_after_body = _draw_wrapped_centered(c, body_text, bx, by, max_chars_per_line=76, line_height=bsize + 6)

        if layout.get("show_custom_note", True) and award.custom_note:
            c.setFillColor(code_color)
            c.setFont(note_font_name, 11.5)
            c.drawCentredString(width * 0.5, y_after_body - 4, award.custom_note)

        if layout.get("show_issue_date", True):
            dx = width * (float(layout.get("issue_date_x_pct", 14.0)) / 100.0)
            dy = height * (float(layout.get("issue_date_y_pct", 14.5)) / 100.0)
            c.setFillColor(meta_color)
            c.setFont(mono_reg_font, 9.5)
            c.drawString(dx, dy, f"ISSUED: {issued_dt.strftime('%Y-%m-%d')}")

        if layout.get("show_verify_code", True):
            vx = width * (float(layout.get("verify_code_x_pct", 14.0)) / 100.0)
            vy = height * (float(layout.get("verify_code_y_pct", 11.0)) / 100.0)
            c.setFillColor(code_color)
            c.setFont(mono_bold_font, 10)
            c.drawString(vx, vy, f"VERIFY ID: {award.verification_code}")

        if layout.get("show_signatory"):
            sig_x = width * 0.72
            sig_y = height * 0.13
            c.setStrokeColor(muted)
            c.setLineWidth(0.8)
            c.line(sig_x - 80, sig_y + 14, sig_x + 80, sig_y + 14)
            c.setFillColor(fg)
            c.setFont(title_font, 11.5)
            c.drawCentredString(sig_x, sig_y, template.signatory_name or "")
            c.setFillColor(muted)
            c.setFont(subtitle_font, 9.5)
            c.drawCentredString(sig_x, sig_y - 12, template.signatory_title or "")

        c.showPage()
        c.save()

        if is_pdf_asset:
            overlay_reader = PdfReader(io.BytesIO(overlay_buf.getvalue()))
            writer = PdfWriter()
            merged_first = writer.add_page(base_page)
            merged_first.merge_page(overlay_reader.pages[0])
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

    style = template.background_style or "codesphere_royal"
    if style == "minimal_ivory":
        bg = colors.HexColor("#FAF9F5")
        fg = colors.HexColor("#051F20")
        muted = colors.HexColor("#4B5563")
        panel = colors.HexColor("#FFFFFF")
    elif style == "cyber_emerald":
        bg = colors.HexColor("#051F20")
        fg = colors.HexColor("#DAF1DE")
        muted = colors.HexColor("#8EB69B")
        panel = colors.HexColor("#0B2B26")
    elif style == "codesphere_royal":
        bg = colors.HexColor("#F4FAF6")
        fg = colors.HexColor("#051F20")
        muted = colors.HexColor("#3E5E4F")
        panel = colors.HexColor("#FFFFFF")
        if not (template.accent_hex or "").strip():
            accent = colors.HexColor("#235347")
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

    # Apply custom font color overrides on built-in vector themes when configured by Admin
    if layout.get("use_custom_colors"):
        if (layout.get("text_color_hex") or "").strip():
            fg = _safe_color(layout.get("text_color_hex"))
        if (layout.get("muted_color_hex") or "").strip():
            muted = _safe_color(layout.get("muted_color_hex"))

    name_color = (
        _safe_color(layout.get("student_name_color_hex"))
        if (layout.get("student_name_color_hex") or "").strip()
        else fg
    )
    body_color = (
        _safe_color(layout.get("body_color_hex"))
        if (layout.get("body_color_hex") or "").strip()
        else muted
    )
    code_color = (
        _safe_color(layout.get("code_color_hex"))
        if (layout.get("code_color_hex") or "").strip()
        else accent
    )
    meta_color = (
        _safe_color(layout.get("meta_color_hex"))
        if (layout.get("meta_color_hex") or "").strip()
        else muted
    )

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
    c.setFont(header_font, 11)
    c.drawCentredString(width / 2, height - 86, (template.organization_name or "CODESPHERE").upper())

    c.setFillColor(fg)
    c.setFont(title_font, 32)
    c.drawCentredString(width / 2, height - 135, template.title_text or "Certificate of Completion")

    c.setStrokeColor(accent)
    c.setLineWidth(1.5)
    c.line(width / 2 - 90, height - 154, width / 2 + 90, height - 154)

    c.setFillColor(muted)
    c.setFont(subtitle_font, 13)
    c.drawCentredString(width / 2, height - 188, template.subtitle_text or "Awarded to")

    nsize = int(layout.get("student_name_size", 30))
    c.setFillColor(name_color)
    c.setFont(name_font, nsize)
    c.drawCentredString(width / 2, height - 232, student.full_name)

    if student_code:
        csize = int(layout.get("student_code_size", 11))
        c.setFillColor(code_color)
        c.setFont(mono_bold_font, csize)
        c.drawCentredString(width / 2, height - 254, f"CANDIDATE ID // {student_code}")

    bsize = int(layout.get("body_size", 13))
    c.setFillColor(body_color)
    c.setFont(body_font_name, bsize)
    y_pos = _draw_wrapped_centered(c, body_text, width / 2, height - 294, max_chars_per_line=76, line_height=bsize + 7)

    if award.custom_note:
        c.setFillColor(code_color)
        c.setFont(note_font_name, 12)
        c.drawCentredString(width / 2, y_pos - 6, award.custom_note)

    footer_y = 92
    c.setFillColor(meta_color)
    c.setFont(mono_reg_font, 9.5)
    c.drawString(margin + 36, footer_y + 22, f"ISSUED DATE : {issued_dt.strftime('%Y-%m-%d %H:%M UTC')}")
    c.setFillColor(code_color)
    c.setFont(mono_bold_font, 10.5)
    c.drawString(margin + 36, footer_y + 5, f"VERIFY ID   : {award.verification_code}")
    c.setFillColor(meta_color)
    c.setFont(subtitle_font, 8.5)
    c.drawString(margin + 36, footer_y - 12, f"Verify authenticity publicly at /verify?code={award.verification_code}")

    sig_x = width - margin - 220
    c.setStrokeColor(muted)
    c.setLineWidth(0.8)
    c.line(sig_x, footer_y + 18, sig_x + 184, footer_y + 18)
    c.setFillColor(fg)
    c.setFont(title_font, 12)
    c.drawCentredString(sig_x + 92, footer_y + 2, template.signatory_name or "Program Director")
    c.setFillColor(muted)
    c.setFont(subtitle_font, 9.5)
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

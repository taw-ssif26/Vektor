from __future__ import annotations

import re
from urllib.parse import parse_qs, urlparse


YOUTUBE_ID_REGEX = re.compile(r"^[a-zA-Z0-9_-]{11}$")


def parse_youtube_url(url: str) -> dict[str, str | None]:
    """
    Parse standard YouTube URLs, youtu.be short URLs, /shorts/ URLs, /embed/ URLs, and playlist parameters.
    Returns {'video_id': str | None, 'playlist_id': str | None, 'canonical_url': str | None}.
    """
    if not url or not url.strip():
        return {"video_id": None, "playlist_id": None, "canonical_url": None}

    cleaned = url.strip()
    if YOUTUBE_ID_REGEX.match(cleaned):
        return {
            "video_id": cleaned,
            "playlist_id": None,
            "canonical_url": f"https://www.youtube.com/watch?v={cleaned}",
        }

    try:
        parsed = urlparse(cleaned)
    except Exception:
        return {"video_id": None, "playlist_id": None, "canonical_url": None}

    host = (parsed.netloc or "").lower().replace("www.", "").replace("m.", "")
    query = parse_qs(parsed.query)
    playlist_id = query.get("list", [None])[0]
    video_id: str | None = None

    if host == "youtu.be":
        candidate = parsed.path.lstrip("/").split("/")[0]
        if YOUTUBE_ID_REGEX.match(candidate):
            video_id = candidate
    elif host in ("youtube.com", "youtube-nocookie.com"):
        path_parts = [p for p in parsed.path.split("/") if p]
        if parsed.path == "/watch":
            candidate = query.get("v", [None])[0]
            if candidate and YOUTUBE_ID_REGEX.match(candidate):
                video_id = candidate
        elif len(path_parts) >= 2 and path_parts[0] in ("shorts", "embed", "live", "v"):
            candidate = path_parts[1]
            if YOUTUBE_ID_REGEX.match(candidate):
                video_id = candidate
        elif parsed.path == "/playlist" and playlist_id:
            video_id = None

    canonical = None
    if video_id:
        canonical = f"https://www.youtube.com/watch?v={video_id}"
        if playlist_id:
            canonical += f"&list={playlist_id}"
    elif playlist_id:
        canonical = f"https://www.youtube.com/playlist?list={playlist_id}"

    return {
        "video_id": video_id,
        "playlist_id": playlist_id,
        "canonical_url": canonical,
    }


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", text.strip().lower()).strip("-")
    return slug or "item"


def sanitize_csv_cell(value: object) -> str:
    """Prevent CSV / spreadsheet formula injection (=, +, -, @, tab, CR)."""
    if value is None:
        return ""
    s = str(value)
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{s}"
    return s

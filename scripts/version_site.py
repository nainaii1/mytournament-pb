"""Stamp content-based URLs in the static page before publishing."""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def versioned_html(root):
    html = (root / "index.html").read_text(encoding="utf-8")
    for asset in ("app.js", "style.css"):
        digest = hashlib.sha256((root / asset).read_bytes()).hexdigest()[:12]
        pattern = rf'"{re.escape(asset)}(?:\?v=[\da-f]+)?"'
        html, count = re.subn(pattern, f'"{asset}?v={digest}"', html)
        if count != 1:
            raise ValueError(f"Expected a single reference to {asset}")

    # Returning tabs can detect data-only releases by revalidating the small HTML page.
    html = re.sub(r' data-release="[\da-f]+"', '', html, count=1)
    release = hashlib.sha256(html.encode("utf-8"))
    release.update((root / "data/tournaments.json").read_bytes())
    return html.replace('<html lang="en"', f'<html lang="en" data-release="{release.hexdigest()[:16]}"', 1)


if __name__ == "__main__":
    (ROOT / "index.html").write_text(versioned_html(ROOT), encoding="utf-8")

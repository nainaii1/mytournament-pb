import tempfile
import unittest
from pathlib import Path

from scripts.version_site import ROOT, versioned_html


class SiteVersions(unittest.TestCase):
    def test_public_page_matches_current_files(self):
        self.assertEqual((ROOT / "index.html").read_text(encoding="utf-8"), versioned_html(ROOT),
                         "Run python3 scripts/version_site.py and commit index.html")

    def test_only_changed_assets_get_new_urls(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "data").mkdir()
            page = root / "index.html"
            page.write_text('<html lang="en">\n<link href="style.css">\n<script src="app.js"></script>')
            for path in ("app.js", "style.css", "data/tournaments.json"):
                (root / path).write_text("old")
            original = versioned_html(root)
            page.write_text(original)
            self.assertEqual(original, versioned_html(root))
            for path, changed in [("app.js", [0, 2]), ("style.css", [0, 1]), ("data/tournaments.json", [0])]:
                with self.subTest(path=path):
                    (root / path).write_text("new")
                    pairs = zip(original.splitlines(), versioned_html(root).splitlines())
                    self.assertEqual([i for i, (a, b) in enumerate(pairs) if a != b], changed)
                    (root / path).write_text("old")

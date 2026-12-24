"""First run and upgrades. No real profile, shortcuts or browser launches."""
from contextlib import redirect_stdout
from io import StringIO
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

SKILL = Path(__file__).resolve().parents[1] / "multisubject-lesson-video"
sys.path.insert(0, str(SKILL / "scripts"))
import teacher_site as site
import welcome


class FirstOpenTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.home = self.root / "教师 资料"
        self.gallery = self.home / "课影工坊.html"
        self.marker = self.home / "opening.state"
        self.src = self.root / "放映厅"
        (self.src / "scene").mkdir(parents=True)
        for name in site.SCENE_FILES:
            (self.src / "scene" / name).write_bytes(b"sample")
        for name in ("index.html", "world.js"):
            (self.src / name).write_text(name, encoding="utf8")
        self.use(patch.dict(os.environ, LESSON_HOME=str(self.home), LESSON_NO_SHORTCUT="1",
                            KY_WELCOME_RUNTIME="1"))
        self.use(patch.object(site, "INTRO", self.src))
        self.use(patch.object(site, "gallery_bytes", return_value='<a href="放映厅/index.html">'.encode()))
        self.use(patch("doctor.check", return_value={"speech": [], "missing": []}))
        self.browser = self.use(patch("os.startfile" if os.name == "nt" else "webbrowser.open",
                                      return_value=True))

    def use(self, patcher):
        obj = patcher.start()
        self.addCleanup(patcher.stop)
        return obj

    def visit(self, *args):
        with redirect_stdout(StringIO()) as stream:
            self.assertEqual(welcome.main(list(args)), 0)
        return stream.getvalue()

    def requested(self, path):
        self.browser.assert_called_with(str(path) if os.name == "nt" else path.as_uri())

    def test_first_then_return_and_replay(self):
        self.visit()
        intro = next(self.home.glob("放映厅-*/index.html"))
        self.requested(intro)
        self.assertIn(intro.relative_to(self.home).as_posix(), self.gallery.read_text("utf8"))
        self.assertEqual(self.marker.read_bytes(), b"opened")
        self.visit()
        self.requested(self.gallery)
        self.assertEqual(self.browser.call_count, 2)
        self.assertEqual(site.install(), self.gallery)

    def test_no_browser_and_failed_open_do_not_consume_first_visit(self):
        self.visit("--no-browser")
        self.browser.assert_not_called()
        self.browser.side_effect = OSError("unavailable")
        self.assertIn("请直接点击", self.visit())
        self.assertEqual(self.marker.read_bytes(), b"pending")
        self.browser.side_effect = None
        self.visit()
        self.requested(next(self.home.glob("放映厅-*/index.html")))

    def test_existing_gallery_or_old_report_bypass_intro(self):
        self.home.mkdir()
        legacy = self.home / "site.sha256"
        legacy.write_text("old", encoding="ascii")
        self.visit()
        self.requested(self.gallery)
        legacy.unlink()
        self.visit()
        self.requested(self.gallery)
        self.assertFalse(self.marker.exists())

    def test_missing_asset_opens_gallery(self):
        (self.src / "scene" / "dial.webp").unlink()
        self.assertIn("开场资源不可用", self.visit())
        self.requested(self.gallery)
        self.assertNotIn("href=", self.gallery.read_text("utf8"))

    def test_do_not_launch_or_overwrite_modified_cinema(self):
        self.visit("--no-browser")
        intro = next(self.home.glob("放映厅-*/index.html"))
        intro.write_bytes(b"custom")
        self.visit()
        self.requested(self.gallery)
        self.assertEqual(intro.read_bytes(), b"custom")
        self.assertNotIn("href=", self.gallery.read_text("utf8"))

    def test_preserve_custom_gallery_and_resolve_relative_links(self):
        self.home.mkdir()
        self.gallery.write_bytes(b"custom")
        self.visit()
        intro = next((self.home / "内置片库").glob("*/放映厅-*/index.html"))
        self.requested(intro)
        self.assertEqual(self.gallery.read_bytes(), b"custom")
        self.visit()
        self.requested(intro.parent.parent / self.gallery.name)

    def test_real_offline_bundle(self):
        root = SKILL / "assets" / "放映厅"
        with patch.object(site, "INTRO", root):
            self.assertEqual(len(site.intro_files()), len(site.SCENE_FILES) + 2)
        self.assertIn('href="../课影工坊.html"', (root / "index.html").read_text("utf8"))
        self.assertIn('href="放映厅/index.html"', site.SITE.read_text("utf8"))


if __name__ == "__main__":
    unittest.main()

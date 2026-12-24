"""Independent checks for original work, gallery notation, and the teacher package."""
import contextlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[1] / "multisubject-lesson-video"
sys.path.insert(0, str(ROOT / "scripts"))
import specialists as sp
import teaching as teaching
from teacher_site import manual_numbers


def route(*args):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        sp.route([*args, "--describe"])
    return json.loads(out.getvalue())


class TransferTests(unittest.TestCase):
    def test_equivalent_choices(self):
        topic = "给初中生讲清一次接力赛的变化，用中文，不要旁白"
        checks = set()
        for n, (mid, lead) in manual_numbers().items():
            with self.subTest(number=n):
                a = route("--request", f"我想用手册第{n}号", "--topic", topic)
                b = route("--style", mid, "--topic", topic)
                c = route("--request", f"用 {mid} 的画风，{topic}")
                for x in (a, b, c):
                    self.assertEqual((x["method"], x["mode"]), (mid, "original"))
                    self.assertIn(topic, x["topic"])
                    self.assertEqual(x["lessonMethod"], a["lessonMethod"])
                    self.assertEqual(x["proof"], a["proof"])
                    self.assertEqual(x["storyboard"]["camera"], a["storyboard"]["camera"])
                    if n in ("15", "16"):
                        self.assertIn("referenceWarning", x)
                        self.assertNotIn("reference", x)
                    else:
                        self.assertEqual(x["reference"]["id"], lead)
                checks.add((a["lessonMethod"], a["proof"], a["storyboard"]["camera"]))
        self.assertEqual(len(checks), 48)

    def test_all_film_ids_and_short_titles(self):
        for method in sp.read("methods.json"):
            for c in method["examples"]:
                code = c["id"]
                short = c["title"].rstrip("？?！!。")
                for key in (("专项" if code.isdigit() else "样片编号") + code, "《"+short+"》"):
                    with self.subTest(key=key):
                        r = route("--request", "我想做"+key+"这种风格")
                        self.assertEqual((r["mode"], r["reference"]["id"]), ("style", code))
                        r = route("--request", "我想做"+key+"这种风格，讲讲毕业旅行")
                        self.assertEqual((r["mode"], r["reference"]["id"]), ("original", code))
                        self.assertNotIn("question", r)

    def test_aliases_do_not_guess(self):
        idx = teaching.title_index([dict(title="何时？", id="a"), dict(title="何时！", id="b")])
        self.assertNotIn("何时", idx)
        self.assertEqual(route("--request","按《第五格》做新题")["reference"]["id"],"code-04")
        self.assertEqual(route("--request","用 code-04-a 做新题")["reference"]["id"],"code-04")
        self.assertEqual(route("--clip","code-04")["clip"],"code-04")
        self.assertEqual(route("--request","用 code-04 的画风")["reference"]["id"],"code-04-d")
        with self.assertRaises(ValueError):
            route("--topic","不要用《杯把去了哪里》这种风格")

    def test_subject_takes_precedence_over_a_prop(self):
        for subject,mid in [("学生想知道血液循环的方向","bio-08"),("讲讲波提切利的春","art-04"),
                            ("萤火虫为什么会发光","bio-02"),("根尖吸水的微观动画","bio-09"),
                            ("解释教室里突然出现的摩尔纹","code-05"),("足球角球的跑位","sport-02"),
                            ("如何练习英语里委婉的接话","en-03")]:
            q=subject+"，推荐一种风格"
            a=route("--topic",q)["suggestions"][0]
            self.assertEqual(a["method"],mid,subject)
            b=route("--request","就用 "+mid,"--topic",subject)
            self.assertEqual(a["proof"],b["proof"])
            self.assertNotIn("question",a)
            self.assertFalse(a["sample"])

    def test_subskills_supply_the_right_tools(self):
        tools=sp.read("tools.json")
        with zipfile.ZipFile(ROOT/"assets/specialists.zip") as z:
            paths=set(z.namelist())
            for m in sp.read("methods.json"):
                home=sp.read("specialists.json")["specialists"][m["route"]]["skill"]+"/"
                guide=z.read(home+"references/original.md").decode()
                self.assertIn(teaching.STYLE_CRAFT[m["id"]]["verify"],guide)
                for f in tools[m["id"]]:
                    self.assertIn(home+f,paths)
                    self.assertIn(f,guide)
        with tempfile.TemporaryDirectory() as tmp, patch.dict("os.environ",LESSON_HOME=tmp):
            out=io.StringIO()
            with contextlib.redirect_stdout(out):
                sp.route(["--request","我想用风格手册第16号，讲开区间"])
            chosen=json.loads(out.getvalue())
            for f in [chosen["craftGuide"],*chosen["resources"]]:
                self.assertTrue(Path(f).is_file() and Path(f).is_relative_to(Path(tmp).resolve()))
            self.assertNotIn("referenceMedia",chosen)

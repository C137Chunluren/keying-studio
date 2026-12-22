"""Small, offline regression suite. Run from the repository with Python 3.10+."""
import hashlib
import json
from pathlib import Path
import sys
import unittest
import zipfile

SKILL = Path(__file__).resolve().parents[1] / "multisubject-lesson-video"
sys.dont_write_bytecode = True
sys.path.insert(0, str(SKILL / "scripts"))
import specialists
import teaching


class TeachingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.methods = specialists.read("methods.json")
        cls.routes = specialists.read("routes.json")
        html = (SKILL / "assets/课影工坊.html").read_text(encoding="utf-8")
        cls.gallery = json.loads(html.split('id="store">', 1)[1].split("</script>", 1)[0])

    def test_catalog(self):
        self.assertEqual(self.gallery["styles"], self.methods)
        clips = self.gallery["clips"]
        ids = [c["id"] for c in clips]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertCountEqual(ids, self.gallery["order"])
        self.assertCountEqual(ids, [k for row in self.gallery["programme"] for k in row["members"]])
        for c in clips:
            for key in ("id", "title"):
                with self.subTest(clip=c[key]):
                    _, method, found = specialists.choose(c[key], rows=self.routes, methods=self.methods)
                    self.assertEqual((method["id"], found["id"]), (c["sid"], c["id"]))

    def test_english_lessons(self):
        cues = specialists.read("soundbook.json")["films"]
        for c in self.gallery["clips"]:
            if c["subject"] != "英语":
                continue
            with self.subTest(clip=c["id"]):
                self.assertTrue(0 < c["pauseAt"] < c["dur"])
                self.assertTrue(c["answer"])
                if not c["voiced"]:
                    self.assertEqual(cues[c["id"]]["variant"], c["variant"])
        for key in ("en-01", "en-02", "en-03", "en-04", "en-05"):
            for case in "ABC":
                row, style, sample = specialists.choose(key, case, self.routes, self.methods)
                self.assertIn(style["id"], row["methods"])
                self.assertEqual(sample["variant"], case)

    def test_recommendations(self):
        cases = {
            "大学英语纸飞机比赛": "en-01-b",
            "过去完成时 had left": "en-02",
            "沿河走再过桥 along 和 across": "en-02-b",
            "英语 I’m good 是拒绝吗": "en-03",
            "Would you mind 怎么回答": "en-03-b",
            "强调句型与萤火虫": "en-04",
            "英语条件句 as long as": "en-04-c",
            "发卷和交卷 hand out 与 hand in": "en-05",
            "短语动词 run out of": "en-05-c",
            "广度优先搜索": "code-04-c",
        }
        for topic, expected in cases.items():
            with self.subTest(topic=topic):
                method = teaching.recommend(self.methods, topic)[0]
                self.assertEqual(teaching.brief(method, topic)["clip"], expected)

    def test_adapted_questions(self):
        for topic, term in [("雅可比行列式为什么取绝对值", "面积"), ("贝叶斯定理", "蓝球"), ("傅里叶级数", "方波")]:
            method = teaching.recommend(self.methods, topic)[0]
            answer = teaching.brief(method, topic)
            self.assertIn(term, answer["question"])
            self.assertFalse(answer["sample"])

    def test_specialists(self):
        package = SKILL / "assets/specialists.zip"
        manifest = specialists.read("specialists.json")
        self.assertEqual(hashlib.sha256(package.read_bytes()).hexdigest(), manifest["sha256"])
        with zipfile.ZipFile(package) as z:
            for group, spec in manifest["specialists"].items():
                prefix = spec["skill"] + "/"
                self.assertEqual(sum(1 for p in z.namelist() if p.startswith(prefix) and not p.endswith("/")), spec["files"], group)
                for row in self.methods:
                    if row["route"] == group and row["id"].startswith("en-"):
                        self.assertIn(prefix + row["guideSection"], z.namelist())
                        script = row["engineScript"]
                        script = script if "/" in script else "scripts/" + script
                        self.assertTrue(prefix + script in z.namelist(), script)


if __name__ == "__main__":
    unittest.main()

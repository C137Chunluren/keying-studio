"""Small, offline regression suite. Run from the repository with Python 3.10+."""
import base64
from contextlib import redirect_stdout
import io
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

    def route(self, *args):
        stream = io.StringIO()
        with redirect_stdout(stream):
            self.assertEqual(specialists.route([*args, "--describe"]), 0)
        return json.loads(stream.getvalue())

    def test_original_lesson_all_methods(self):
        topic = "从本课材料里的反例找出直觉出错的那一步"
        for row in self.methods:
            with self.subTest(method=row["id"]):
                result = self.route("--style", row["id"], "--topic", topic)
                self.assertEqual((result["mode"],result["method"],result["topic"]),
                                 ("original",row["id"],topic))
                self.assertTrue(Path(result["guideForMethod"]).is_file())
                self.assertTrue(result["lessonMethod"] and result["proof"])
                self.assertTrue({"clip","title","example","examples","ideas","variables","question"}.isdisjoint(result))
                for case in row["examples"]:
                    self.assertNotIn(case["prompt"], str(result))
                    self.assertNotIn(case["question"], str(result))

    def test_style_without_inheriting_a_plot(self):
        for key, topic, avoid in [
            ("en-02", "跑团要用英语确认走散后在哪里会合", ("码头", "渡轮", "行李箱")),
            ("en-03", "排练时怎样礼貌打断别人，先征得发言机会？", ("奶油", "甜品店", "店员")),
            ("math-08", "球与一个平面相交，截面如何改变？", ("螺线", "红点", "振幅")),
        ]:
            with self.subTest(key=key):
                name = specialists.choose(key)[-1]["title"]
                ref = self.route("--clip", name)
                self.assertEqual(ref["title"], name)
                style = self.route("--style", key)
                self.assertEqual(style["mode"], "style")
                new = self.route("--clip", name, "--topic", topic, "--voice")
                self.assertEqual(new["reference"]["id"], key)
                self.assertEqual(new["topic"], topic)
                self.assertIn("voice", new)
                for word in avoid:
                    self.assertNotIn(word, str(new))
                    self.assertNotIn(word, str(style))

    def test_teacher_requests(self):
        for text, expected in [
            ("我喜欢《多出来的奶油》的画风，学生不太会表达不同意见，怎么演？", "en-03"),
            ("用《行李箱先度假了》的方式教英语口语，练习请人指路。", "en-02"),
            ("借《螺线的三张影子》的画风讲两条异面直线", "math-08"),
            ("我班学生总把侧面看和俯视看到的图弄混，你觉得怎么讲更直观？", "math-08"),
            ("学生只会说 yes，想练英语口语中委婉接话，推荐一种动画风格", "en-03"),
            ("用立体英语短剧在博物馆问路和指路", "en-02"),
        ]:
            with self.subTest(topic=text):
                result = self.route("--topic", text)["suggestions"][0]
                self.assertEqual((result["method"], result["topic"]), (expected, text))
                self.assertFalse(result["sample"])
                self.assertNotIn("pick", result)

    def test_variant_is_reference_only_with_new_topic(self):
        self.assertEqual(self.route("--style","en-03","--case","B")["clip"], "en-03-b")
        new = self.route("--style","en-03","--case","B","--topic","在宿舍协商值日")
        self.assertEqual(new["reference"]["id"],"en-03-b")
        self.assertNotIn("Would you mind", str(new))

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
            "大学英语听力 I’m good": "en-03",
            "英语绘画寓言": "en-06",
            "The Third Cage": "en-06",
            "英语课里的油画剪纸寓言": "en-06",
            "广度优先搜索": "code-04-c",
        }
        for topic, expected in cases.items():
            with self.subTest(topic=topic):
                method = teaching.recommend(self.methods, topic)[0]
                self.assertEqual(teaching.brief(method, topic)["clip"], expected)

    def test_painted_fable_cover(self):
        # Only the approved title art may ship. A player screenshot once shared the staging filename.
        clip = next(c for c in self.gallery["clips"] if c["id"] == "en-06")
        mime, payload = clip["poster"].split(",", 1)
        self.assertEqual(mime, "data:image/jpeg;base64")
        self.assertEqual(hashlib.sha256(base64.b64decode(payload, validate=True)).hexdigest(),
                         "3053ee9f9447e7df95793263bac60b1ef5d2fa480b427cf5c21cbac9b1c2b1f9")

    def test_painted_fable(self):
        for name in ("en-06", "英语绘画寓言", "《第三只笼子》", "The Third Cage", "english-painted-fable"):
            group, method, sample = specialists.choose(name, rows=self.routes, methods=self.methods)
            self.assertEqual((group["id"], method["id"], sample["id"]), ("06", "en-06", "en-06"))
        self.assertEqual(specialists.choose("06", rows=self.routes, methods=self.methods)[2]["title"], "搭把手？")
        with self.assertRaises(ValueError):
            specialists.choose("en-06", "B", self.routes, self.methods)
        fresh = teaching.brief(method, "英语绘画寓言，害怕被遗忘")
        self.assertIn("钟表匠", fresh["question"])
        self.assertFalse(fresh["sample"])
        with zipfile.ZipFile(SKILL / "assets/specialists.zip") as archive:
            base = group["slug"] + "/fable/"
            plan = json.loads(archive.read(base + "assets/cage.json"))
            for p in ["SKILL.md", "scripts/blocking.py", "scripts/fable.py", "references/tools.md"]:
                self.assertIn(base + p, archive.namelist())
        clip = next(c for c in self.gallery["clips"] if c["id"] == "en-06")
        self.assertTrue(clip["voiced"])
        self.assertFalse(clip["excerpt"])
        self.assertEqual((clip["dur"], clip["fps"]), (plan["duration"], plan["fps"]))
        self.assertEqual(clip["cues"], [[q["start"], q["end"], q["en"]+"\n"+q["zh"]] for q in plan["cues"]])
        self.assertTrue(any(a <= clip["pauseAt"] < b and "I made the third" in t for a, b, t in clip["cues"]))
        self.assertNotIn("掌声", clip["ask"])
        self.assertIn("掌声", clip["answer"])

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

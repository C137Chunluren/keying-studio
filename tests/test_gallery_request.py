"""Offline gallery selections, follow-up topics and reference assets."""
from contextlib import redirect_stdout
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1] / "multisubject-lesson-video"
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "scripts"))
import specialists
import teaching


def route(*args):
    stream = io.StringIO()
    with redirect_stdout(stream):
        specialists.route(args)
    return json.loads(stream.getvalue())


class GalleryRequestTests(unittest.TestCase):
    def test_catalog(self):
        methods = specialists.read("methods.json")
        rows = specialists.read("routes.json")
        for row in methods:
            for sample in row["examples"]:
                for token in ("《"+sample["title"]+"》", sample["id"], sample["id"].upper().replace("-","")):
                    for extra in ("", "，做个三只蝴蝶的故事"):
                        with self.subTest(key=token, topic=extra):
                            prefix = "专项" if token.isdigit() else ""
                            key, only = teaching.resolve_request(methods, "我想做"+prefix+token+"这种风格"+extra)
                            self.assertEqual(only, not extra)
                            _, method, clip = specialists.choose(key, rows=rows, methods=methods)
                            self.assertEqual((method["id"],clip["id"]), (row["id"],sample["id"]))

    def test_style_is_not_a_topic(self):
        for key in ("我想做《多出来的奶油》这种风格", "我想要”多出来的奶油“风格的动画", "我选ＥＮ０３", "en-03，十秒，无声"):
            item = route("--request",key)
            self.assertEqual((item["reference"]["id"],item["mode"]), ("en-03","style"))
            self.assertEqual(item["request"], key)
            self.assertNotIn("topic", item)
            self.assertNotIn("referenceMedia", item)
        short = route("--request","专项03")
        self.assertEqual((short["reference"]["id"],short["method"]),("03","math-07"))
        self.assertEqual(route("--request","00")["selected"],"00")

    def test_number_systems(self):
        for line in ("想用 37 号", "我想做第37个", "风格手册 37 号，《多出来的奶油》这种画风"):
            choice=route("--request",line)
            self.assertEqual((choice["reference"]["id"],choice["mode"]), ("en-03","style"))
        self.assertIn("referenceWarning",route("--request","手册第15项"))
        self.assertEqual(route("--request","风格手册第03号")["reference"]["id"],"math-08")
        self.assertEqual(route("--request","手册第17项")["reference"]["id"],"code-04-d")
        same = route("--request","用03号风格讲落叶")
        self.assertEqual(same["mode"], "clarify")
        self.assertEqual({c["id"] for c in same["choices"]}, {"03","math-08"})
        self.assertEqual(same["request"], "用03号风格讲落叶")
        self.assertEqual(route("--type","03","--describe")["clip"], "03")
        for item in route("--list","--describe")["manual"]:
            selected = route("--request","手册第"+item["number"]+"项","--describe")
            self.assertEqual(selected["method"],item["method"])
            self.assertEqual(selected["mode"],"style")

    def test_continue_with_topic(self):
        topic = "边跑边讨论谁来接棒，两人英语对白，只做动画"
        item = route("--request","就用 EN03B","--topic",topic,"--describe")
        self.assertEqual(item["topic"],topic)
        self.assertEqual(item["reference"]["id"],"en-03-b")
        self.assertNotIn("question",item)
        self.assertNotIn("example",item)
        key = "用 EN-03-B 的画风拍一只找鞋的小猫"
        legacy = route("--topic",key,"--describe")["suggestions"]
        self.assertEqual(len(legacy),1)
        self.assertEqual(legacy[0]["topic"],key)
        self.assertEqual(legacy[0]["reference"]["id"],"en-03-b")

    def test_do_not_invent_a_reference(self):
        for request in ("用 EN-93 做一段英语动画", "做个 3D 动画", "讲第3章", "10秒", "不用 en-03", "我选 EN03，参考《行李箱先度假了》"):
            with self.subTest(request=request), self.assertRaises(ValueError):
                route("--request",request,"--describe")

    def test_teacher_package(self):
        with tempfile.TemporaryDirectory() as tmp, patch.dict("os.environ", LESSON_HOME=tmp):
            files = []
            for token in ("《多出来的奶油》","EN03","en-03-b"):
                raw = "用"+token+"的风格讲猫和雨伞"
                result = route("--request",raw)
                self.assertEqual((result["mode"],result["topic"]),("original",raw))
                source = Path(result["drawingSource"])
                self.assertTrue(source.is_file() and source.is_relative_to(Path(tmp).resolve()))
                ref = result["referenceMedia"]
                self.assertEqual(result["reference"]["id"],ref["id"])
                file = Path(ref["file"])
                self.assertTrue(file.is_relative_to(Path(tmp).resolve()))
                with file.open("rb") as f:
                    self.assertEqual(f.read(8)[4:],b"ftyp")
                files.append(file)
            self.assertEqual(files[0],files[1])
            self.assertNotEqual(files[1],files[2])


if __name__=="__main__":
    unittest.main()

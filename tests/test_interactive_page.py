"""Check the offline gallery copy and exported lesson configurations."""
import base64
import json
from pathlib import Path
import sys
import shutil
import subprocess
import tempfile
import unittest

SKILL = Path(__file__).resolve().parents[1] / "multisubject-lesson-video"
sys.path.insert(0, str(SKILL / "scripts"))
import interactive


class InteractivePageTests(unittest.TestCase):
    def test_gallery_embeds_fresh_experiment(self):
        gallery = (SKILL / "assets/课影工坊.html").read_bytes()
        standalone = (SKILL / "assets/理科互动.html").read_bytes()
        marker = b'id="ky-lab">'
        self.assertEqual(gallery.count(marker), 1)
        start = gallery.index(marker) + len(marker)
        embedded = base64.b64decode(gallery[start:gallery.index(b"</script>", start)], validate=True)
        self.assertTrue(embedded.replace(b"\r\n", b"\n") == standalone.replace(b"\r\n", b"\n"),
                        "请把独立理科互动页同步到样片馆的 ky-lab 区块。")

    def test_offline_lesson_keeps_model_and_start_conditions(self):
        with tempfile.TemporaryDirectory() as tmp:
            for name, value, params in (("section", 50, [4, 4, 4, 1, 1, 1]),
                                        ("cart", 25, [18, .12, 9.81]),
                                        ("slot", 30, [60, 1, 1]),
                                        ("slope", 0, [.6, .8]),
                                        ("wave", 180, [.5, 3])):
                with self.subTest(model=name):
                    target = Path(tmp) / (name + ".html")
                    data = dict(model=name, value=value, params=params, title="测试 <图> 与条件")
                    interactive.build(data, target)
                    html = target.read_text("utf8")
                    raw = html.split('<script id="config" type="application/json">', 1)[1].split("</script>", 1)[0]
                    self.assertNotIn("<", raw)
                    saved = json.loads(raw)
                    self.assertTrue(saved["detached"])
                    for key, expected in data.items():
                        self.assertEqual(saved[key], expected)

    def test_view_and_normal(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / '截面.html'
            for fields in (dict(model='section', params=[4, 4, 4, 0, 0, 0]),
                           dict(model='cart', view='invalid'),
                           dict(model='slope', view='flat')):
                with self.assertRaises(ValueError):
                    interactive.build(fields, dest)
            interactive.build(dict(model='section', view='flat'), dest)
            self.assertIn('"view": "flat"', dest.read_text('utf8'))

    def test_question_tools_and_standalone_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / 'focus.html'
            for config in (dict(model='lens', goal='area'),
                           dict(model='lens', goal='focus', tools=['split']),
                           dict(model='lens', goal='focus', tools=['rays', 'rays']),
                           dict(model='lens', goal='focus', tools=[]),
                           dict(model='lens', goal='focus', params=[0, 10, 45]),
                           dict(model='lens', tools=['target'])):
                with self.subTest(config=config), self.assertRaises(ValueError):
                    interactive.build(config, dest)
            interactive.build(dict(model='lens', goal='focus', tools=['rays', 'target']), dest)
            html = dest.read_text('utf8')
            self.assertNotIn('<nav class="tabs"', html)
            config = json.loads(html.split('id="config" type="application/json">')[1].split("</script>")[0])
            self.assertEqual(config['tools'], ['rays', 'target'])
            self.assertEqual(config['params'], [10, 23, 45])
            for goal, expected in [('length', 'flat'), ('area', 'graph'), ('shape', 'orbit')]:
                out = dest.with_name(goal + '.html')
                interactive.build(dict(model='section', goal=goal), out)
                lesson = out.read_text('utf8')
                self.assertIn('"view": "' + expected + '"', lesson)

    def test_workbench_is_independent(self):
        import workbench
        with tempfile.TemporaryDirectory() as tmp:
            src = SKILL / 'references/conical-pendulum.html'
            out = Path(tmp) / '圆锥摆.html'
            workbench.bundle(src, out)
            page = out.read_text('utf8')
            self.assertIn('class LabStudio', page)
            self.assertIn('id="three-mit"', page)
            self.assertNotIn('id="han"', page)
            self.assertNotIn(workbench.SLOT, page)
            self.assertNotIn(workbench.ROOM_SLOT, page)
            self.assertEqual(page.count('<img id="room" alt="" src="data:image/png;base64,'), 1)
            with self.assertRaises(FileExistsError):
                workbench.bundle(src, out)

    def test_lab_backdrop_is_optional(self):
        import workbench
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / 'source.html'
            out = Path(tmp) / 'lesson.html'
            src.write_text(workbench.SLOT + workbench.ROOM_SLOT * 2, encoding='utf8')
            with self.assertRaises(ValueError):
                workbench.bundle(src, out)
            src.write_text(workbench.SLOT, encoding='utf8')
            workbench.bundle(src, out)
            self.assertNotIn('id="room"', out.read_text('utf8'))

    @unittest.skipUnless(shutil.which("node"), 'optional Node.js model checks')
    def test_scene_equations_and_routing(self):
        # Run the actual offline page's pure functions without a browser or network.
        source = (SKILL / 'assets/理科互动.html').read_text('utf8')
        def between(start, end):
            i = source.index(start)
            return source[i:source.index(end, i)]
        js = '\n'.join([
            'const D=Math.PI/180,eq=(a,b)=>Math.abs(a-b)<1e-7,bound=(x,a,b)=>Math.min(b,Math.max(a,x));',
            between('const models={', 'let key,m,v'),
            between('const add3=', 'const defaults3='),
            between('const dec=', 'function computeSection'),
            between('function dynamics(', 'let motion;'),
            between('function chooseModel(', 'const names={cart:'),
            r"""
const assert=require('node:assert/strict');
for(const params of [[4,4,4,1,1,1],[4,5,6,0,0,1],[5,6,2,0,1,1],[3,4,8,.2,.3,3],[6,7,2,10,1,3]]){
 const S=makeSolid(params);
 for(let i=0;i<=180;i++){
  let f=i/180;
  assert(eq(sliceAt(S,f).area,S.area(f)));
  assert(eq(S.volume(f)+S.volume(1-f),S.V))
 }
}
const S=makeSolid([4,4,4,1,1,1]);
for(const [text,goal] of [['正方体的截面形状','shape'], ['正方体的截面各边长','length'],
 ['正方体的截面面积何时最大','area'],['正方体切片的体积随进度变化','volume'],
 ['小车在斜面上纯滚动','motion'],['斜面小车的受力分析','forces'],['斜面上的小车比较用时','race'],
 ['斜槽机构何时换向','turn'],['斜槽机构最大速度','speed'],['割线逼近切线','limit'],
 ['二次函数割线斜率','difference'],['两列波的叠加何时抵消','cancel'],['同频两列波最大合振幅','amplitude'],
 ['凸透镜移动光屏','focus'],['凸透镜成像规律','image']]){
 const rec=chooseModel(text);
 assert.equal(rec.cfg.goal,goal,text);assert(!rec.blocked);
 const tools=lessonGoals[rec.model][goal].tools;
 assert.equal(tools.length,new Set(tools).size)
}
const lens=chooseModel('凸透镜焦距为100mm，物距为20cm，光屏成像');
assert.equal(lens.cfg.value,20);assert.equal(lens.cfg.params[0],10);
assert(chooseModel('凸透镜焦距为50cm').blocked);
assert.equal(chooseModel('凹透镜和凸透镜组合').model,null);
for(const f of [5,10,15])for(const u of [4,f*.8,f,2*f,35]){
 const result=thinLens(u,f,2*f);
 if(u===f){assert(result.parallel&&!result.sharp);continue}
 assert(eq(1/u+1/result.image,1/f));assert.equal(result.real,u>f);
 assert.equal(result.sharp,u===2*f);assert.equal(result.scale>0,u<f)
}
assert.equal(sliceAt(S,.5).name,'正六边形');
assert(eq(sliceAt(S,.5).area,12*Math.sqrt(3)));
assert(eq(S.volume(.5),32));
for(const angle of [5,18,32])for(const k of [0,.12,.6])for(const t of [0,20,60,100]){
 const p=dynamics([angle,k,9.81],t);
 assert(eq(p.s,p.spin*p.R));
 assert(eq(p.speed**2*(1+k),2*9.81*Math.sin(angle*D)*p.s));
}
assert.equal(chooseModel('正方体棱长为6cm，用平面x+y+z=9截得什么截面').cfg.view,'orbit');
assert.equal(chooseModel('正方体的截面各边长是多少').cfg.view,'flat');
assert.equal(chooseModel('正方体截面面积随进度的变化').cfg.view,'graph');
assert.equal(chooseModel('小车在斜面上纯滚动').kind,'3D');
assert.equal(chooseModel('小车在斜面上怎么画受力图').kind,'2D');
assert.equal(chooseModel('带动摩擦的斜面小车').model,null);
assert.equal(chooseModel('求圆锥的截面').model,null);
assert.equal(chooseModel('抛物线上的割线与切线').model,'slope');
"""])
        result = subprocess.run(['node', '-'], input=js, text=True, encoding='utf8',
                                capture_output=True, timeout=25)
        self.assertEqual(result.returncode, 0, result.stderr)

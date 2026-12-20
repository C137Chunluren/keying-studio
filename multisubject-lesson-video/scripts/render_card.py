"""将受支持的教学任务卡变成本地短片。不会运行任务卡内的命令。"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
ASSETS = SCRIPTS.parent / "assets"
deps = Path.home() / ".cache/codex-runtimes/codex-primary-runtime/dependencies/node"
if (deps/"bin/node.exe").is_file():
    os.environ.setdefault("LESSON_NODE",str(deps/"bin/node.exe"))
    os.environ.setdefault("NODE_PATH",str(deps/"node_modules"))
from teacher_site import project
workspace=project()
for root in ([workspace.parent] if workspace else []):
    local = root / "scripts/lesson_media"
    if (local / "imageio_ffmpeg").is_dir():
        sys.path.append(str(local))
        break
from lesson_media import FF, check, dump, new_folder
from math_clip import build, validate
from classroom import make_page

KEYS = "opening look first second reveal frame ask answer question principle meaning".split()
IMAGE = ASSETS/"wave/JP2972.jpg"
LABELS = dict(zip(KEYS,["开场","看甲","浪尖","雪顶","揭晓","构图","找船","数船","远近","概念","解释"]))

def unique(pairs):
    d={}
    for k,v in pairs:
        if k in d:
            raise ValueError("重复字段 "+k)
        d[k]=v
    return d

def parse(s):
    if len(s)>8192:
        raise ValueError("任务卡过长，请只保留 JSON 对象。")
    s=s.lstrip("\ufeff").strip()
    s=re.sub(r"^" + chr(96)*3 + r"(?:json)?\s*|\s*" + chr(96)*3 + "$","",s,flags=re.I)
    try:
        return json.loads(s,object_pairs_hook=unique)
    except (json.JSONDecodeError,RecursionError):
        raise ValueError("请粘贴完整 JSON，使用英文双引号，不要附加说明。") from None

def review(q):
    if not isinstance(q,dict):
        raise ValueError("任务卡必须是 JSON 对象。")
    if q.get("template")=="staircase":
        return validate(q)
    if q.get("template")!="wave":
        raise ValueError("可直接渲染的模板只有 staircase 和 wave。其他主题请先设计分镜。")
    missing=set(KEYS)-set(q)
    extra=set(q)-set(KEYS)-{"template"}
    if missing or extra:
        raise ValueError("请核对名画任务字段。缺少 "+", ".join(sorted(missing))+"。多出 "+", ".join(sorted(extra)))
    for k in KEYS:
        row=q[k]
        if type(row) is not str or not 1<=len(row)<=22 or row.strip()!=row or not row.isprintable():
            raise ValueError(LABELS[k]+" 应为 1 至 22 字的单行文字，去掉首尾空白。")
    if not re.fullmatch(r"乙[，。！ ]?(?:才是|就是|是|为)?(?:远处的|画中的)?富士山[。！]?",q["reveal"]):
        raise ValueError("固定画面中甲是浪尖。揭晓句请写成“乙，才是富士山。”")
    if not re.match(r"^(?:一共|共有|有|共|画里有|画中有)?[三3]艘船(?:[，。！]|$)",q["answer"]):
        raise ValueError("本画的标记指向三艘船。回答请用“三艘船”开头。")
    if re.search(r"[三3]艘",q["ask"]) or re.search(r"乙[， ]?(?:才是|就是|是|为)富士山",q["opening"]):
        raise ValueError("提问提前给出了答案，请修改开场或找船问题。")
    if not IMAGE.is_file() or hashlib.sha256(IMAGE.read_bytes()).hexdigest()!="40450ca9e1ae0486ff3f0b10f5d9a63f69c8070d6549bece864b51c813347659":
        raise ValueError("馆藏图 JP2972 与取景坐标不匹配。请恢复原文件。")
    return {"source":"The Met JP2972","captions":len(KEYS),"review":"已检查图片、字段和指定句式。内容与读速需人工复核。"}

def render(q,out):
    audit=review(q)
    if q["template"]=="staircase":
        build(q,out)
        path=out/"两份楼梯的秘密.mp4"
        make_page(q,path)
        return path
    node=os.environ.get("LESSON_NODE") or shutil.which("node")
    if not node:
        raise ValueError("缺少 Node.js。")
    env={**os.environ,"FFMPEG_BINARY":FF}
    subprocess.run([node,"-e",'require("@napi-rs/canvas")'],cwd=SCRIPTS,env=env,check=True)
    out=new_folder(out)
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        folder=Path(tmp)
        card=folder/"card.json"
        dump(card,q)
        subprocess.run([sys.executable,"-X","utf8",SCRIPTS/"sea.py",folder],check=True,env=env)
        subprocess.run([node,SCRIPTS/"wave.cjs",folder,card,IMAGE],check=True,env=env)
        mp4=folder/"浪里有几座山.mp4"
        srt=mp4.with_suffix(".srt")
        qa=check(mp4,srt,True)
        if abs(qa["duration"]-32)>.065 or qa["subtitle"]["cues"]!=11:
            raise ValueError("时间轴检验未通过。")
        dump(out/"检查记录.json",dict(input=q,art=audit,media=qa))
        for f in [mp4,srt]:
            shutil.copyfile(f,out/f.name)
    make_page(q,out/mp4.name)
    return out/mp4.name

if __name__=="__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("card",type=Path)
    ap.add_argument("output",type=Path,nargs="?")
    ap.add_argument("--check-only",action="store_true")
    args=ap.parse_args()
    try:
        if args.card.stat().st_size>32768:
            raise ValueError("请选择小型 JSON 任务卡。")
        data=parse(args.card.read_text(encoding="utf-8-sig"))
        print(json.dumps(review(data),ensure_ascii=False))
        if not args.check_only:
            if not args.output:
                ap.error("请指定新的输出目录")
            print("完成  "+str(render(data,args.output.resolve())))
    except (ValueError,OSError,subprocess.CalledProcessError) as exc:
        print("未完成  "+str(exc),file=sys.stderr)
        sys.exit(2)

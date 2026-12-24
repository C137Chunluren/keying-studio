"""Build a native editable teaching deck using an actual specialist MP4. No re-rendering."""
from pathlib import Path
import argparse, json, os, shutil, subprocess, sys
from teacher_site import deploy

def companion(argv):
    ap=argparse.ArgumentParser(description='从专项成片和分镜创建可编辑课件，输出到新目录')
    for k in ['lesson','movie','out']:ap.add_argument('--'+k,type=Path,required=True)
    for k in ['timeline','srt']:ap.add_argument('--'+k,type=Path)
    a=ap.parse_args(argv)
    out=a.out.resolve()
    lesson=json.loads(a.lesson.read_text(encoding='utf-8-sig'))
    if isinstance(lesson,dict):lesson=lesson.get('lesson',lesson)
    if not isinstance(lesson,dict) or any(not lesson.get(k) for k in ('title','scenes','question','answer')):
        raise ValueError('课件需要课名、讲解镜头、问题和答案。')
    if not a.movie.is_file() or a.movie.suffix.lower()!='.mp4':raise ValueError('请使用已检查的专项 MP4。')
    for file in (a.timeline,a.srt):
        if file and not file.is_file():raise FileNotFoundError(file)
    if a.timeline:
        axis=json.loads(a.timeline.read_text(encoding='utf-8-sig'))
        if isinstance(axis,dict):axis=axis.get('scenes')
        if not isinstance(axis,list):raise ValueError('时间轴应提供镜头列表。')
        spans=[t for t in axis if isinstance(t,dict) and t.get('kind','scene')=='scene' and {'start','end'}<=t.keys()]
        if len(spans)!=len(lesson['scenes']):raise ValueError('时间轴的讲解镜头数和分镜不一致。')
    if out.exists():raise FileExistsError('请用尚未创建的新目录，保留已修改过的课件。')
    # Use the packaged engine even when another studio is registered locally.
    wk=deploy().parent
    # A named specialist must never inherit the generic editor's fixed cover crop.
    lesson['style']='specialist'
    out.mkdir(parents=True,exist_ok=False)
    plan=out/'lesson.json'
    plan.write_text(json.dumps(lesson,ensure_ascii=False,indent=2),encoding='utf8')
    for file,name in ((a.movie,'lesson.mp4'),(a.timeline,'timeline.json'),(a.srt,'lesson.srt')):
        if file:shutil.copyfile(file,out/name)
    return subprocess.call([sys.executable,'-X','utf8',str(wk/'slides/engine.py'),str(plan),str(out)],
                           env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})

"""Read one local, strictly validated lesson request. No shell commands from input."""
import argparse, json, os, shutil, subprocess, sys, tempfile
from pathlib import Path
from lesson_media import FF,check,dump,new_folder
base=Path(__file__).resolve().parent

def validate(q):
    if not isinstance(q,dict) or set(q)!={'template','layers'} or q['template']!='staircase':
        raise ValueError('请按格式输入两个字段 {"template":"staircase","layers":10}')
    n=q['layers']
    if type(n) is not int or not 6<=n<=15:
        raise ValueError('练习层数应为 6 到 15 之间的整数')
    cells={(row,column) for row in range(1,n+1) for column in range(1,row+1)}
    twin={(n+1-row,n+2-column) for row,column in cells}
    count=len(cells)
    if cells & twin or len(cells|twin)!=n*(n+1) or 2*count!=n*(n+1):
        raise ValueError('几何复算未通过')
    return {'layers':n,'columns':n+1,'tiles':count,'total':len(cells|twin),'overlap':len(cells & twin)}

def build(q,out):
    audit=validate(q)
    n=audit['layers']
    node=os.environ.get('LESSON_NODE') or shutil.which('node')
    if not node:raise ValueError('Node.js required')
    env={**os.environ,'FFMPEG_BINARY':FF,'LESSON_LAYERS':str(n)}
    subprocess.run([node,'-e','require("@napi-rs/canvas")'],cwd=base,check=True,env=env)
    out=new_folder(out)
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        folder=Path(tmp)
        subprocess.run([sys.executable,'-X','utf8',base/'music.py',folder],check=True,env=env)
        subprocess.run([node,base/'stairs.cjs',folder],check=True,env=env)
        mp4=folder/'两份楼梯的秘密.mp4'
        srt=mp4.with_suffix('.srt')
        qa=check(mp4,srt,True)
        if abs(qa['duration']-32)>.065 or qa['subtitle']['cues']!=10:
            raise ValueError('时间轴检验未通过')
        dump(out/'检查记录.json',dict(input=q,geometry=audit,media=qa))
        for f in [mp4,srt]:shutil.copyfile(f,out/f.name)
    return audit

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('request',type=Path)
    ap.add_argument('out',type=Path,nargs='?')
    ap.add_argument('--check-only',action='store_true')
    a=ap.parse_args()
    try:
        q=json.loads(a.request.read_text(encoding='utf-8-sig'))
        if not a.out and not a.check_only:ap.error("请提供空输出目录")
        print(json.dumps(validate(q) if a.check_only else build(q,a.out.resolve()),ensure_ascii=False))
    except (OSError,ValueError,subprocess.CalledProcessError) as exc:
        print(str(exc),file=sys.stderr);sys.exit(2)

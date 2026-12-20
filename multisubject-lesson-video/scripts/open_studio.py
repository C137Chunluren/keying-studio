"""Open the offline gallery, or route an explicit editing job to the local studio."""
from pathlib import Path
import os,sys,subprocess
sys.dont_write_bytecode=True
from teacher_site import gallery,install,project,deploy
def main(argv):
    command=argv[0] if argv and not argv[0].startswith('-') else 'open'
    if command in ('doctor','support','shoot','slides','inspect','render','studio'):
        from local_tools import setup,support
        setup()
        if command=='support':return support(argv[1:])
    if command=='welcome':
        from welcome import main as welcome
        return welcome(argv[1:])
    if command=='doctor':
        from doctor import main as doctor
        doctor(argv[1:])
        return 0
    if command in ('interactive','lab'):
        if len(argv)==1 or argv[1]=='--no-browser':
            return gallery(['open','--portable','--panel','lab',*argv[1:]]) or 0
        from interactive import main as interactive
        interactive(argv[1:])
        return 0
    if command=='route' and any(t in ('理科互动','interaction','interactive','lab') for t in argv[1:4]) and ('--type' in argv or '--style' in argv):
        import json
        root=Path(__file__).resolve().parents[1]
        print(json.dumps({'name':'理科互动','guide':str(root/'references/interactive.md'),'preview':(root/'assets/理科互动.html').as_uri(),'prompt':'上传题图或描述想让学生拖动的量，我来设计实验。'},ensure_ascii=False))
        return 0
    if command=='route':
        from specialists import route
        return route(argv[1:])
    if command in ('shoot','cues'):
        from make_lesson import render,cues
        return (render if command=='shoot' else cues)(argv[1:])
    if command=='slides' and '--lite' in argv:
        from lite_slides import main as lite
        lite([k for k in argv[1:] if k!='--lite'])
        return 0
    if command=='slides':
        from slides_for_film import companion
        return companion(argv[1:])
    edit={'--lesson','--image','--image-id','--material','--material-id','--scope','--engine','--notes'}
    if command in ('gallery','local','install') or (command=='open' and not any(arg.split('=')[0] in edit for arg in argv)):
        gallery(argv)
        return 0
    if command=='studio':argv=['open',*argv[1:]]
    if command not in ('status','stop'):install()
    home=project()
    driver=home/'工作台/driver.py' if home else deploy()
    runtime=Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
    args=[str(runtime) if runtime.exists() else sys.executable,'-X','utf8',str(driver),*argv]
    return subprocess.call(args,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
if __name__=='__main__':
    try:raise SystemExit(main(sys.argv[1:]))
    except (OSError,ValueError) as exc:raise SystemExit(str(exc))

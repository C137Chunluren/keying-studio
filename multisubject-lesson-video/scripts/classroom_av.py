"""Locate both specialist packs and a local media runtime for a complete class."""
import json, os, shutil, sys
from pathlib import Path
from specialists import read, materialize, select
def tools():
    from local_tools import setup
    env=setup()
    if not env.get('ffmpeg') and os.environ.get('FFMPEG'):env['ffmpeg']=os.environ['FFMPEG']
    for k in ("python","node","node_path","ffmpeg","ffprobe","model"):
        env[k]=os.getenv("KY_"+k.upper()) or env.get(k) or (sys.executable if k=="python" else os.getenv("NODE_PATH") if k=="node_path" else shutil.which(k) if k!="model" else os.getenv("QWEN_TTS_MODEL"))
    if os.name=="nt":os.environ.setdefault("LESSON_HOME",str(Path.home()/"课影工坊"/"制作资源"))
    rows=read("routes.json")
    for k,i in [("math","04"),("voice","00")]:
        env[k]=str(Path(materialize(select(rows,i),read("specialists.json"))["guide"]).parent)
    return env

import argparse, subprocess, time, hashlib
def run(cmd, **kw):
    print(' · ',Path(cmd[0]).name, flush=True)
    return subprocess.run([str(x) for x in cmd],check=True,**kw)
def value(p):
    return json.loads(p.read_text('utf-8-sig'))
def dump(p,v):
    p.write_text(json.dumps(v,ensure_ascii=False,indent=2),'utf-8')
def make(env, scene, name, reuse=None, with_deck=True):
    here=Path.cwd().resolve()
    src=Path(scene).resolve(strict=True)
    out=Path(name).resolve()
    if src.suffix!='.cjs' or not src.is_relative_to(here) or src.stat().st_size>400000 or not src.is_file():raise ValueError('Provide one authored project .cjs scene')
    if out==here or not out.is_relative_to(here) or not out.parent.exists():raise ValueError('Use a new output folder inside this project')
    for key in ('node','python','ffmpeg','ffprobe'):
        if not env.get(key) or not Path(env[key]).is_file():raise ValueError('Missing '+key+'; configure KY_'+key.upper())
    if not reuse and (not env.get("model") or not Path(env["model"],"config.json").exists()):raise ValueError("Configure KY_MODEL with a local Qwen3-TTS CustomVoice model")
    out.mkdir()
    start=time.time()
    def mark(phase,**extra):
        dump(out/'status.json',dict(phase=phase,pid=os.getpid(),seconds_elapsed=round(time.time()-start,1),**extra))
        print(phase,flush=True)
    try:
        script=Path(__file__).with_name('sync_scene.cjs')
        voice=Path(env['voice'])/'scripts'/'voice.py'
        ff=env['ffmpeg']
        child={**os.environ,'PYTHONUTF8':'1','FFMPEG_BINARY':ff,'HF_HUB_OFFLINE':'1','TRANSFORMERS_OFFLINE':'1'}
        if env.get("node_path"):child["NODE_PATH"]=os.pathsep.join(dict.fromkeys([env["node_path"],*child.get("NODE_PATH","").split(os.pathsep)])).rstrip(os.pathsep)
        def js(action):
            run([env['node'],script,src,env['math'],out,action],env=child)
        def dub(action,folder,*opts):
            run([env['python'],'-I','-B','-u','-X','utf8',voice,action,out/'narration.json','--out',out/folder,*opts],env=child)
        mark('Reading original scene')
        js('prepare')
        previous=''
        if reuse:
            old=Path(reuse).resolve(strict=True)
            if not old.is_relative_to(here) or old==here or value(old/'narration.json')!=value(out/'narration.json'):raise ValueError('Reuse only an identical narration in this project')
            previous=str(old/'takes')
        music=Path(__file__).with_name('lesson_score.py')
        mark('Rendering narration for this lesson',progress='takes/partial.json')
        run([env['python'],'-I','-B','-u','-X','utf8',music,'record',out,voice,env['model'] or '',previous],env=child)
        takes=out/'takes'
        mark('Aligning voice and motion')
        settings=value(out/'intent.json')
        run([env['python'],'-I','-B',music,out,takes,ff],env=child)
        dub('mix','sound','--takes',out/'phrases')
        cues=value(out/'sound/cues.json')
        if cues['duration']>119.84:raise ValueError('Longer than two minutes. Shorten the narration or split by topic.')
        master=out/'sound/mix.wav'
        if settings['score']:
            run([env['python'],'-I','-B',music,out],env=child)
            master=out/'master.wav'
        js('film')
        mark('Encoding the complete film')
        movie=out/'lesson.mp4'
        run([ff,'-hide_banner','-v','error','-nostdin','-n','-i',out/'motion/lesson.mp4','-i',master,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-af','apad','-shortest','-movflags','+faststart',movie])
        meta=json.loads(run([env['ffprobe'],'-v','error','-show_entries','stream=codec_type,codec_name,duration,width,height,nb_frames','-of','json',movie],capture_output=True).stdout)
        streams={s['codec_type']:s for s in meta['streams']}
        dur=float(streams['video']['duration'])
        if abs(dur-float(streams['audio']['duration']))>.12 or dur<cues['duration']-.01:raise ValueError('Check the end of the narration against video timing')
        run([ff,'-v','error','-xerror','-i',movie,'-map','0:v:0','-map','0:a:0','-f','null','-'])
        audit=value(out/'motion/audit.json')
        flags={'layout':audit['layoutWarnings'],'still':audit['nearStillSeconds'],'numbers':audit['maxCheckErrors'],'long_audio':[r['id'] for r in value(takes/'takes.json') if r['near_limit']]}
        flags['target_seconds']=settings['seconds']
        flags['review_duration']=bool(settings['seconds'] and abs(dur-float(settings['seconds']))>max(2,.12*float(settings['seconds'])))
        report={'file':str(movie),'streams':streams,'cue_end':cues['events'][-1]['end'],'seconds':dur,'review':flags,'sha256':hashlib.sha256(movie.read_bytes()).hexdigest()}
        dump(out/'review.json',report)
        if with_deck:
            mark('Making editable slides from the final film')
            from companion_math import main as companion
            report['slides']=companion(out,ff)
            dump(out/'review.json',report)
        mark('Complete',file=str(movie))
        print(json.dumps(report,ensure_ascii=False))
    except Exception as exc:
        mark('Incomplete',error=str(exc)[:2600])
        raise
if __name__=='__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    ap=argparse.ArgumentParser(description='Produce one voiced classroom MP4 from a trusted, original math animation in the current project')
    ap.add_argument('scene',nargs='?')
    ap.add_argument('output',nargs='?')
    ap.add_argument('--reuse',help='reuse matching narration from a previous output in this project')
    ap.add_argument('--video-only',action='store_true',help='Only when the teacher explicitly requests no slides')
    args=ap.parse_args()
    env=tools()
    if args.scene and args.output:make(env,args.scene,args.output,args.reuse,not args.video_only)
    elif not args.scene and not args.output:print(json.dumps(env,ensure_ascii=False,indent=2))
    else:ap.error('scene.cjs and a new output directory are both required')

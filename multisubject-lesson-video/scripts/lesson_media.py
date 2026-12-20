"""Study a reference or assemble/verify a classroom video. Python 3.10+, FFmpeg."""
from __future__ import annotations

import argparse
import html
import json
import math
import os
from pathlib import Path
import re
import shutil
import statistics
import subprocess
import sys
import tempfile

def get_ffmpeg():
    for value in (os.environ.get("FFMPEG_BINARY"),shutil.which("ffmpeg")):
        if value and Path(value).is_file():
            return str(Path(value).resolve())
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        raise SystemExit("Set FFMPEG_BINARY to a local ffmpeg executable, or install imageio-ffmpeg.")

FF=get_ffmpeg()

def run(args,*,cwd=None,probe=False,level="error"):
    cmd=[FF,"-nostdin","-hide_banner","-loglevel",level,*map(str,args)]
    result=subprocess.run(cmd,capture_output=True,cwd=cwd)
    log=result.stderr.decode("utf8","replace")
    if result.returncode and not probe:
        raise ValueError("FFmpeg failed\n"+log[-1000:])
    return log

def dump(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

def stamp(s,sep="."):
    ms=round(s*1000)
    sec,ms=divmod(ms,1000)
    minute,sec=divmod(sec,60)
    h,minute=divmod(minute,60)
    return f"{h:02}:{minute:02}:{sec:02}{sep}{ms:03}"

def sec(ts):
    a,b,c=ts.replace(",",".").split(":")
    return 3600*int(a)+60*int(b)+float(c)

def probe_file(path,video=True):
    if not path.is_file():
        raise ValueError("Missing input "+str(path))
    log=run(["-i",path],probe=True,level="info")
    t=re.search(r"Duration:\s+(\d+:\d+:\d+\.\d+)",log)
    vid=next((x for x in log.splitlines() if " Video: " in x and "attached pic" not in x),None)
    snd=next((x for x in log.splitlines() if " Audio: " in x),None)
    if not t or (video and not vid) or (not video and not snd):
        raise ValueError(f"Readable {'video' if video else 'audio'} and duration required: {path.name}")
    info=dict(duration=sec(t[1]),audio=bool(snd))
    if info["duration"]<=0:
        raise ValueError("Non-positive duration")
    if video:
        shape=re.search(r"\b(\d{2,6})x(\d{2,6})\b",vid)
        rotation=re.search(r"rotation of ([-.0-9]+) degrees",log)
        fps=re.search(r"(\d+(?:\.\d+)?) fps",vid)
        if not shape:
            raise ValueError("Unrecognized frame size")
        w,h=map(int,shape.groups())
        if rotation and abs(round(float(rotation[1])))%180==90:
            w,h=h,w
        info.update(width=w,height=h,fps=float(fps[1]) if fps else None,video_codec=vid.split("Video: ")[1].split()[0])
    return info

def new_folder(path):
    if path.exists() and (not path.is_dir() or any(path.iterdir())):
        raise ValueError("Choose an empty output directory to preserve earlier versions: "+str(path))
    path.mkdir(exist_ok=True,parents=True)
    return path

def capture(src,dst,t):
    run(["-ss",f"{t:.5f}","-i",src,"-map","0:V:0","-frames:v",1,"-vf",
         "scale=w='min(960,iw)':h='min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2","-q:v",2,dst])
    if not dst.is_file():
        raise ValueError(f"No frame at {t}s. Check stream start and duration.")

def study(src,out,threshold=.24,listen=False):
    meta=probe_file(src)
    length=meta["duration"]
    out=new_folder(out.resolve())
    filters=["-i",src,"-map","0:V:0","-vf",f"scale=320:-2,select='gt(scene,{threshold})',showinfo","-an","-f","null","-"]
    log=run(filters,level="info")
    candidates=[float(v) for v in re.findall(r"pts_time:\s*([0-9.eE+-]+)",log)]
    cuts=[]
    for t in candidates:
        if .18<t<length-.18 and (not cuts or t-cuts[-1]>.35):
            cuts.append(t)
    edges=[0,*cuts,length]
    med=statistics.median(b-a for a,b in zip(edges,edges[1:]))
    # Always keep a time-distributed overview, including low-cut clips.
    times=[length*(k+.5)/min(10,max(1,math.ceil(length*2))) for k in range(min(10,max(1,math.ceil(length*2))))]
    step=max(1,math.ceil(len(cuts)/14))
    times+= [t+.12 for t in cuts[::step]]
    frames=[]
    for t in sorted(times):
        t=max(0,min(t,length-max(.1,1.5/(meta["fps"] or 25))))
        if frames and t-frames[-1]['at']<min(.30,length/22):
            continue
        name=f"f{len(frames)+1:02}.jpg"
        capture(src,out/name,t)
        frames.append(dict(at=round(t,3),image=name))
    audio=''
    if listen and meta["audio"]:
        run(["-i",src,"-vn","-map","0:a:0","-ar",24000,"-ac",1,"-c:a","libmp3lame","-b:a","64k",out/"listen.mp3"])
        audio='<audio controls preload="metadata" src="listen.mp3"></audio>'
    info=dict(media=meta,threshold=threshold,candidate_cuts=cuts,median_interval=round(med,2),samples=frames)
    dump(out/"study.json",info)
    data=f'{meta["width"]}×{meta["height"]}　{stamp(length)}　{meta["fps"] or "未知"} fps　'+('有音轨' if meta['audio'] else '无音轨')
    jumps='、'.join(stamp(k) for k in cuts) or '未找到明显画面切换'
    summary=f"素材规格　{data}\n候选画面切换点　{jumps}\n"
    if cuts:
        summary+=f"候选片段时长中位数　{med:.2f} 秒\n"
    summary+='上述为机器抽样，快速动作、闪光和切镜可能混淆。请人工确认镜头和教学步骤。'
    (out/'样片观察.txt').write_text(summary,encoding='utf-8')
    tiles=''.join(f'<figure><a href="{r["image"]}"><img alt="样片抽帧" src="{r["image"]}"></a><figcaption>{stamp(r["at"])}</figcaption></figure>' for r in frames)
    view='''<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>样片观察</title><style>body{margin:3vw auto;max-width:1400px;padding:0 3vw;color:#173b37;background:#f8f6ed;font:16px/1.8 "Microsoft Yahei",sans-serif}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}main{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,275px),1fr))}figure{margin:0}img{width:100%;height:240px;object-fit:contain;background:#152825;border-radius:6px}figcaption{font:17px Consolas,monospace}audio{width:min(640px,100%)}</style><h1>样片观察</h1>'''
    view+='<pre>'+html.escape(summary)+'</pre>'+audio+'<p>对照原片核对开场任务、演示步骤、练习停顿、反馈和结尾。按图可打开对应帧。</p><main>'+tiles+'</main></html>'
    (out/'样片观察.html').write_text(view,encoding='utf-8')
    return dict(**meta,candidate_count=len(cuts),frames=len(frames),audio_saved=bool(audio))

def read_srt(path,duration):
    if not path.is_file():
        raise ValueError("Missing SRT")
    text=path.read_text(encoding="utf-8-sig").strip()
    ends=0; warnings=[];count=0
    for block in re.split(r"\n[ \t]*\n",text):
        lines=block.splitlines()
        if len(lines)<3 or not lines[0].isdigit():
            raise ValueError("Malformed SRT near "+block[:50])
        m=re.fullmatch(r"(\d+:\d\d:\d\d,\d\d\d)\s+-->\s+(\d+:\d\d:\d\d,\d\d\d)",lines[1].strip())
        if not m: raise ValueError(f"Bad SRT time at {lines[0]}")
        a,b=map(sec,m.groups())
        if a<ends-.0001 or b<=a or b>duration+.08:
            raise ValueError(f"Overlapping/out-of-range SRT at {lines[0]}")
        ends=b;count+=1
        if len(lines)>4 or max(len(s) for s in lines[2:])>34:
            warnings.append(f"Check subtitle wrapping at {lines[0]}")
    return dict(cues=count,last_end=ends,review=warnings)

def check(src,srt=None,require_audio=False):
    info=probe_file(src)
    run(["-xerror","-i",src,"-map","0:V:0","-map","0:a:0?","-f","null","-"])
    info["decoded"]=True
    if require_audio and not info["audio"]:raise ValueError("Audio expected but missing")
    if info["audio"]:
        log=run(["-i",src,"-map","0:a:0","-af","volumedetect","-vn","-f","null","-"],level="info")
        volume=re.findall(r"(max_volume|mean_volume):\s+([-.0-9]+) dB",log)
        info["levels_db"]=dict((k,float(v)) for k,v in volume)
        if require_audio and info["levels_db"].get('max_volume',-100)<-75:
            raise ValueError("Audio appears silent")
    if srt: info["subtitle"]=read_srt(srt,info["duration"])
    return info

def number(v):
    n=float(v)
    if not math.isfinite(n) or n<0: raise ValueError("Expected nonnegative time")
    return n

def assemble(plan,out):
    obj=json.loads(plan.read_text(encoding="utf-8-sig"))
    base=plan.resolve().parent
    w,h=map(int,obj.get('size',[1920,1080]))
    fps=int(obj.get('fps',30))
    if min(w,h)<64 or max(w,h)>4096 or w%2 or h%2 or not 1<=fps<=120:
        raise ValueError("Use even video dimensions and a frame rate from 1 to 120.")
    shots=obj['shots']
    if not shots:raise ValueError("No shots to render")
    timeline=[];captions=[];frames=0;any_sound=False
    for i,s in enumerate(shots,1):
        src=(base/s['clip']).resolve()
        data=probe_file(src)
        start=number(s.get('start',0));dur=number(s.get('duration',data['duration']-start))
        nframes=round(dur*fps)
        if nframes<1 or start+dur>data['duration']+.04: raise ValueError(f"Shot {i} exceeds its media")
        voice=(base/s['voice']).resolve() if s.get('voice') else None
        if voice and probe_file(voice,False)['duration']>nframes/fps+.035:
            raise ValueError(f"Voice exceeds shot {i}. Retiming required.")
        mode='voice' if voice else ('source' if s.get('keep_audio',True) and data['audio'] else 'silent')
        if mode!='silent':any_sound=True
        for cue in s.get('captions',[]):
            a=number(cue[0]);b=number(cue[1]);txt=str(cue[2]).strip()
            if b>nframes/fps+.5/fps or a>=b or not txt or '\n\n' in txt:
                raise ValueError(f"Bad caption for shot {i}")
            captions.append((frames/fps+a,frames/fps+min(b,nframes/fps),txt))
        timeline.append(dict(index=i,src=src,inpoint=start,duration=nframes/fps,at=frames/fps,
                             voice=voice,sound=mode,frames=nframes,action=str(s.get('action',''))))
        frames+=nframes
    out=new_folder(out.resolve())
    with tempfile.TemporaryDirectory(dir=out) as tmpdir:
        tmp=Path(tmpdir)
        if captions:
            srt=tmp/'lesson.srt'
            srt.write_text('\n\n'.join(f"{i}\n{stamp(a,',')} --> {stamp(b,',')}\n{text}" for i,(a,b,text) in enumerate(captions,1))+'\n',encoding='utf8')
            read_srt(srt,frames/fps)
        entries=[]
        for shot in timeline:
            name=f"stage{shot['index']:04}.mp4"
            entries.append("file '"+name+"'")
            inputs=['-ss',shot['inpoint'],'-i',shot['src']]
            d=shot['duration']
            if shot['sound']=='voice':
                inputs+=['-i',shot['voice']];audio='1:a:0'
            elif shot['sound']=='source':audio='0:a:0'
            else:
                inputs+=['-f','lavfi','-i','anullsrc=r=48000:cl=stereo'];audio='1:a:0'
            filters=f"fps={fps},scale={w}:{h}:force_original_aspect_ratio=decrease:force_divisible_by=2,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=0.1,trim=end_frame={shot['frames']},setpts=PTS-STARTPTS"
            run([*inputs,'-map','0:V:0','-map',audio,'-vf',filters,'-af',f'aresample=48000,apad,atrim=duration={d},asetpts=PTS-STARTPTS',
                 '-t',f'{d:.8f}','-c:v','libx264','-crf','15','-preset','veryfast','-c:a','pcm_s16le','-ar',48000,'-ac',2,'-f','mov',tmp/name])
        (tmp/'files.txt').write_text('\n'.join(entries)+'\n',encoding='ascii')
        args=['-f','concat','-safe',1,'-i','files.txt','-map','0:v:0']
        if any_sound:args+=['-map','0:a:0','-c:a','aac','-b:a','192k']
        if captions and obj.get('burn',False):
            args+=['-vf',"subtitles=lesson.srt:force_style='FontName=Microsoft YaHei,FontSize=15,Outline=1.2,MarginV=18,Alignment=2'",
                   '-c:v','libx264','-crf','17','-preset','veryfast']
        else:args+=['-c:v','copy']
        run([*args,'-map_metadata','-1','-movflags','+faststart','lesson.mp4'],cwd=tmp)
        qa=check(tmp/'lesson.mp4',tmp/'lesson.srt' if captions else None,any_sound)
        if abs(qa['duration']-frames/fps)>max(.1,2/fps): raise ValueError("Output duration drift")
        qa['timeline']=[{k:v for k,v in shot.items() if k not in ['src','voice']} for shot in timeline]
        dump(out/'qc.json',qa)
        capture(tmp/'lesson.mp4',out/'poster.jpg',min(frames/fps*.34,max(0,frames/fps-.1)))
        if captions:shutil.copyfile(tmp/'lesson.srt',out/'lesson.srt')
        shutil.copyfile(tmp/'lesson.mp4',out/'lesson.mp4')
    return qa

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest="mode",required=True)
    for op in ("study","check","assemble"):
        p=sub.add_parser(op);p.add_argument('input',type=Path)
        if op!='check':p.add_argument('out',type=Path)
        if op=='study':
            p.add_argument('--listen',action='store_true');p.add_argument('--threshold',type=float,default=.24)
        if op=='check':
            p.add_argument('--srt',type=Path);p.add_argument('--require-audio',action='store_true')
    a=parser.parse_args()
    if a.mode=='study':
        if not 0<a.threshold<1:parser.error("Use a scene threshold between zero and one")
        result=study(a.input.resolve(),a.out,a.threshold,a.listen)
    elif a.mode=='check':result=check(a.input.resolve(),a.srt,a.require_audio)
    else:result=assemble(a.input,a.out)
    print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=='__main__':
    try:main()
    except (ValueError,KeyError,IndexError,TypeError,OSError) as e:
        print(f"Cannot finish: {e}",file=sys.stderr);sys.exit(2)

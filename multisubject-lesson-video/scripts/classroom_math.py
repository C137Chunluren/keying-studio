"""Render a trusted original geometry scene with the bundled 04 tools on CPU."""
import argparse, json, os, shutil, subprocess, sys
from pathlib import Path
from specialists import read, select, materialize

def review(dest,ff,seconds):
    """Low-resolution decoded frame cues for a human review, never a pass/fail test."""
    import statistics
    hz,w,h=4,192,108
    proc=subprocess.run([ff,'-nostdin','-v','error','-i',str(dest/'lesson.mp4'),'-an',
         '-vf',f'fps={hz},scale={w}:{h}:flags=area,format=gray','-f','rawvideo','pipe:1'],
         stdout=subprocess.PIPE,check=True)
    buf=proc.stdout
    shots=json.loads((dest/'shots.json').read_text('utf8'))['shots']
    states=[]; last=None; begin=None; holds=[]
    for i in range(len(buf)//(w*h)):
        t=(i+.5)/hz
        # Exclude formula strip and captions. The plot and its local labels remain.
        b=buf[i*w*h+18*w:i*w*h+94*w]
        pix=[j for j,c in enumerate(b) if c>62]
        if len(pix)>14:
            xs=sorted(j%w for j in pix)
            ys=sorted(j//w+18 for j in pix)
            q=max(1,len(pix)//25)
            states.append((t,statistics.median(xs)/w,statistics.median(ys)/h,
                           (xs[-q]-xs[q])/w,(ys[-q]-ys[q])/h))
        if last is not None:
            delta=sum(abs(x-y)>13 for x,y in zip(b,last))
            if delta<9 and begin is None:begin=t-1/hz
            elif delta>=9 and begin is not None:
                if t-1/hz-begin>=1.5:holds.append([begin,t-1/hz])
                begin=None
        last=b
    if begin is not None and seconds-begin>=1.5:holds.append([begin,seconds])
    remarks=[]
    for j,s in enumerate(shots):
        a=s[0];z=shots[j+1][0] if j+1<len(shots) else seconds
        rows=[r for r in states if a<=r[0]<z]
        if not rows:continue
        cx,cy,width,height=[statistics.median(r[k] for r in rows) for k in (1,2,3,4)]
        flags=[]
        if abs(cx-.5)>.19 or abs(cy-.5)>.14:flags.append('核对偏离中心时是否仍有视觉参照')
        if height<.27 and width<.67:flags.append('核对主体与细节大小')
        if flags:remarks.append(dict(shot=j+1,at=[a,z],check=flags))
    report={'low_motion':holds,'framing':remarks,'note':'依据画面主区亮度变化和位置估计。教学停顿或并排比较可保留，需复看角标、连续运动、对照关系和投影细节。'}
    (dest/'visual_review.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),'utf8')
    print('复看少动时段',holds,'复看构图的镜头',[r['shot'] for r in remarks])
    return report

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('scene',type=Path)
    cli.add_argument('output',type=Path)
    cli.add_argument('--review',action='store_true',help='Suggest shots to review for holding time, framing and arrow labels')
    args=cli.parse_args()
    cwd=Path.cwd().resolve()
    scene=args.scene.resolve(strict=True)
    dest=args.output.resolve()
    if not (scene.is_file() and scene.suffix=='.cjs' and scene.is_relative_to(cwd)):
        cli.error("Use your own .cjs file in the current teacher project")
    if not dest.is_relative_to(cwd) or dest.exists() or not dest.parent.is_dir():
        cli.error("Use a new output directory in this project")
    if os.name=='nt':
        os.environ.setdefault("LESSON_HOME",str(Path.home()/"课影工坊"/"制作资源"))
    guide=materialize(select(read('routes.json'),'04'),read('specialists.json'))['guide']
    script=Path(guide).parent/'scripts/shoot.cjs'
    cfg=Path(__file__).with_name('av.local.json')
    known=json.loads(cfg.read_text('utf-8-sig')) if cfg.exists() else {}
    def get(k):
        return os.getenv("KY_"+k.upper()) or known.get(k) or shutil.which(k)
    node,ff=get("node"),get("ffmpeg")
    if not node or not ff:cli.error("Configure local Node and FFmpeg (KY_NODE, KY_FFMPEG)")
    paths=[str(cwd/'node_modules'),os.getenv("KY_NODE_PATH") or known.get("node_path"),os.getenv("NODE_PATH")]
    env=dict(os.environ,NODE_PATH=os.pathsep.join(p for p in paths if p),FFMPEG_BINARY=ff,CUDA_VISIBLE_DEVICES='')
    subprocess.run([node,str(script),str(scene),str(dest),"--mp4"],env=env,check=True)
    v=json.loads((dest/'video.json').read_text('utf8'))
    audit=json.loads((dest/'audit.json').read_text('utf8'))
    if v['audio'] or v['frames']!=v['seconds']*v['fps']:raise ValueError("Check stream and frame count")
    try:
        if args.review: review(dest,ff,v['seconds'])
    except (OSError,ValueError,IndexError,KeyError,subprocess.CalledProcessError) as e:
        print("Visual review unavailable. Inspect the encoded frames manually.",str(e))
    if args.review:
        # Sample directly from the same trusted scene, never from learner uploads.
        try:
            labels=Path(__file__).with_name("review_labels.cjs")
            cmd=[node,str(labels),str(script.with_name("stage.cjs")),str(scene)]
            output=subprocess.check_output(cmd,env=env,timeout=25,stderr=subprocess.PIPE)
            note=json.loads(output)
            (dest/'label_review.json').write_text(json.dumps(note,indent=2,ensure_ascii=False),'utf8')
            print("复看数字标注",note["notes"][:8],"本次关联的连续区间数",note["matchedWindows"])
        except (OSError,ValueError,KeyError,subprocess.SubprocessError) as exc:
            print("Label review unavailable. Check the actual movie manually.",str(exc))
    print(json.dumps({"file":str(dest/'lesson.mp4'),"media":v,"layout":audit['layoutWarnings'],
         "still":audit["nearStillSeconds"],"checks":audit["maxCheckErrors"]},ensure_ascii=False))

if __name__=='__main__':
    sys.stdout.reconfigure(encoding="utf-8")
    main()

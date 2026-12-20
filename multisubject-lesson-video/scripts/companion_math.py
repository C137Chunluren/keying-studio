"""Build editable classroom slides against actual rendered speech timings."""
from pathlib import Path
import json,sys,os,subprocess,zipfile
import xml.etree.ElementTree as ET

def read(path):
    return json.loads(path.read_text(encoding='utf8'))
def save(path,value):
    path.write_text(json.dumps(value,indent=2,ensure_ascii=False),encoding='utf8')
def main(folder,ff):
    folder=Path(folder).resolve()
    info=read(folder/'intent.json')
    lesson=info.get('lesson') or {}
    events=read(folder/'sound/cues.json')['events']
    if not events:raise ValueError('请先检查同课字幕。')
    slides=[];axis=[]
    cues=lesson.get('points') or []
    if not cues:
        count=min(5,len(events))
        cues=[{'line':i*len(events)//count+1} for i in range(count)]
    used=0
    for n,entry in enumerate(cues):
        i=int(entry['line'])-1
        if not used<=i<len(events):raise ValueError('讲解行应按顺序从 1 开始编号，不能超出实际台词。')
        used=i+1
        e=events[i]
        a,b=float(e['start']),float(e['end'])
        if not 0<=a<b:raise ValueError('课件时间轴无效')
        action=info.get('actions',[])
        h=entry.get('heading') or (action[i] if i<len(action) else '') or ('观察 '+str(n+1))
        txt=entry.get('text') or e['text']
        if len(h)>37:h='观察 '+str(n+1)
        ratio=float(entry.get('at',.72))
        if not 0<=ratio<=1:raise ValueError('at 需要在 0 到 1 之间。')
        frame=a+(b-a)*ratio
        slides.append(dict(heading=h,text=txt,frameAt=frame,prompt=entry.get('ask',''),
            teacherNote='视频 %d:%02d 处暂停。%s\n讲解原文：%s'%(frame//60,frame%60,entry.get('note') or entry.get('ask',''),e['text'])))
        axis.append(dict(start=a,end=b,kind='scene'))
    q=dict(title=info.get('title') or '课堂观察',question=lesson.get('question') or events[0]['text'],
           answer=lesson.get('answer') or events[-1]['text'],goal=lesson.get('goal',''),scenes=slides,
           transfer=lesson.get('transfer',''),transferAnswer=lesson.get('transferAnswer',''))
    save(folder/'lesson.json',q);save(folder/'timeline.json',axis)
    (folder/'讲稿.txt').write_text('\n\n'.join('%02d:%02d  %s'%(float(e['start'])//60,float(e['start'])%60,e['text']) for e in events)+'\n','utf8')
    for src in (folder/'sound/lines.srt',folder/'sound/subtitles.srt'):
        if src.exists():
            (folder/'字幕.srt').write_bytes(src.read_bytes())
            break
    choices=[sys.executable,str(Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe')]
    module=Path(__file__).with_name('open_studio.py')
    py=next((p for p in dict.fromkeys(choices) if Path(p).is_file() and subprocess.run([p,'-B','-c','import pptx;pptx.Presentation()'],capture_output=True).returncode==0),None)
    if not py:raise RuntimeError('成片、讲稿和课件内容已保留。请由助手补齐 slides 组件后单独生成课件。')
    out=folder/'课件'
    if out.exists():raise ValueError('请保留已有课件，改用新输出目录。')
    r=subprocess.run([py,'-B','-X','utf8',module,'slides','--lite','--lesson',folder/'lesson.json','--timeline',folder/'timeline.json',
        '--movie',folder/'lesson.mp4','--out',out],capture_output=True,encoding='utf8',errors='replace',env={**os.environ,'FFMPEG_BINARY':str(ff)})
    if r.returncode:raise RuntimeError(r.stderr[-490:])
    result=json.loads(r.stdout.strip().splitlines()[-1])
    if result['missingFrames'] or result['stills']!=len(slides):raise ValueError('课件有未提取成功的画面，请检查对应时间点。')
    with zipfile.ZipFile(out/'lesson.pptx') as z:
        for i in range(1,result['slides']+1):
            slide=ET.fromstring(z.read('ppt/slides/slide%d.xml'%i))
            if not any(x.text for x in slide.findall('.//{*}t')):raise ValueError('课件缺少可编辑文本。')
            if 'ppt/notesSlides/notesSlide%d.xml'%i not in z.namelist():raise ValueError('课件缺少备注。')
    return result

if __name__=='__main__':
    from local_tools import setup
    setup()
    print(json.dumps(main(Path(sys.argv[1]),os.getenv('FFMPEG_BINARY') or os.getenv('FFMPEG') or 'ffmpeg'),ensure_ascii=False))

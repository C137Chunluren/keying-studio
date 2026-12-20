"""Check only tools relevant to the chosen activity. Probe official URLs only on request."""
import argparse, json, os, platform, shutil, subprocess, sys, importlib.util, tempfile, urllib.request, urllib.parse, concurrent.futures, html, webbrowser
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
TOOLS={
 'python':('Python','https://www.python.org/downloads/','运行制片脚本，优先使用助手自带的 Python 3.10–3.12。'),
 'node':('Node.js','https://nodejs.org/en/download','需要脚本绘图时检查 Node.js 和具体绘图库。'),
 'ffmpeg':('FFmpeg','https://ffmpeg.org/download.html','把动画帧、配音和字幕合成视频。'),
 'ffprobe':('FFprobe','https://ffmpeg.org/download.html','核对视频时长、编码及音轨。'),
 'pptx':('python-pptx','https://pypi.org/project/python-pptx/','Python 可编辑课件工具，可作为 Node 方案的备选。'),
 'canvas':('Canvas 绘图','https://www.npmjs.com/package/@napi-rs/canvas','CPU 数学动画使用的 Node 绘图组件。'),
 'numpy':('NumPy','https://pypi.org/project/numpy/','部分数值运算、图像和音频处理依赖。'),
 'PIL':('Pillow','https://pypi.org/project/pillow/','部分学科的图像、文字排版及预览。'),
 'office':('LibreOffice','https://www.libreoffice.org/download/download-libreoffice/','用于打开和编辑课件。已有 WPS 或 PowerPoint 时可直接使用。'),
 'sound':('Audacity','https://www.audacityteam.org/download/','录制自己的讲解，不需要本地语音模型。'),
 'geometry':('GeoGebra','https://www.geogebra.org/classic','在线几何探索，避免上传含个人信息的作业。'),
 'physics':('PhET','https://phet.colorado.edu/zh_CN/','浏览已有理科模拟，按知识点挑选。')}
def run(cmd):
 try:
  r=subprocess.run(cmd,stdin=subprocess.DEVNULL,capture_output=True,timeout=6,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
  if not r.returncode:return r.stdout.decode('utf8','replace').strip()
 except (OSError,subprocess.SubprocessError):pass
 return ''
def binary(name):
 k=shutil.which(name)
 return k if k and 'windowsapps'+os.sep not in k.lower() else None
def check_link(key):
 url=TOOLS[key][1]
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Keying-Teacher-Tools/1.0'}),timeout=5) as r:
   if urllib.parse.urlparse(r.geturl()).scheme!='https':return '未核实'
   r.read(256)
   return '本次可访问'
 except Exception:return '本次未连通，保留离线方案'
def memory():
    try:
        if os.name=='nt':
            import ctypes as ct
            class Info(ct.Structure):
                _fields_=[('length',ct.c_uint32),('load',ct.c_uint32)]+[(k,ct.c_uint64) for k in 'abcdefg']
            i=Info();i.length=ct.sizeof(i)
            if ct.windll.kernel32.GlobalMemoryStatusEx(ct.byref(i)):
                return [round(i.a/2**30,1),round(i.b/2**30,1)]
        if sys.platform.startswith('linux'):
            fields={k.split(':',1)[0]:int(k.split()[1]) for k in Path('/proc/meminfo').read_text().splitlines() if ':' in k}
            return [round(fields[k]/2**20,1) for k in ('MemTotal','MemAvailable')]
        if sys.platform=='darwin':
            return [round(int(run(['sysctl','-n','hw.memsize']))/2**30,1),None]
    except (ValueError,KeyError,AttributeError,OSError):pass
    return [None,None]
def budget(folder,seconds):
    # Streaming video only. The task-specific rehearsal is the better estimate.
    from local_tools import location
    if not 0<seconds<=86400:raise ValueError('时长应在 1 秒到 24 小时之间。')
    scale=max(1,seconds/90)
    req={}
    result={}
    for kind,loc,mib in [('成片及素材',folder,384),('渲染临时',Path(tempfile.gettempdir()),512),('工具',location(),0)]:
        while not loc.exists():loc=loc.parent
        disk=loc.stat().st_dev
        req[disk]=req.get(disk,0)+mib*scale
        usage=shutil.disk_usage(loc)
        result[kind]=dict(volume=loc.drive or '本机文件系统',freeGiB=round(usage.free/2**30,2),totalGiB=round(usage.total/2**30,2),estimateMiB=round(mib*scale),disk=disk)
    for k,r in result.items():
        r['spareGiB']=round(r['freeGiB']-req[r.pop('disk')]/1024,2)
    return {'seconds':seconds,'basis':'720p 流式制作粗估，按每 90 秒预留；未计新装工具、模型及大规模逐帧缓存。','locations':result,'enough':min(v['spareGiB'] for v in result.values())>=3}
def check(task,output,online=False,light=False,seconds=90):
 from local_tools import setup,speech
 setup()
 folder=Path(output).expanduser().resolve()
 while not folder.exists():folder=folder.parent
 space=shutil.disk_usage(folder)
 todo={'interactive':[],'gallery':[],'slides':['pptx','PIL','ffmpeg'],'math':['node','canvas','ffmpeg','ffprobe','PIL','numpy'],'voice':['ffmpeg','ffprobe','numpy'],'film':['node','canvas','ffmpeg','ffprobe','PIL','numpy','pptx']}[task]
 found={'python':sys.version.split()[0]}
 for k in todo:
  if k in ('PIL','numpy','pptx'):
   probe={'PIL':'from PIL import Image;Image.new("RGB",(1,1));','numpy':'m.arange(2).sum();','pptx':'m.Presentation();'}[k]
   ok=run([sys.executable,'-B','-c','import '+k+' as m;'+probe+'print(m.__version__)'])
  elif k in ('canvas',):
   pkg='@napi-rs/canvas'
   ok=run([binary('node'),'-e','const c=require("@napi-rs/canvas").createCanvas(32,32);console.log(c.toBuffer("image/png").length)']) if binary('node') else ''
   ok='已找到组件' if ok else ''
  else:
   file=(os.getenv('FFMPEG') if k=='ffmpeg' else None) or binary(k);flag='--version' if k=='node' else '-version'
   if not file and k=='ffmpeg' and importlib.util.find_spec('imageio_ffmpeg'):
    file=run([sys.executable,'-B','-c','import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())'])
   val=run([file,flag]) if file else ''
   ok=val[:74].splitlines()[0] if val else ''
  found[k]=ok or None
 gpu=''
 if task in ('film','voice','math') and not light and binary('nvidia-smi'):
  gpu=run([binary('nvidia-smi'),'--query-gpu=name,memory.free','--format=csv,noheader'])[:160]
 voices=speech() if task in ('film','voice') else []
 missing=[k for k in todo if not found.get(k)]
 if sys.version_info<(3,10) and todo:missing+=['python']
 links=list(dict.fromkeys(missing+({'voice':['sound'],'interactive':['geometry','physics'],'gallery':[],'slides':['office']}.get(task,['sound','office']))))
 checks={}
 if online and links:
  with concurrent.futures.ThreadPoolExecutor(4) as pool:checks=dict(zip(links,pool.map(check_link,links)))
 small=space.free/2**30
 plan='双击离线页面即可使用，浏览和拖动无需独立显卡。' if not todo else ('先用已有能力完成讲稿、分镜和互动页。缺的组件只补本节课需要的。' if missing else '本次基础工具已就绪，先试制一个短镜头，再按所选专项核验实际依赖。')
 if task=='voice':plan+=' 可录制本人讲解或使用已授权音轨。检测到显卡也不代表已装好语音模型。'
 elif task in ('math','film'):plan+=' 先试 720p、24 帧、单任务 CPU 制作。真三维场景另测图形支持，必要时先交图解并说明差别。'
 estimate=budget(folder,seconds) if task in ('film','math','voice') else None
 if (small<3 or estimate and not estimate['enough']) and todo:plan='输出盘空间偏紧，先保存小型预览，选空闲目录后再渲染。'+plan
 if task in ('film','voice'):
  plan+=(' 已有配音资源，先复用并试音。' if voices else ' 未确认本地音源，可先交旁白稿和无声试片。')
 auto={'PIL':'image','ffmpeg':'audio','pptx':'slides','numpy':'math'}
 return {'memoryGiB_total_free':memory(),'budget':estimate,'speech':voices,'assisted':{TOOLS[k][0]:'support '+auto[k] for k in missing if k in auto},'task':task,'system':platform.system()+' '+platform.machine(),'threads':os.cpu_count(),'output':str(Path(output).resolve()),'freeGiB':round(small,2),'totalGiB':round(space.total/2**30,2),'gpu':gpu or ('按轻量模式制作' if light else '当前任务无需检查' if task in ('gallery','interactive','slides') else '未确认可用的 NVIDIA 加速，先走 CPU 路线'),'tools':found,'missing':[TOOLS[k][0] for k in missing],'next':plan,'links':[{'name':TOOLS[k][0],'url':TOOLS[k][1],'why':TOOLS[k][2],'status':checks.get(k,'未联网检查')}for k in links]}
def main(args=None):
 ap=argparse.ArgumentParser(description='按本节课的实际需要检查环境，不安装软件，不上传教材。')
 ap.add_argument('--task',choices=['interactive','gallery','slides','film','voice','math'],default='film')
 ap.add_argument('--seconds',type=int,default=90)
 ap.add_argument('--output',default='.')
 ap.add_argument('--light',action='store_true');ap.add_argument('--online',action='store_true',help='仅请求相关公开工具页面')
 ap.add_argument('--html',type=Path);ap.add_argument('--open',action='store_true')
 a=ap.parse_args(args);r=check(a.task,a.output,a.online,a.light,a.seconds)
 print(json.dumps(r,ensure_ascii=False,indent=2))
 if a.html:
  template=(ROOT/'assets/设备助手.html').read_text('utf8')
  safe={k:v for k,v in r.items()if k!='output'}
  data=template.replace('let report=null','let report='+json.dumps(safe,ensure_ascii=False).replace('<',r'\u003c'))
  a.html.parent.mkdir(parents=True,exist_ok=True)
  with a.html.open('x',encoding='utf8')as f:f.write(data)
  if a.open:webbrowser.open(a.html.resolve().as_uri())
if __name__=='__main__':main()
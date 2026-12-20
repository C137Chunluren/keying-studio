"""Discover existing local tools and optionally stage binary wheels for this user."""
import argparse,importlib.util,json,os,platform,shutil,subprocess,sys,tempfile
from pathlib import Path
from teacher_site import data_home

PACKS={'audio':('imageio_ffmpeg','imageio-ffmpeg','视频编码与音轨合成'),
       'slides':('pptx','python-pptx','可编辑课件'),
       'image':('PIL','Pillow','图片排版'),
       'math':('numpy','numpy','数值运算与混音'),
       'voice':('pyttsx3','pyttsx3','调用系统中已有的语音做试读，不含神经音色')}
def config():
    from teacher_site import library_home
    f=Path(__file__).with_name('av.local.json')
    if not f.is_file():f=library_home()/'本机配置'/'av.local.json'
    try:
        opts=json.loads(f.read_text('utf-8-sig')) if f.is_file() else {}
    except (ValueError,OSError):opts={}
    out={}
    for k in ('model','ffmpeg','ffprobe','python','node','node_path'):
        q=os.getenv('KY_'+k.upper()) or (opts.get(k) if isinstance(opts,dict) else None)
        if k=='model':q=q or os.getenv('QWEN_TTS_MODEL')
        if isinstance(q,str) and q and Path(q).is_absolute() and Path(q).exists():out[k]=q
    if 'model' not in out:
        cache=Path(os.environ.get('HF_HOME') or Path.home()/'.cache/huggingface')/'hub'
        sources=[library_home()/'模型'/'Qwen3-TTS-1.7B-CustomVoice', *cache.glob('models--Qwen--Qwen3-TTS-1.7B-CustomVoice/snapshots/*')]
        for p in sources:
            if (p/'config.json').is_file() and (p/'model.safetensors').is_file():
                out['model']=str(p);break
    return out
def location():
    return data_home()/'组件'/(sys.implementation.cache_tag+'-'+platform.machine())
def add(k,items):
    paths=list(dict.fromkeys(str(t) for t in [*items,*os.environ.get(k,'').split(os.pathsep)] if t))
    if paths:os.environ[k]=os.pathsep.join(paths)
def setup():
    cfg=config()
    bins=[Path(cfg[k]).parent for k in ['ffmpeg','ffprobe','node'] if k in cfg and Path(cfg[k]).is_file()]
    deps=Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/node'
    if (deps/'bin').is_dir():bins.append(deps/'bin')
    add('PATH',bins)
    add('NODE_PATH',[k for k in [cfg.get('node_path'),deps/'node_modules'] if k and Path(k).is_dir()])
    pp=[str(location()/k) for k in PACKS if (location()/k/'.ready').is_file()]
    if pp:
        sys.path[:0]=[p for p in pp if p not in sys.path]
        add('PYTHONPATH',pp)
    file=cfg.get('ffmpeg') or shutil.which('ffmpeg')
    if not file and importlib.util.find_spec('imageio_ffmpeg'):
        try:
            import imageio_ffmpeg
            file=imageio_ffmpeg.get_ffmpeg_exe()
        except Exception: pass
    if file:
        os.environ.setdefault('FFMPEG',file)
        os.environ.setdefault('IMAGEIO_FFMPEG_EXE',file)
    return cfg
def run(cmd,timeout=7):
    try:
        r=subprocess.run(cmd,stdin=subprocess.DEVNULL,capture_output=True,timeout=timeout,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        if r.returncode==0:return r.stdout.decode('utf8','replace').strip()
    except (OSError,subprocess.SubprocessError):pass
    return ''
def speech():
    cfg=config()
    facts=[]
    if 'model' in cfg:
        folder=Path(cfg['model'])
        try:
            model=json.loads((folder/'config.json').read_text('utf8'))
            if model.get('model_type')=='qwen3_tts' and all((folder/name).stat().st_size>1024**2 for name in ('model.safetensors','speech_tokenizer/model.safetensors')):
                py=cfg.get('python',sys.executable)
                installed=run([py,'-B','-c','import importlib.util as i;print(all(i.find_spec(k) for k in ("torch","qwen_tts")))'])=='True'
                facts.append('Qwen3-TTS 本地模型、分词器与合成组件已找到，未加载试音' if installed else '发现 Qwen3-TTS 权重，合成组件待核验')
        except (OSError,ValueError,AttributeError):pass
    if os.name=='nt':
        try:
            import winreg
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,r'SOFTWARE\Microsoft\Speech\Voices\Tokens') as key:
                n=winreg.QueryInfoKey(key)[0]
                if n:facts.append('Windows 系统语音已注册 '+str(n)+' 个，语种需试听')
        except OSError:pass
    if shutil.which('say') and sys.platform=='darwin':facts.append('macOS 系统朗读')
    for prog in ('piper','espeak-ng','espeak'):
        if shutil.which(prog):facts.append(prog+' 可执行程序，音色待核验')
    if importlib.util.find_spec('pyttsx3'):facts.append('pyttsx3 系统试读接口，发声需系统音色')
    return facts
def checkpack(name,stage=None):
    module=PACKS[name][0]
    code='import sys;'+('sys.path.insert(0,sys.argv[1]);' if stage else '')+'import '+module+' as m;'
    if stage:code+='from pathlib import Path;assert Path(m.__file__).resolve().is_relative_to(Path(sys.argv[1]).resolve());'
    if name=='image':code+='from PIL import Image;Image.new("RGB",(1,1));'
    if name=='slides':code+='p=m.Presentation();p.slides.add_slide(p.slide_layouts[6]);'
    if name=='math':code+='m.arange(2).sum();'
    if name=='audio':code+='import subprocess;subprocess.check_call([m.get_ffmpeg_exe(),"-version"],stdout=subprocess.DEVNULL);'
    return run([sys.executable,'-B','-c',code+'print("ok")']+([str(stage)] if stage else []),20)=='ok'
def support(argv):
    ap=argparse.ArgumentParser(description='按需补齐当前用户的课影工坊组件。默认只预览。')
    ap.add_argument('part',choices=list(PACKS))
    ap.add_argument('--install',action='store_true',help='获得老师授权后才执行联网下载和安装')
    a=ap.parse_args(argv)
    setup()
    name=a.part; module,package,why=PACKS[name]
    present=checkpack(name) or (name=='audio' and bool(run([os.environ.get('FFMPEG') or 'ffmpeg','-version'])))
    if present:
        print(why+'已有可用组件，无需重复下载。');return 0
    dest=location()/name
    print(why+' · https://pypi.org/project/'+package+'/ · 仅使用适配当前系统与 Python 的二进制包，存入 '+str(dest))
    if not a.install:
        print('仅预览，未下载。授权后由助手添加 --install 执行。');return 0
    if dest.exists():raise ValueError('保留已有目录，请先检查其状态。')
    dest.parent.mkdir(parents=True,exist_ok=True)
    if shutil.disk_usage(dest.parent).free<1024**3:raise ValueError('用户盘空闲不足 1 GiB，保留离线功能。')
    with tempfile.TemporaryDirectory(prefix='stage-',dir=dest.parent) as tmp:
        stage=Path(tmp)/'files'
        result=subprocess.run([sys.executable,'-B','-m','pip','--isolated','--disable-pip-version-check','install','--no-input','--no-cache-dir','--only-binary=:all:','--no-compile','--index-url','https://pypi.org/simple','--target',str(stage),package],timeout=300)
        if result.returncode or not checkpack(name,stage):raise ValueError('未通过补装验证。保留原环境，请检查网络、版本与可用替代方案。')
        (stage/'.ready').write_text(package,'utf8')
        stage.rename(dest)
    print('已在本机隔离目录验证组件。请用本课试片复核。');return 0

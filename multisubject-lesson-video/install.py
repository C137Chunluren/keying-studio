"""Install this verified copy in a Codex user profile and start its offline gallery."""
from pathlib import Path
import hashlib,os,shutil,sys,tempfile,subprocess,argparse,datetime,json
SOURCE=Path(__file__).resolve().parent
NAME='multisubject-lesson-video'
def digest(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1<<20),b''):h.update(b)
    return h.hexdigest()
def manifest(src):
    out={}
    for p in src.rglob('*'):
        if any(k in {'.git','__pycache__','.venv'} for k in p.parts) or p.suffix=='.pyc' or p.name=='av.local.json':continue
        if p.is_symlink() or not p.resolve().is_relative_to(src.resolve()):raise ValueError('安装来源不能包含链接。')
        if p.is_file():out[p.relative_to(src).as_posix()]=digest(p)
    return out
def apply(src,dest):
    if not all((src/file).is_file() for file in ('SKILL.md','assets/课影工坊.html','scripts/welcome.py','scripts/open_studio.py','assets/specialists.zip')):
        raise ValueError('请下载完整目录再安装。')
    if dest.is_symlink() or dest.resolve().parent!=dest.parent.resolve():raise ValueError('目标不是普通技能目录。')
    if src.resolve()==dest.resolve():return '已安装，直接打开。'
    if dest.resolve().is_relative_to(src) or src.is_relative_to(dest.resolve()):raise ValueError('请将解压包放在安装目录之外。')
    if dest.exists() and (not (dest/'SKILL.md').is_file() or ('name: '+NAME) not in (dest/'SKILL.md').read_text('utf-8-sig')[:250]):
        raise ValueError('目标位置已有其他内容，已保留。')
    listing=manifest(src)
    if dest.exists() and all((dest/k).is_file() and digest(dest/k)==v for k,v in listing.items()):return '当前版本已安装，复用已有文件。'
    dest.parent.mkdir(parents=True,exist_ok=True)
    prior=None
    with tempfile.TemporaryDirectory(dir=dest.parent,prefix='.keying-stage-') as temp:
        new=Path(temp)/NAME
        for key,h in listing.items():
            path=new/key;path.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(src/key,path)
            if digest(path)!=h:raise ValueError('拷贝不完整，原安装已保留。')
        if dest.exists():
            cfg=dest/'scripts/av.local.json'
            if cfg.is_file() and not cfg.is_symlink() and cfg.resolve().is_relative_to(dest.resolve()):
                shutil.copyfile(cfg,new/'scripts/av.local.json')
            backups=dest.parent.parent/'keying-backups'
            backups.mkdir(exist_ok=True)
            prior=backups/(NAME+'-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
            dest.rename(prior)
        try:new.rename(dest)
        except OSError:
            if prior is not None and not dest.exists():prior.rename(dest)
            raise
    return '升级完成，原版已在 keying-backups 保留。' if prior else '安装完成。'
def main():
    parser=argparse.ArgumentParser(description='安装课影工坊到 Codex 用户技能目录，在本机检查并打开样片馆。')
    parser.add_argument('--no-browser',action='store_true')
    parser.add_argument('--light',action='store_true')
    args=parser.parse_args()
    home=Path(os.environ.get('CODEX_HOME') or Path.home()/'.codex').expanduser().resolve()
    dest=home/'skills'/NAME
    print(apply(SOURCE,dest),flush=True)
    return subprocess.call([sys.executable,'-B','-X','utf8',dest/'scripts/open_studio.py','welcome',*sys.argv[1:]])
if __name__=='__main__':
    try:raise SystemExit(main())
    except (OSError,ValueError) as e:raise SystemExit(str(e))

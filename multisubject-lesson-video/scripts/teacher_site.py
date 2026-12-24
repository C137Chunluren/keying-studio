"""Offline preview entry. Only standard library modules, no server or downloads."""
import argparse, hashlib, json, os, subprocess, sys, tempfile, webbrowser, zipfile
import base64,re,shutil
from pathlib import Path
from functools import lru_cache
from urllib.parse import urlencode
SKILL=Path(__file__).resolve().parents[1]
SITE=SKILL/'assets/课影工坊.html'
ENGINE=SKILL/'assets/studio.zip'

def gallery_bytes():
    """Recover the single HTML from the offline repository media segments."""
    raw=SITE.read_bytes()
    def combine(m):
        content=(SITE.parent/m.group(1).decode('ascii')).read_bytes()
        if not content.startswith(HEADER) or not content.endswith(TAIL):
            raise ValueError('请保持完整 assets 目录，或重新下载教师包。')
        return json.loads(content[len(HEADER):-len(TAIL)]).encode('ascii')
    HEADER=b"(()=>{let t=document.createElement('template');t.innerHTML="
    TAIL=b';document.currentScript.before(t.content)})();'
    return re.sub(rb'<script src="(media-[0-9]+\.js)"></script>',combine,raw).replace(b"script-src 'unsafe-inline' 'self' file:",b"script-src 'unsafe-inline'",1)

def data_home():
    if os.environ.get('LESSON_HOME'):return Path(os.environ['LESSON_HOME']).expanduser().resolve()
    if os.name=='nt':return Path(os.environ.get('LOCALAPPDATA') or Path.home()/'AppData/Local')/'课影工坊'
    if sys.platform=='darwin':return Path.home()/'Library/Application Support/课影工坊'
    return Path(os.environ.get('XDG_DATA_HOME') or Path.home()/'.local/share')/'课影工坊'
def library_home():
    # MSIX can virtualize AppData. Keep the document itself visible to Explorer.
    if os.environ.get('LESSON_HOME'):return data_home()
    return Path.home()/'课影工坊'
def resource_home():
    # MSIX can resolve an existing AppData directory and a newly created child
    # to different roots. Keep the executable lesson assets on the same volume
    # and in the same tree as the native classroom_math and classroom_av tools.
    if os.name=='nt' and not os.environ.get('LESSON_HOME'):
        base=library_home()
        root=base/'制作资源'
        if not root.resolve().is_relative_to(base.resolve()):raise ValueError('制作资源目录需位于本机课影工坊文件夹中。')
        return root
    return data_home()
def project():
    candidates=[]
    if os.environ.get('LESSON_PROJECT'):
        root=Path(os.environ['LESSON_PROJECT']).expanduser()
        candidates.extend([root,root/'课影工坊'])
    candidates.append(SKILL.parent)
    try:
        raw=json.loads((data_home()/'本机项目.json').read_text(encoding='utf-8-sig'))
        if raw.get('root') and Path(raw['root']).is_absolute():candidates.append(Path(raw['root']))
    except (ValueError,OSError,AttributeError,TypeError):pass
    for p in candidates:
        if (p/'工作台/driver.py').is_file() and (p/'工作台/planner.py').is_file() and (p/'multisubject-lesson-video/SKILL.md').is_file():return p.resolve()
def atomic(file,b):
    file.parent.mkdir(parents=True,exist_ok=True)
    if file.is_file() and file.read_bytes()==b:return
    with tempfile.NamedTemporaryFile('wb',prefix='.update-',dir=file.parent,delete=False) as f:
        f.write(b)
    try:os.replace(f.name,file)
    finally:Path(f.name).unlink(missing_ok=True)
def shortcut(target):
    # Use the current user's Start menu. Packaged Windows hosts can redirect
    # that folder into app-local storage which the desktop shell cannot see.
    if os.name!='nt' or not os.environ.get('APPDATA') or os.environ.get('LESSON_NO_SHORTCUT'):return
    directory=Path(os.environ['APPDATA'])/'Microsoft/Windows/Start Menu/Programs'
    link=directory/'课影工坊 · 样片馆.lnk'
    from lesson_shortcut import shell_link
    if directory.is_dir():
        try:
            dest=shell_link(link,target)
            if link.resolve()==link.absolute():return dest
        except OSError:pass
    # Write only a document shortcut to the actual desktop, never a second copy of the library.
    import ctypes as ct
    buf=ct.create_unicode_buffer(32768)
    if ct.windll.shell32.SHGetFolderPathW(None,0x10,None,0,buf)==0 and buf.value and Path(buf.value).is_dir():
        return shell_link(Path(buf.value)/link.name,target)

INTRO=SITE.parent/'放映厅'
SCENE_FILES=('dial.webp','owl.webp','sea.webp','port.webp','guide-wide.webp','guide-tall.webp',
             'landscape.mp4','vertical.mp4','world.m4a','three.min.js','three.LICENSE.txt')

def intro_files():
    """A missing optional cinema must never prevent opening the teaching materials."""
    paths=[Path('index.html'),Path('world.js'),*(Path('scene')/name for name in SCENE_FILES)]
    try:
        return {rel:hashlib.sha256((INTRO/rel).read_bytes()).digest() for rel in paths}
    except OSError:
        return {}

def copy_intro(folder,files):
    """Publish a complete sibling directory without overwriting other local files."""
    try:
        if not folder.exists():
            with tempfile.TemporaryDirectory(dir=folder.parent) as tmp:
                stage=Path(tmp)/'cinema'
                (stage/'scene').mkdir(parents=True)
                for rel in files:
                    shutil.copyfile(INTRO/rel,stage/rel)
                stage.rename(folder)
        for rel,digest in files.items():
            file=folder/rel
            if file.resolve()!=file or hashlib.sha256(file.read_bytes()).digest()!=digest:
                return None
        return folder/'index.html'
    except OSError:
        return None

def install():
    return install_library()[0]

def install_library():
    if not SITE.is_file():raise FileNotFoundError('缺少内置的课影工坊.html，请使用完整 Skill 包。')
    path=library_home()
    files=intro_files()
    intro=None
    try:
        raw=gallery_bytes()
        if files:
            # Relative links stay portable, even when a customized gallery requires a subfolder.
            folder='放映厅-'+hashlib.sha256(b''.join(files.values())).hexdigest()[:12]
            raw=raw.replace('href="放映厅/index.html"'.encode(),f'href="{folder}/index.html"'.encode(),1)
        digest=hashlib.sha256(raw).hexdigest()
        target=path/SITE.name;marker=data_home()/'site.sha256'
        # Leave an unrelated or user-customized HTML untouched.
        if target.exists():
            known=marker.read_text(encoding='ascii').strip() if marker.is_file() else ''
            if not target.is_file() or hashlib.sha256(target.read_bytes()).hexdigest() not in (known,digest):
                target=path/'内置片库'/digest[:16]/SITE.name
        if files:
            target.parent.mkdir(parents=True,exist_ok=True)
            intro=copy_intro(target.parent/folder,files)
        if not intro:
            raw=re.sub('href="放映厅(?:-[0-9a-f]+)?/index.html"'.encode(),b'',raw,count=1)
            digest=hashlib.sha256(raw).hexdigest()
        atomic(target,raw)
        if target.parent==path:atomic(marker,(digest+'\n').encode('ascii'))
    except (OSError,UnicodeError):
        return SITE,(INTRO/'index.html' if files else None)
    try:shortcut(target)
    except (OSError,ImportError,AttributeError):pass
    return target,intro

def coze_gallery():
    """Keep the Coze return path separate from the Codex gallery and desktop shortcut."""
    raw=gallery_bytes()
    # Replace UI strings after the media payload only. Never decode the embedded movies as text.
    start=raw.rfind(b'<script>')
    if start<0:raise ValueError('缺少片库交互脚本，请恢复完整的课影工坊。')
    body=raw[start:].decode('utf-8')
    body=body.replace('请使用 $multisubject-lesson-video 帮我备课。','请用课影工坊（multisubject-lesson-video）帮我备课。')
    body=body.replace('回到 Codex 对话里粘贴并发送','回到扣子里已添加课影工坊的智能体对话，粘贴并发送')
    body=body.replace('装有课影工坊的 Codex 对话','扣子里已添加课影工坊的智能体对话')
    body=body.replace('回到课影工坊对话中粘贴发送','回到扣子里已添加课影工坊的对话中粘贴发送')
    modified=raw[:start]+body.encode('utf-8')
    target=library_home()/'课影工坊-扣子.html'
    marker=data_home()/'coze-site.sha256'
    digest=hashlib.sha256(modified).hexdigest()
    if target.exists():
        known=marker.read_text(encoding='ascii').strip() if marker.is_file() else ''
        if not target.is_file() or hashlib.sha256(target.read_bytes()).hexdigest() not in (digest,known):
            target=target.parent/'内置片库'/digest[:16]/target.name
    atomic(target,modified)
    if target.parent==library_home():atomic(marker,(digest+'\n').encode('ascii'))
    return target

@lru_cache(maxsize=1)
def manual_numbers():
    """Match the offline gallery's manual order (mainSubject, firstPosition, ID)."""
    html=SITE.read_bytes()
    start=html.index(b'id="store">')+len(b'id="store">')
    store=json.loads(html[start:html.index(b'</script>',start)])
    subject={c['id']:c['subject'] for c in store['clips']}
    positions={cid:index for index,cid in enumerate(store['order'])}
    subjects={name:index for index,name in enumerate(store['subjects'])}
    lead={cid:r['lead'] for r in store['programme'] for cid in r['members']}
    def order(m):
        variants=[c['id'] for c in m['examples'] if c['id'] in subject]
        main=subject[variants[0]] if variants else m['group']
        first=min((positions[k] for k in variants if subject[k]==main),default=100000)
        return subjects.get(main,-1),first,m['id']
    return {str(i).zfill(2):(m['id'],lead[m['examples'][0]['id']] if m['examples'] else m['id'])
            for i,m in enumerate(sorted(store['styles'],key=order),1)}



def reference_movie(clip_id):
    """Extract only this reference from the teacher package. Never execute gallery JavaScript."""
    if not re.fullmatch('[a-z0-9-]+',clip_id):
        raise ValueError('内置样片编号无效。')
    html=SITE.read_bytes()
    start=html.index(b'id="store">')+len(b'id="store">')
    meta=next((c for c in json.loads(html[start:html.index(b'</script>',start)])['clips']
               if c['id']==clip_id),None)
    if not meta:raise ValueError('样片目录缺少 '+clip_id)
    def sources():
        yield html,b'"'
        for name in re.findall(rb'<script src="(media-[0-9]+\.js)"></script>',html):
            path=SITE.parent/name.decode('ascii')
            if path.is_file():yield path.read_bytes(),b'\\"'
    for raw,quote in sources():
        tag=b'id='+quote+b'film-'+clip_id.encode('ascii')+quote+b'>'
        pos=raw.find(tag)
        if pos<0:continue
        pos+=len(tag)
        end=raw.find(b'</script>',pos)
        if end<0:raise ValueError('样片数据不完整。')
        video=base64.b64decode(raw[pos:end].strip(),validate=True)
        if len(video)<12 or video[4:8]!=b'ftyp':raise ValueError('样片格式异常。')
        root=resource_home()
        out=root/'样片参考'/(clip_id+'-'+hashlib.sha256(video).hexdigest()[:12]+'.mp4')
        if not out.resolve().is_relative_to(root.resolve()):raise ValueError('样片路径无效。')
        atomic(out,video)
        return dict(id=clip_id,file=str(out),seconds=meta['dur'],excerpt=meta['excerpt'],
                    voiced=meta['voiced'],source='内置样片馆')
    raise ValueError('未找到 '+clip_id+' 的影片，请检查教师包内的 media 分片。')



def supply_previews(folder):
    data=folder/'工作台/data'
    raw=gallery_bytes()
    fingerprint=hashlib.sha256(raw).hexdigest()
    manifest=data/'embedded.json'
    if manifest.exists():
        try:
            saved=json.loads(manifest.read_text(encoding='utf8'))
            if saved.get('sha256')==fingerprint and all((data/'films'/(c['id']+'.mp4')).is_file() and (data/'posters'/(c['id']+'.jpg')).is_file() for c in saved['clips']):return
        except (OSError,ValueError,KeyError,TypeError):pass
    start=raw.index(b'id="store">')+len(b'id="store">')
    clips=json.loads(raw[start:raw.index(b'</script>',start)])['clips']
    entries=[]
    for c in clips:
        if not re.fullmatch('[a-z0-9-]+',c['id']):raise ValueError('内置样片编号无效。')
        key='built-'+c['id']
        tag=('id="film-'+c['id']+'">').encode()
        start=raw.index(tag)+len(tag)
        stream=raw[start:raw.index(b'</script>',start)]
        atomic(data/'films'/(key+'.mp4'),base64.b64decode(stream,validate=True))
        atomic(data/'posters'/(key+'.jpg'),base64.b64decode(c['poster'].split(',',1)[1],validate=True))
        entries.append(dict(id=key,styleId=c['sid'],subject=c['subject'],title=c['title'],duration=c['dur'],width=c['width'],height=c['height'],fresh=c['fresh']))
    atomic(manifest,json.dumps(dict(sha256=fingerprint,clips=entries),ensure_ascii=False).encode('utf8'))
def deploy():
    if not ENGINE.is_file():raise FileNotFoundError('缺少制作引擎。仍可直接打开 assets/课影工坊.html 看片。')
    digest=hashlib.sha256(ENGINE.read_bytes()).hexdigest()[:16]
    root=resource_home()/'编辑器'/digest/'课影工坊'
    root.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(ENGINE) as z:
        for item in z.infolist():
            name=item.filename
            if item.is_dir():continue
            dest=(root/name).resolve()
            if not dest.is_relative_to(root.resolve()) or not name.startswith(('工作台/','multisubject-lesson-video/')):raise ValueError('制作组件路径有误。')
            # No archive content is written to teachers' lesson folders or their drafts.
            if dest.name=='files.json' and dest.exists():continue
            atomic(dest,z.read(item))
    supply_previews(root)
    return root/'工作台/driver.py'
def gallery(argv):
    parser=argparse.ArgumentParser()
    parser.add_argument('command',nargs='?',default='open',choices=['open','gallery','install','local'])
    for k in ('topic','subject','grade','style','clip'):parser.add_argument('--'+k,default='')
    parser.add_argument('--no-browser',action='store_true')
    parser.add_argument('--panel',choices=['lab','device'])
    parser.add_argument('--portable',action='store_true')
    parser.add_argument('--demo',choices=['paper'],help='直接打开纸飞机换题对照和两套可编辑课件。')
    parser.add_argument('--coze',action='store_true')
    args=parser.parse_args(argv)
    if args.demo and (args.clip or args.style):parser.error('换题实测和按片名选课请分开打开。')
    if args.clip or args.style:
        expectation='00' if args.clip=='00' else ''
        from specialists import choose
        if args.clip and args.clip!='00':
            row,style,film=choose(args.clip)
            if not film:raise ValueError('这个讲法还没有独立样片，可使用 --style 预览讲法。')
            args.clip=film['id']
            expectation=style['id']
        if args.style:
            row,item,film=choose(args.style)
            if expectation and expectation!=(item['id'] if item else '00'):parser.error('讲法编号和片名不匹配，请单独指定其中一项。')
            if item:
                if not args.clip and args.style.strip().lower() not in (item['id'],item['name'].lower()) and film:
                    args.clip=film['id']
                args.style=item['id']
            else:args.style='';args.clip='00'
    doc=coze_gallery() if args.coze else install()
    proj=None if args.panel or args.portable or args.coze or args.command=='install' else project()
    if proj and (proj/'本机片库.html').is_file() and (proj.parent/'素材库').is_dir():
        doc=proj/'本机片库.html'
    params={key:getattr(args,key) for key in ('topic','subject','grade','style','clip') if getattr(args,key)}
    if args.demo:params['demo']=args.demo
    if args.command=='local' and proj:params['view']='refs'
    if args.panel:params['panel']=args.panel
    dest=doc.resolve().as_uri()+('#'+urlencode(params) if params else '')
    print(dest,flush=True)
    if args.command=='install' or args.no_browser:return
    if os.name=='nt' and not params:
        try:os.startfile(str(doc.resolve()));return
        except OSError:pass
    # Use a browser for fragment prefill, since a file path cannot carry a hash.
    if os.name=='nt':
        for key in ('ProgramFiles(x86)','ProgramFiles','LOCALAPPDATA'):
            loc=os.environ.get(key)
            if not loc:continue
            for app in ['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe']:
                exe=Path(loc)/app
                if exe.is_file():
                    subprocess.Popen([str(exe),dest],stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                                     close_fds=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
                    return
    if not webbrowser.open(dest):print('无法自动弹出浏览器，请打开 '+str(doc),file=sys.stderr)

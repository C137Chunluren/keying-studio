"""Local adapters for authored scene families. Teachers give natural language to the assistant.
Requests are data. Only specified, bundled scripts are launched. No package downloads."""
from __future__ import annotations
import json,os,re,shutil,sys,subprocess,argparse,hashlib,math
from pathlib import Path as P
from specialists import choose,materialize,read
from teacher_site import SKILL,atomic,data_home,resource_home

def output(data):
    print(json.dumps(data,ensure_ascii=False,indent=2))
def cues(argv):
    ap=argparse.ArgumentParser(description='按独立片名或案例编号查阅无声片的对白、拟音和音乐时间表。')
    ap.add_argument('--clip',required=True)
    ap.add_argument('--case',default='')
    ap.add_argument('--out',type=P)
    ap.add_argument('--film',type=P,help='可选。与完整原始无声片比对，防止时间表配错片。')
    a=ap.parse_args(argv)
    entry=choose(a.clip,a.case)[-1]
    book=read('soundbook.json')['films']
    if not entry or entry['id'] not in book:raise ValueError('这份时间表仅对应本轮无声正片。请给无声样片编号或片名。')
    data=book[entry['id']]
    if a.film:
        h=hashlib.sha256()
        with a.film.open('rb') as f:
            for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
        if h.hexdigest()!=data['sha256']:raise ValueError('影片与完整样片不一致。节选或改编后必须重对时码。')
    if a.out:
        if a.out.exists() or a.out.suffix.lower()!='.json':raise ValueError('请使用尚未存在的 JSON 文件路径。')
        atomic(a.out,json.dumps(data,ensure_ascii=False,indent=2).encode('utf8'))
        print(a.out.resolve())
    else:output(data)
    return 0

def environment():
    config=SKILL/'scripts'/'av.local.json'
    env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1','PYTHONIOENCODING':'utf-8','PYTHONUTF8':'1'}
    if config.is_file():
        raw=json.loads(config.read_text(encoding='utf-8-sig'))
        for to,choices in [('KY_PYTHON',['python','mediaPython']),('FFMPEG',['ffmpeg']),('KY_BIN',['bin']),('KY_NODE',['node'])]:
            for k in choices:
                q=raw.get(k)
                if isinstance(q,str) and P(q).is_absolute() and P(q).exists():env.setdefault(to,q);break
    paths_cfg=data_home()/'制作环境.json'
    if not paths_cfg.is_file():paths_cfg=resource_home()/'制作环境.json'
    if paths_cfg.is_file():
        extra=json.loads(paths_cfg.read_text(encoding='utf-8-sig'))
        if not isinstance(extra,dict):raise ValueError('本机制作环境应是 JSON 对象。')
        for var in ('KY_RESERVE_C_GIB','KY_RESERVE_D_GIB'):
            if var in extra:
                value=float(extra[var])
                if math.isfinite(value) and value>=0.75:env.setdefault(var,str(value))
        for var in ['KY_BIN','KY_CV_DIR','KY_SKIA_LIB','KY_GL_LIB','NODE_PATH','KY_PYTHON','KY_NODE','FFMPEG']:
            q=extra.get(var)
            if isinstance(q,str) and P(q).is_absolute() and (P(q).is_file() if var in ['KY_PYTHON','KY_NODE','FFMPEG'] else P(q).is_dir()):
                env.setdefault(var,q)
    cache=P.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/node'
    installed=cache/'node_modules'
    python=env.get('KY_PYTHON') or sys.executable
    node=env.get('KY_NODE') or shutil.which('node') or str(cache/'bin'/('node.exe' if os.name=='nt' else 'node'))
    if installed.is_dir():env.setdefault('NODE_PATH',str(installed))
    paths=[env.get('KY_BIN'),str(P(python).resolve().parents[1]/'bin'),str(P(python).resolve().parent.parent.parent/'bin')]
    if env.get('FFMPEG'):paths.insert(0,str(P(env['FFMPEG']).parent))
    env['PATH']=os.pathsep.join([*(p for p in paths if p and P(p).is_dir()),env.get('PATH','')])
    ff=shutil.which('ffmpeg',path=env['PATH'])
    if ff:
        for name in ['FFMPEG','FFMPEG_BINARY']:env.setdefault(name,ff)
        for name in ['KY_BIN','KY_FFMPEG_BIN']:env.setdefault(name,str(P(ff).parent))
    dirs=[env.get(x) for x in ('KY_SKIA_LIB','KY_CV_DIR','KY_GL_LIB','PYTHONPATH') if env.get(x)]
    if dirs:env['PYTHONPATH']=os.pathsep.join(dirs)
    return env,python,node

def render(argv):
    ap=argparse.ArgumentParser(description='按已编导的场景复拍。没有输出路径时只说明可用材料。')
    pick=ap.add_mutually_exclusive_group(required=True)
    pick.add_argument('--style')
    pick.add_argument('--clip')
    ap.add_argument('--case',default='')
    ap.add_argument('--out',type=P,help='尚不存在的输出目录。')
    ap.add_argument('--brief',default='',help='场景支持的自然语言变量。')
    ap.add_argument('--values',nargs='+',default=[])
    ap.add_argument('--file',type=P,help='本课已检查的 JSON 计划或网格。')
    ap.add_argument('--seconds',nargs=2,type=float,help='原始时轴起点和终点。')
    ap.add_argument('--proof',action='store_true',help='限有专门排演模式的场景，不自动降级。')
    ap.add_argument('--new',action='store_true',help='en-06 新建绘画寓言工程，保留可编辑的时轴。')
    ap.add_argument('--picture',type=P,help='en-06 已创作的无字画面。')
    ap.add_argument('--mix',type=P,help='en-06 与画面等长的完整混音。')
    a=ap.parse_args(argv)
    case=a.case or ('D' if a.style in ('code-04','火柴人对战代码') and not a.values and not a.brief and not a.file else '')
    row,item,ex=choose(a.style or a.clip,case)
    if not item:raise ValueError('教师声音请用 route --type 00。')
    key=item['id'];g=row['id']
    if a.new or a.picture or a.mix:
        if key!='en-06':raise ValueError('--new、--picture 和 --mix 仅用于英语绘画寓言 en-06。')
        if not a.out:raise ValueError('请用 --out 指定全新目录。')
    if not a.out:
        info={k:item.get(k) for k in ['id','name','availability','examples','making','variables','requires','guideSection']}
        info.update(mode='replay',note='这里列出的是已有课例的复拍范围。新课用 route --style 加 --topic 设计，再按本题制作独立场景。')
        output(info)
        return 0
    if not ex:raise ValueError('当前只有讲法。先按本课内容编导，不会调用其他风格代替。')
    cut=ex['variant'];where=a.out.expanduser().resolve()
    if where.exists() or where.is_relative_to(SKILL) or any(where.is_relative_to((p/'专项技能').resolve()) for p in [data_home(),resource_home()]):raise ValueError('请指定技能之外的全新输出目录。')
    if len(a.brief)>1500 or '\0' in a.brief or a.brief.startswith('-'):raise ValueError('请给出短的场景内容，不使用命令行参数作为课题。')
    if any(not re.fullmatch(r'[a-zA-Z0-9]+(?:\.[0-9]+)?',x) for x in a.values):raise ValueError('变量只接收指定的数字或枚举值。')
    if a.seconds and (not (0<=a.seconds[0]<a.seconds[1]) or not all(map(math.isfinite,a.seconds))):raise ValueError('请核对片段起讫秒数。')
    if a.file:
        a.file=a.file.expanduser().resolve()
        if not a.file.is_file() or a.file.suffix.lower()!='.json' or a.file.stat().st_size>4*1024*1024:raise ValueError('输入应为本课的小型 JSON 计划。')
        if not isinstance(json.loads(a.file.read_text(encoding='utf-8-sig')),dict):raise ValueError('计划应为单个 JSON 对象。')
    if a.proof and a.seconds:raise ValueError('校验计划和试拍片段请选择一项。')
    kit=materialize(row,read('specialists.json'))
    home=P(kit['guide']).parent
    src=home/'scripts'
    assets=home/'assets'
    env,py,node=environment()
    queues=SKILL/'scripts'/'queue'
    if os.environ.get('KY_SILENT_SLOT'):raise ValueError('入口会自动排队，请直接执行，无需套用第二次调度脚本。')
    if env.get('KY_QUEUE_ROOT'):queues=P(env['KY_QUEUE_ROOT']).resolve()
    def run(args,gpu=False):
        runner=queues/('GPU.py' if gpu else 'CPU.py')
        if gpu and os.name!='nt':raise ValueError('该三维试制入口已在 Windows 验证。当前需适配本机 OpenGL 运行环境。')
        if not runner.is_file():raise FileNotFoundError(runner)
        if g in ('01','03','09'):
            if g in ('03','09') and (not re.fullmatch(r'[\w-]{1,60}',where.name) or where.name.startswith('-')):
                raise ValueError('逻辑或拓扑课例请用 1 至 60 位文字、数字、连字符或下划线命名末级目录，首字请用文字或数字。')
            args=[((('./' if g=='01' else '')+where.name) if v==where else v) for v in args]
        cmd=[str(v) for v in (py,'-B','-X','utf8',runner,g,*args)]
        proc=subprocess.run(cmd,env=env,cwd=where.parent,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0),stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
        status=proc.returncode
        if proc.stdout:print(proc.stdout.decode('utf-8','replace')[-3600:],file=sys.stderr,flush=True)
        if status==75:raise ValueError('资源暂忙，保留本次进度。检查磁盘、内存或图形负载后再执行。')
        if status:raise ValueError(f'{key} 在制作或脚本核对时停止，退出码 {status}。请检查上方具体原因。')
    def python(name,*args,gpu=False):
        q=(src/name).resolve()
        if not q.is_relative_to(src) or not q.is_file() or q.suffix!='.py':raise ValueError('找不到随包的场景脚本。')
        run([py,'-X','utf8','-B',q,*args],gpu)
    def allow(*opts):
        for n in ('brief','values','file','seconds','proof'):
            if getattr(a,n) and n not in opts:raise ValueError(f'{key} / {cut} 不支持 --{n}。请用 route 查看场景条件，或按题改编。')
    def vals(*default):
        data=a.values or default
        if len(data)!=len(default):raise ValueError(f'这个场景需要 {len(default)} 个变量。')
        return data
    def segment(flag='--clip'):return [flag,*a.seconds] if a.seconds else []
    where.parent.mkdir(exist_ok=True,parents=True)
    if cut=='classic' and key not in ('math-03','math-07','math-10'):
        raise ValueError('旧有声作品请读专项旧题说明。使用独立风格编号选择新版场景。')
    if key=='code-04':
        if cut in ('D','E'):
            allow('proof','seconds')
            choice='redirect' if cut=='D' else 'inspect'
            origin,limit=(0,1044) if cut=='D' else (366,705)
            if a.seconds:
                lo,hi=[round(t*30)+origin for t in a.seconds]
                if not origin<=lo<hi<=limit:raise ValueError('片段超出当前课例。秒数从该片开头算起。')
            else:lo,hi=origin,limit
            where.mkdir()
            if a.proof:
                picks=[95,273,393,473,557,621,688,753,850] if cut=='D' else [380,436,467,518,554,602,634,677,698]
                python('render_solo.py','--out',where/'排演','--choice',choice,'--width',384,'--picks',*picks)
                if not list(where.glob('排演*.jpg')):raise ValueError('未得到可复核的关键帧。')
            else:
                python('render_solo.py','--out',where/(ex['title']+'.mp4'),'--choice',choice,'--width',1280 if cut=='D' else 960,'--clip',lo,hi)
        elif cut=='C':
            allow('file','proof')
            python('signal_bfs.py',a.file or assets/'moon.json','--out',where,*(['--width',480,'--test'] if a.proof else []))
        else:
            allow('brief','values','proof')
            if a.brief and a.values:raise ValueError('代码故事只能指定一个输入来源。')
            initial='用 Python 让火柴人带小鸟穿过四个数 [3,1,4,2]，修正越界，执行循环后的开门指令。' if cut=='A' else '用 C++ 拍早餐店喜剧，四盘变五盘 [2,7,4,1,3]，每隔一盘翻倍，找出不等号的陷阱。'
            if a.values:
                required=4 if cut=='A' else 5
                if len(a.values)!=required or any(not re.fullmatch('[0-9]' if cut=='A' else '[1-9]',v) for v in a.values):
                    raise ValueError('请提供四个一位非负整数（A）或五个一位正整数（B）。')
                initial=re.sub(r'\[[0-9,]+\]','['+','.join(a.values)+']',initial)
            t=a.brief or initial
            if (cut=='A' and 'C++' in t.upper()) or (cut=='B' and 'python' in t.lower()):raise ValueError('输入语种与版本不一致。A 是 Python，B 是 C++。')
            python('story.py',t,'--out',where,*(['--plan-only'] if a.proof else []))
    elif g=='02':
        allow('file')
        f=a.file or home/'examples'/'v002'/key/(cut+'.json')
        if json.loads(f.read_text(encoding='utf-8-sig')).get('styleId')!=key:raise ValueError('画作计划与所选讲法不一致。')
        python('studio2.py',f,where/'课例.mp4')
    elif g=='05':
        if key=='code-02':
            lib=P(env.get('KY_GL_LIB',src))
            if cut=='A':
                allow('file')
                for part in range(5):python('gates.py','A',where,part,'--lib',lib,*(['--spec',a.file] if a.file else []),gpu=True)
                python('join05.py',where)
            else:
                allow('values')
                layout,seq=vals('straight','ABAB')
                for part in range(6):python('switches.py',where,layout,seq,part,'--lib',lib,gpu=True)
                python('switches.py',where,layout,seq,'join')
        elif key=='code-03' and cut=='B':
            allow('file','proof')
            python('silent.py','blocks','B',where,'--backend','cpu',*(['--spec',a.file] if a.file else []),*(['--preview'] if a.proof else []))
        else:
            allow('values','seconds','proof')
            name,*params={('code-01','A'):['memory',4,2,3],('code-01','B'):['dispatch','bubble'],('code-03','A'):['paper',7,4],
                    ('code-05','A'):['dial',52],('code-05','B'):['wheel',12,48]}[(key,cut)]
            python('take2.py',name,where,*vals(*params),'--backend','cpu',*segment(),*(['--thumb'] if a.proof else []))
    elif g=='06' and key=='en-06':
        allow('file','proof')
        fable=home/'fable'
        cli=[py,'-X','utf8','-B',fable/'scripts/fable.py']
        if a.new:
            if a.file or a.proof or a.picture or a.mix:
                raise ValueError('新建工程请单独使用 --new 和 --out。')
            run([*cli,'new',where])
            output(dict(style=key,stage='new',output=str(where),plan=str(where/'plan.json'),
                        guide=str(fable/'SKILL.md'),videos=[],
                        next='编排听力目标、初始猜测和结尾动作，创作原画与配音，按实录时间填写 plan.json。'))
            return 0
        if a.proof:
            if a.picture or a.mix:raise ValueError('--proof 只排字幕。交付成片时去掉 --proof。')
            plan=a.file or fable/'assets/cage.json'
            run([*cli,'titles',plan,where])
            output(dict(style=key,stage='titles',checkOnly=True,output=str(where),plan=str(plan),
                        sample=a.file is None,videos=[],next='核对字幕和动作时码。新课请用自己的时轴、无字画面和完整混音合成。'))
            return 0
        if not (a.file and a.picture and a.mix):
            raise ValueError('en-06 建项用 --new，排字幕用 --proof。合成新片须同时提供 --file 时轴、--picture 无字画面和 --mix 完整混音。')
        picture,mix=a.picture.expanduser().resolve(),a.mix.expanduser().resolve()
        if not picture.is_file() or not mix.is_file():raise ValueError('请检查本课无字画面和混音文件。')
        run([*cli,'finish',a.file,where,'--picture',picture,'--mix',mix])
    elif g=='06' and key=='en-01':
        allow('brief','proof')
        choices={'A':('迎新导览：音乐厅在左，访客去音乐厅','1.3,6,12.7,16.1,20.1,24.5'),
                 'B':('试飞汇报：金色2到7米，蓝色0到6米','1.3,6,12.7,16.1,20.1,24.5'),
                 'C':('戏剧排练：把椅子移到舞台左侧','1.2,3.7,5.3,7.9,9.6')}
        default,times=choices[cut]
        t=a.brief or default
        if not t.startswith(default[:4]):raise ValueError('场景不匹配。请检查课例编号和输入指令。')
        run([node,src/'paper.cjs','--brief',t,where,*(['proof',times] if a.proof else ['movie'])])
    elif g=='06' and key in ('en-02','en-03','en-04','en-05'):
        allow('brief','proof')
        # The renderer validates the selected scene before creating any files.
        env['KY_EXPECT_CASE']=cut
        run([node,home/'screen/scripts/play.cjs',key,a.brief or ex['brief'],where,'proof' if a.proof else 'movie'])
    elif g=='07':
        allow('values','seconds')
        num=int(key[-2:])
        name,default=read('bio-scenes.json')[key][cut];val=vals(default)[0]
        if not re.fullmatch(r'(0|[1-9][0-9]{0,6})',str(val)):raise ValueError('请核对场景整数。')
        if name=='leaf':
            if not 9<=int(val)<=16 or a.seconds and a.seconds[1]>24:raise ValueError('叶片层数范围 9 至 16，片段限 0 至 24 秒。')
            low,high=a.seconds or [0,24]
            for part in range(int(low//4),math.ceil(high/4)):python('leafcut.py',val,part,gpu=True)
        python('cinema.py',num,name,val,where,*segment())
    elif g=='08':
        allow('file','seconds')
        case={('sport-02','A'):'tag',('sport-02','B'):'switch',('sport-01','A'):'spin',('sport-01','B'):'step'}[(key,cut)]
        f=a.file or assets/'cases'/(case+'.json')
        python('frames.py',f,where,'--backend','cpu',*segment('--segment'))
    elif key in ('art-05','art-06'):
        allow('file','seconds','proof')
        f=a.file or assets/'v002'/(key[-1]+cut+'.json')
        python('revision.py',f,where,*segment('--seconds'),*(['--proof'] if a.proof else []))
    elif g=='04':
        allow('brief','seconds','proof')
        if not a.brief:raise ValueError('请传入本题已核对的 --brief。按 guideForMethod 转成场景能识别的题意，先用 --proof 验证分镜。')
        python(item['engineScript'],a.brief,'--out',where,*segment(),*(['--plan'] if a.proof else ['--bare']))
    elif key=='math-03':
        allow('values','proof','seconds')
        python('action.py','quarter','--multiplier',*vals(2),'--out',where,*(['--plan-only'] if a.proof else []),*(['--start',a.seconds[0],'--end',a.seconds[1]] if a.seconds else []))
    elif key in ('math-02','math-05','math-16'):
        allow('brief','proof','seconds')
        brief={
            'math-02':('讲讲帕斯卡信里的分配难题。先得三分，甲二比一领先时比赛中断，每局独立且双方机会相同，十二枚奖金按比分分公平吗？','还是先得三分，现在甲二比一领先，十六枚奖金。每局抛两枚独立的公平硬币，只有两枚都正面才算甲赢，各局独立。领先的甲至少能分一半吗？'),
            'math-05':('拍一条大数定律的时间线。罐里两金两蓝，独立有放回地抽一万次。为什么金球频率看起来越来越稳，误差会每次变小吗？种子1804。','换成三金两蓝，独立有放回地抽。用概率史讲讲频率更接近一半，估计就更准吗？种子1763，做三条一万次的轨迹。'),
            'math-16':('用两个空瓶对照，每轮放进十颗新球，一只拿最小号，另一只拿最大号。盯住七号，再用一盏交替的灯讲清极限集合。','改成左瓶每轮取最小偶数，右瓶取最小奇数，追踪七号和八号。再改成等概率抽取，最终能留下多少？')
        }[key][int(cut=='B')]
        python(item['engineScript'],a.brief or brief,'--out',where,*segment(),*(['--plan'] if a.proof else ['--bare']))
    elif key=='math-07' and cut in ('A','B'):
        allow('brief','proof','seconds')
        t=a.brief or ('用潮汐站讲量词顺序，两张凭证都亮灯为何不能通行' if cut=='A' else '挂急修钳的车只免浪印，能不能借给后车')
        if cut=='A' and re.search(r'免验|免浪|免锚|急修钳|豁免',t):raise ValueError('逐车豁免请选 math-07-b。')
        if cut=='B' and not re.search(r'钳|豁免|免验|免浪|免锚|车队',t):raise ValueError('请先明确逐车条件和急修钳的例外，量词题用 math-07。')
        python('studio/tide.py',t,'--out',where,*segment(),*(['--plan'] if a.proof else ['--bare']),gpu=not a.proof)
    elif key=='math-07':
        allow('file','proof')
        python('mystery.py','--case',a.file or assets/'xor.json','--mode','plan' if a.proof else 'film','--out',where,gpu=not a.proof)
    elif key=='math-10':
        allow('values','proof')
        python('lesson.py','--lesson',*vals('cup'),'--out',where,*([] if a.proof else ['--video','--deep']),gpu=not a.proof)
    else:raise ValueError('请读所选专项的编导说明，为本题设计新场景。')
    if not where.is_dir():raise ValueError('未得到输出目录。')
    files=[x for x in where.rglob('*.mp4') if not re.match('part[0-9]',x.name)]
    if not files and not a.proof:raise ValueError('程序没有输出 MP4。请检查分镜与运行环境。')
    output({'mode':'replay','style':key,'case':cut,'checkOnly':a.proof,'output':str(where),'videos':[str(x) for x in files],'next':'核对新题、取景与画面。按成片时码处理讲稿、拟音和可编辑课件。'})
    return 0

"""Resolve teacher choices without starting the studio, downloading or executing code."""
import argparse, hashlib, json, os, re, zipfile
from pathlib import Path
import teaching
from teacher_site import SKILL, resource_home, atomic
OPEN_CHOICE='您想选哪一种视频类型？可以直接说编号、片名，或者让我按教学内容来推荐。'
FREEDOM='你也可以只说一个知识点，描述一个问题，或者把教材中的一段内容给我，我来设计。今天还没想好教什么，我也可以推荐三个选题。'

def read(name):
    return json.loads((SKILL/'references'/name).read_text(encoding='utf-8-sig'))

def select(catalog, token):
    s=token.lower().strip().strip('《》').strip()
    if re.fullmatch(r'\d{1,2}',s):s=s.zfill(2)
    if not s:raise ValueError('请提供一种类型，或用 route --list 浏览。')
    exact=[x for x in catalog if s in [x[k].lower() for k in ('id','sid','slug','name','tech','title')]+x['methods']]
    matches=exact or [x for x in catalog if s in (' '.join([x['name'],x['tech'],x['title']])).lower()]
    if len(matches)!=1:raise ValueError('未能唯一匹配类型。用 route --list 查看全表，或给出 00 至 10 的编号。')
    return matches[0]

def materialize(row,manifest):
    item=manifest['specialists'][row['id']]
    name=item['skill']
    if name!=row['slug'] or not re.fullmatch('ky-[a-z-]+',name):raise ValueError('专项编号与清单不符。')
    pack=SKILL/'assets/specialists.zip'
    digest=hashlib.sha256()
    with pack.open('rb') as data:
        for block in iter(lambda:data.read(1<<20),b''):digest.update(block)
    stamp=digest.hexdigest()
    if stamp!=manifest['sha256']:raise ValueError('专项包未通过完整性检查，请恢复完整的总 Skill。')
    root=resource_home()
    base=root/'专项技能'/stamp[:16]
    home=base/name
    prefix=name+'/'
    files={}
    with zipfile.ZipFile(pack) as z:
        for entry in z.infolist():
            k=entry.filename
            if not k.startswith(prefix) or entry.is_dir():continue
            dest=base/k
            if (':' in k or '\\' in k or any(p in ('','.','..') for p in k.split('/')) or dest in files or
                not dest.resolve().is_relative_to(home.resolve()) or not dest.resolve().is_relative_to(root.resolve())
                or entry.file_size>128*1024**2):
                raise ValueError('无效的专项文件路径。')
            files[dest]=entry
        if len(files)!=item['files'] or home/'SKILL.md' not in files:raise ValueError('专项包缺少必要文件。')
        for path,entry in files.items():atomic(path,z.read(entry))
    return {'id':row['id'],'name':row['name'],'guide':str(home/'SKILL.md'),**item}

def choose(token,case='',rows=None,methods=None):
    rows=rows or read('routes.json')
    methods=methods or read('methods.json')
    row,item,clip=teaching.get_choice(rows,methods,token,select)
    if item is None and row['id']!='00':
        item=next(i for i in methods if i['id']==row['sid'])
        clip=next((e for e in item['examples'] if e['id']==row['id']),{})
    if case:
        clip=next((x for x in (item or {}).get('examples',[]) if x['variant'].lower()==case.lower()),None)
        if not clip:raise ValueError('这种讲法没有指定版本的样片。请查看 --list 列出的实际案例。')
    return row,item,clip

def route(argv):
    ap=argparse.ArgumentParser(description='按片名或风格编号选讲法。只有明确选择后才展开相关专项。')
    pick=ap.add_mutually_exclusive_group()
    for name in ('type','style','clip'):pick.add_argument('--'+name)
    ap.add_argument('--case',default='')
    ap.add_argument('--list',action='store_true')
    ap.add_argument('--topic',default='')
    ap.add_argument('--subject',default='')
    ap.add_argument('--grade',default='')
    ap.add_argument('--voice',action='store_true')
    ap.add_argument('--describe',action='store_true',help='只读清单，不展开脚本。')
    args=ap.parse_args(argv)
    args.choice=args.clip or args.style or args.type
    if args.style in ('code-04','火柴人对战代码') and not args.case:args.case='D'
    rows=read('routes.json');methods=read('methods.json')
    result=dict(question=OPEN_CHOICE,invitation=FREEDOM,grade=args.grade or '大学本科')
    if args.choice:
        row,item,clip=choose(args.choice,args.case,rows,methods)
        manifest=read('specialists.json')
        load=lambda r:manifest['specialists'][r['id']] if args.describe else materialize(r,manifest)
        result.update(selected=row['id'],title=row['title'],method=item['id'] if item else row['sid'],
            example=row['example'],ideas=row['topics'],question=row['ask'],specialist=load(row))
        if item:
            result.update(teaching.enrich(item,clip or {}))
            result['clip']=(clip or {}).get('id','')
            result['variant']=(clip or {}).get('variant','')
            if args.topic:
                result.update(teaching.topic_guide(item,args.topic))
            guide=result['specialist'].get('guide')
            if guide:
                root=Path(guide).parent
                filename=item.get('guideSection')
                if result['clip'] in ('code-04-d','code-04-e'):filename='references/selfrescue.md'
                if filename and (root/filename).is_file():result['guideForMethod']=str(root/filename)
            if not clip:result['note']='当前方法只有讲法。相关片只展示同组制作思路，新内容需另行编导。'
        if args.voice and row['id']!='00':result['voice']=load(select(rows,'00'))
    elif args.case:raise ValueError('--case 同时需要选定 --style、--clip 或 --type。')
    else:
        if args.list or not (args.topic or args.subject):
            result['types']=[dict(id=x['id'],name=x['name'],title=x['title'],methods=x['methods']) for x in rows]
        if args.list:
            result['methods']=[dict(id=x['id'],name=x['name'],group=x['route'],state=x['availability'],
              samples=[e['id']+' '+e['title'] for e in x['examples']]) for x in sorted(methods,key=lambda y:(y['route'],y['id']))]
        if args.topic or args.subject:
            picks=teaching.recommend(methods,args.topic,args.subject)
            result['suggestions']=[teaching.brief(i,args.topic or args.subject) for i in picks]
            if picks and teaching.wants_one_style(args.topic or args.subject):
                first=result['suggestions'][0]
                result['question']=first.get('question') or picks[0].get('ask') or first['why']
                result['invitation']='可以直接说「就用这个」，我会沿用刚才的课题制作。'
            if not picks:result['note']='没有直接命中的样片。按老师要学生判断的动作另选跨学科讲法，不强推不相关的课程。'
        else:
            result['ideas']=[dict(style=x['id'],topic=x['topics'][0],shot=x['method']) for key in ('code-04','art-01','bio-09') for x in methods if x['id']==key]
    print(json.dumps(result,ensure_ascii=False,indent=2))
    return 0

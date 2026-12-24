"""Resolve teacher choices without starting the studio, downloading or executing code."""
import argparse, hashlib, json, os, re, zipfile
from pathlib import Path
import teaching
from teacher_site import SKILL, resource_home, atomic, reference_movie, manual_numbers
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

def reference_clip(item,clip,choice,raw,explicit=False):
    """A family choice uses the manual lead. Preserve named variants and literal film identifiers."""
    if explicit or not clip or teaching.norm(choice) not in (item['id'],teaching.norm(item['name'])):
        return clip
    if (any(teaching.norm(c['title']) in teaching.norm(raw) for c in item['examples'])
            or re.search(r'样片编号|影片编号|片号|原片编号|[0-9][ _‐‑–—-]*a(?![a-z])',teaching.norm(raw))):
        return clip
    lead=next((ref for key,ref in manual_numbers().values() if key==item['id']),None)
    return next((e for e in item['examples'] if e['id']==lead),clip)

def clarify(err,request):
    print(json.dumps(dict(mode='clarify',request=request,question=str(err),choices=err.choices),
                     ensure_ascii=False,indent=2))
    return 0

def route(argv):
    ap=argparse.ArgumentParser(description='按片名或风格编号选讲法。只有明确选择后才展开相关专项。')
    pick=ap.add_mutually_exclusive_group()
    for name in ('type','style','clip'):pick.add_argument('--'+name)
    pick.add_argument('--request',help='含样片名或编号的老师原话。纯选风格可用 --topic 接续前文的题目。')
    ap.add_argument('--case',default='')
    ap.add_argument('--list',action='store_true')
    ap.add_argument('--topic',default='',help='指定讲法时填本课的新需求。片名只作风格参考。')
    ap.add_argument('--subject',default='')
    ap.add_argument('--grade',default='')
    ap.add_argument('--voice',action='store_true')
    ap.add_argument('--describe',action='store_true',help='只读清单，不展开脚本。')
    args=ap.parse_args(argv)
    args.topic=args.topic.strip()
    args.choice=args.clip or args.style or args.type
    rows=read('routes.json');methods=read('methods.json')
    result=dict(question=OPEN_CHOICE,invitation=FREEDOM,grade=args.grade or '大学本科')
    if args.request is not None:
        try:key,only=teaching.resolve_request(methods,args.request)
        except teaching.NumberConflict as err:return clarify(err,args.request)
        if key=='00':args.type=key
        else:args.style=key
        args.choice=key
        if not only and not args.topic:args.topic=args.request.strip()
        if only and not args.topic:args.describe=True
    if args.choice:
        args.choice=teaching.style_key(args.choice)
        row,item,clip=choose(args.choice,args.case,rows,methods)
        manifest=read('specialists.json')
        load=lambda r:manifest['specialists'][r['id']] if args.describe else materialize(r,manifest)
        # Resolve the selected style before enriching a replay. Enrichment
        # would otherwise overwrite the teacher's new topic with a sample.
        named_type=args.type and not args.choice.isdigit() and item and any(args.choice in
            (teaching.norm(c['title']),teaching.norm(c['id'])) for c in item.get('examples',[]))
        if item and (args.topic or ((args.style or named_type) and not args.case)):
            is_reference=bool(args.request or args.clip or args.case or named_type or (args.style and
                              teaching.norm(args.style)!=item['id']))
            result=teaching.design(item,args.topic,visual_reference=is_reference)
            if args.request is not None:result['request']=args.request
            result.update(grade=args.grade or '大学本科',selected=row['id'],specialist=load(row),
                          guideForMethod=str(SKILL/'references'/'original.md'))
            if clip:
                chosen=reference_clip(item,clip,args.choice,args.request or args.style or '',args.clip or args.case)
                if chosen!=clip:
                    result['selectionNote']='按手册选用主片。指定具体样片可用片名、样片编号或版本字母。'
                clip=chosen
                result['reference']={'id':clip['id'],'variant':clip['variant']}
            if not clip:result['referenceWarning']='本讲法没有独立影片。按讲法创作，同组其他示范不代替所选样片。'
            if result['mode']=='original' and not args.describe:
                # Look up an exact sample in the shipped pack, even if the project directory is empty.
                if clip:
                    ref=result.get('reference',{}).get('id',clip['id'])
                    try:result['referenceMedia']=reference_movie(ref)
                    except (OSError,ValueError,KeyError) as err:
                        result['referenceWarning']='未能读取参考片。'+str(err)
                code=item['id']
                root=Path(result['specialist']['guide']).parent
                guide=root/'references'/'original.md'
                if not guide.is_file():raise ValueError('请从同版本教师包恢复新作指南。')
                result['craftGuide']=str(guide)
                result['resourceUse']='查阅本讲法的画笔、几何或表演源码。先隔离旧主程序与场景，不直接执行旧题。'
                result['resources']=[str(root/f) for f in read('tools.json')[code]]
                if not all(Path(f).is_file() for f in result['resources']):
                    raise ValueError('专项工具索引与教师包不一致，请恢复同版本专项包。')
                if code=='en-02':
                    result['drawingSource'],result['projectGuide'],result['frameExporter']=result['resources']
                    result['projectSource']=str(Path(result['drawingSource']).parent)
                    result['resourceUse']='阅读 projectGuide，复制 projectSource 整个目录到本课新目录。用 stage.ts 或等效三维引擎重建场景和动作。馆藏沿用旧投影，只参考手绘和表演。'
                elif re.fullmatch('en-0[3-5]',code) and row['slug']=='ky-english-acting':
                    source=Path(result['resources'][0])
                    if source.is_file():result['drawingSource']=str(source)
            if item['id']=='en-06' and not args.describe:
                result['projectGuide']=str(Path(result['specialist']['guide']).parent/item['guideSection'])
            if args.voice:result['voice']=load(select(rows,'00'))
            print(json.dumps(result,ensure_ascii=False,indent=2))
            return 0
        result.update(selected=row['id'],title=row['title'],method=item['id'] if item else row['sid'],
            example=row['example'],ideas=row['topics'],question=row['ask'],specialist=load(row))
        if item:
            result.update(teaching.enrich(item,clip or {}))
            result['clip']=(clip or {}).get('id','')
            result['variant']=(clip or {}).get('variant','')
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
            featured={m['id'] for m in methods if m['examples']}
            result['manual']=[dict(number=n,method=m,reference=c if m in featured else None)
                              for n,(m,c) in manual_numbers().items()]
            result['methods']=[dict(id=x['id'],name=x['name'],group=x['route'],state=x['availability'],
              samples=[e['id']+' '+e['title'] for e in x['examples']]) for x in sorted(methods,key=lambda y:(y['route'],y['id']))]
        if args.topic or args.subject:
            # Retain the recommendation response shape for previous --topic clients.
            explicit=None
            if re.search(r'画风|风格|样片编号|表演方式',args.topic) and not re.search('对比|比较|几种|[两二三四五]种|推荐',args.topic):
                try:explicit=teaching.resolve_request(methods,args.topic)
                except teaching.NumberConflict as err:return clarify(err,args.topic)
                except ValueError:
                    if re.search(r'《|「|样片编号|不要用|不想用|排除',args.topic) or teaching._STYLE_ID.search(teaching.norm(args.topic)):
                        raise
            if explicit and explicit[0]!='00':
                key,only=explicit
                row,item,clip=choose(key,rows=rows,methods=methods)
                clip=reference_clip(item,clip,key,args.topic)
                picks=[item]
                suggestion=teaching.design(item,'' if only else args.topic,visual_reference=True)
                suggestion.update(selected=row['id'],request=args.topic,why=suggestion['lessonMethod'],sample=[])
                if clip:suggestion['reference']={'id':clip['id'],'variant':clip['variant']}
                result['suggestions']=[suggestion]
            else:
                picks=teaching.recommend(methods,args.topic,args.subject)
                result['suggestions']=[teaching.proposal(i,args.topic or args.subject) for i in picks]
            if picks and result['suggestions'][0].get('mode')=='style':
                result['question']=result['suggestions'][0]['question']
                result['invitation']='沿用已有内容。还没定题时，可以推荐不同的故事。'
            elif len(picks)==1 and result['suggestions'][0].get('reference'):
                result.pop('question',None)
                result.pop('invitation',None)
            elif picks and teaching.wants_one_style(args.topic or args.subject):
                first=result['suggestions'][0]
                if first.get('mode')=='original':
                    result.pop('question',None)
                else:
                    result['question']=first.get('question') or picks[0].get('ask') or first['why']
                result['invitation']='可以直接说「就用这个」，我会沿用刚才的课题制作。'
            if not picks:
                result.update(topic=args.topic,decision='按本题判断',
                              note='目录没有可靠命中。根据老师要看清的变化，从讲法中选择能表现该变化的一种，说明理由。已有课题直接沿用。')
                result['candidates']=[dict(method=m['id'],name=m['name'],fit=m['fit']) for m in methods
                                      if m['id'] not in teaching.dimensions(teaching.norm(args.topic))[2]]
                result.pop('question',None)
        else:
            result['ideas']=[dict(style=x['id'],topic=x['topics'][0],shot=x['method']) for key in ('code-04','art-01','bio-09') for x in methods if x['id']==key]
    print(json.dumps(result,ensure_ascii=False,indent=2))
    return 0

"""Resolve visible style and title choices to the correct teaching method, using local files only."""
from __future__ import annotations
import unicodedata,re,json
from pathlib import Path

# One source for recommendations, teacher requests and production. Never use
# the old film's lesson, props or marking scheme as the default for a new one.
STYLE_CRAFT=json.loads((Path(__file__).resolve().parents[1]/'references/craft.json').read_text(encoding='utf8'))

def title_key(text):
    return norm(text).rstrip('?!。').rstrip()

def title_index(clips):
    # Admit a shortened title only when it still identifies a single film.
    exact={norm(e['title']):e['id'] for e in clips}
    aliases={}
    for label,code in exact.items():
        short=title_key(label)
        if short:aliases.setdefault(short,set()).add(code)
    return {**{k:next(iter(ids)) for k,ids in aliases.items() if len(ids)==1},**exact}

def norm(t):
    return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',str(t)).strip(' \n\t《》「」').lower().replace('’', "'")).strip()
# Short numbers refer to catalogue entries. Keep the discipline and variant on full codes.
_STYLE_ID = re.compile(r'(?<![a-z0-9])(math|code|art|gallery|bio|en|sport)[ _‐‑–—-]*(\d{1,2})(?:[ _‐‑–—-]*([a-z]))?(?![a-z0-9_-])')
class NumberConflict(ValueError):
    """A bare number may mean the manual ordinal or the classic group example."""
    def __init__(self,number,classic,manual):
        self.choices=[{'scope':s,'id':key,'name':name}
                      for s,(key,name) in (('专项',classic),('风格手册',manual))]
        super().__init__(f'{number} 指专项的《{classic[1]}》，还是风格手册的「{manual[1]}」？')

def number_key(number, manual=False):
    if not manual and int(number)<=10:return number.zfill(2)
    from teacher_site import manual_numbers
    entry=manual_numbers().get(number.zfill(2))
    if not entry:raise ValueError('没有这个手册序号，请核对当前样片馆的编号或片名。')
    return entry[1]



def style_key(value):
    q=norm(value)
    m=_STYLE_ID.fullmatch(q)
    if m:
        return f'{m[1]}-{int(m[2]):02}'+('-'+m[3] if m[3] and m[3]!='a' else '')
    n=re.fullmatch(r'((?:风格)?手册|专项|经典示范)?(?:的)?\s*(?:编号|样片|第|#)?\s*(\d{1,2})\s*(?:号|号样片|项)?',q)
    return number_key(n[2],bool(n[1] and '手册' in n[1])) if n else q

def resolve_request(methods, text):
    """Resolve a spoken gallery selection. Do not select by tag scores or use a random fallback."""
    q=unicodedata.normalize('NFKC',text).lower().replace('’',"'").strip()
    items={m['id']:m for m in methods}
    clips={e['id']:e for m in methods for e in m['examples']}
    titles=title_index(clips.values())
    names={norm(m['name']):m['id'] for m in methods}
    hits=[]
    def add(a,b,key):
        if re.search(r'(?:不想用|不喜欢|不要|别用|不用|排除|避免)(?:再|用|选|做成|选用|采用|模仿|参考|\s|《|“|「)*$',q[:a]):
            raise ValueError('选择中有排除条件，请按肯定指定的片名或编号选取，未明确时先确认。')
        if key not in items and key not in clips and key!='00':
            raise ValueError('样片馆里没有编号 '+key+'，请核对编号或报片名。')
        hits.append((a,b,key))
    for m in _STYLE_ID.finditer(q):
        add(*m.span(),style_key(m[0]))
    named_clips=set()
    for label in sorted(titles.keys()|names.keys(),key=len,reverse=True):
        pos=q.find(label)
        if pos<0 or any(a<=pos and pos+len(label)<=b for a,b,_ in hits):continue
        # An ordinary word like 断点 in a new topic must not override a named reference.
        if not (norm(q)==label or re.search(r'(?:[《「“”"]|参考|模仿|照着|选|用|按)\s*$',q[:pos])
                or re.match(r'[》」”“"]?\s*(?:的|这种|这个|那种)?(?:画风|风格|画法|方式|讲法)',q[pos+len(label):])):
            continue
        add(pos,pos+len(label),titles.get(label,names.get(label)))
        if label in titles:named_clips.add(titles[label])
    # Only read free-standing selection numbers. Numbers in titles, codes or lesson content are data.
    for m in re.finditer(r'(?<![\da-z])(\d{1,2})(?![\da-z])',q):
        if any(a<=m.start()<b for a,b,_ in hits):continue
        before,after=q[:m.start()].strip(),q[m.end():].strip()
        ordinal=before.endswith('第') and after.startswith(('个','项','号'))
        if not ordinal and re.match(r'(?:秒|分钟|小时|帧|页|课|章|年|次|个|道|米|种|岁|题|[.分之])',after):continue
        scope=re.search(r'(手册|专项|经典示范|组别|分组)(?:的|第|里|编号|#|\s)*$',before)
        manual=bool(scope and scope[1]=='手册')
        group=bool(scope and scope[1]!='手册')
        if not (scope or ordinal or not before and not after or re.search(r'(?:编号|样片|#|选|选了|用|想做|风格|\bid)\s*$',before)
                or re.match(r'(?:号|项|的?风格|的?画风|这款|这种|这部)',after)):
            continue
        number=m[1].zfill(2)
        if group and int(number)>10:
            raise ValueError('专项编号为 00 到 10，请核对您指的是哪一种编号。')
        key=number_key(number,manual)
        if not scope and 1<=int(number)<=10:
            alternative=number_key(number,True)
            others={k for _,_,k in hits}
            if alternative in others:key=alternative
            elif number not in others and alternative!=number:
                label=clips[alternative]['title'] if alternative in clips else items[alternative]['name']
                raise NumberConflict(number,(number,clips[number]['title']),(alternative,label))
        add(*m.span(),key)
    if not hits:raise ValueError('没有识别到唯一的样片，请用片名或样片馆编号。')
    keys={k for _,_,k in hits}
    # A gallery copy may contain both the parent method and its specific example.
    if len(keys)>1:
        for item in methods:
            if item['id'] in keys-named_clips and any(e['id'] in keys-{item['id']} for e in item['examples']):
                keys.discard(item['id'])
    if len(keys)!=1:raise ValueError('选中了多个不同的样片，请确认主要参考哪部。')
    key=keys.pop()
    remainder=list(q)
    for a,b,_ in hits:remainder[a:b]=' '*(b-a)
    rest=re.sub(r"""[\s「」《》“”‘’"'。？！!?.,，、:;#〔〕()]""",'',''.join(remainder))
    # Keep constraints in the original request, but a duration or language alone is not a story.
    rest=re.sub(r'(?:[0-9一二三四五六七八九十两半]+(?:秒钟?|分钟)|无声|有声|双语字幕|中英字幕|英语对白|英文对白|不要旁白|不要字幕)','',rest)
    only=re.fullmatch(
        r'(?:请|帮我|给我|我|想要|想|要|做成|做|制作|拍|看中|喜欢|也|就|选择|选|用|按|照着|模仿|参考|'
        r'来|一部|一段|一个|这种|这个|这个样子|是|id|里|那种|这样的|感觉|一样|的|第|项|个|手册|专项|经典示范|组别|分组|样片馆|样片|编号|号|课影工坊|'
        r'风格|画风|画法|和|动作方式|表演方式|动画|短片|视频|吧|就行|了|款|版|这部|这款|讲法|主片|换题|加映|对照)+',rest)
    return key, bool(not rest or only)


def match(methods,key):
    key=style_key(key)
    if not key:return None
    for row in methods:
        if key==row['id']:return row
        if not key.isdigit() and any(key==norm(c['id']) for c in row.get('examples',[])):return row
    exact=[row for row in methods if key in [norm(t) for t in [row['name'],*row.get('aliases',[]),*[c['title'] for c in row.get('examples',[])]]]]
    if len(exact)==1:return exact[0]
    alias=title_index([c for row in methods for c in row['examples']]).get(key)
    if alias:
        return next(row for row in methods if any(e['id']==alias for e in row['examples']))
    return None
def token(q,t):
    if not t:return False
    if re.fullmatch(r'[a-z0-9 ]+',t):return bool(re.search(r'(?<![a-z0-9])'+re.escape(t)+r'(?![a-z0-9])',q))
    return t in q
def highlight(row,text):
    q=norm(text)
    cases=row.get('examples',[])
    for c in cases:
        if q==c['id'] or norm(c['title']) in q:return 500,c
    choices=[]
    for n,arr in enumerate(row.get('intent',[])):
        matches=[norm(t) for t in arr if token(q,norm(t))]
        if matches:
            # Long phrases, such as 选择排序, take priority over generic labels.
            points=61+9*max(min(6,len(s)) for s in matches)+min(2,len(matches))
            if row['id']=='en-01' and n==0:points-=35  # A subject label should not outrank a specific scene.
            if row['id']=='code-04' and n==2:points+=30
            if row['id']=='code-04' and n>=3:points+=55 if n==4 else 35
            if row['id']=='code-04' and n==1 and 'c++' in q:points+=26
            choices.append((points,n))
    if not choices:return 0,{}
    score,v=max(choices,key=lambda k:k[0])
    return score,next((c for c in cases if c['variant']==chr(65+v)),next(iter(cases),{}))
def dimensions(q):
    # Negative visual constraints must not become evidence for the excluded style.
    exclude=set()
    def remove_negative(m):
        exclude.add('en-03' if m[1] in ('二维','2d') else 'en-02')
        return ''
    q=re.sub(r'(?:不想要|不要|不需要|不用|别用|不做|别做|避免|排除)\s*(?:用|做成|做)?\s*(二维|2d|三维|3d|立体)',remove_negative,q)
    requested=set()
    if re.search('二维|2d',q):requested.add('en-03')
    if re.search('三维|3d|立体(?:英语|动画|短剧|纸片)',q):requested.add('en-02')
    # A related entry must not reintroduce an explicitly excluded dimension.
    if len(requested)==1:
        exclude.update({'en-03','en-02'}-requested)
    return q,requested,exclude

def rank(data,topic,subject=''):
    q,requested,exclude=dimensions(norm(topic))
    area=norm(subject)
    def score(row):
        if row['id'] in exclude:return -1000
        direct=norm(row['name']) in q or row['id'] in q
        # Medium words and single characters give false positives inside
        # personal names or unrelated disciplines. Prefer a complete concept.
        code=row['id']
        generic={'故事','动画','视频','短片','设计','时间','波','运动','循环','图','画','图片','变化','方向','手','光','实验','颜色'}
        words={norm(t) for t in row['tags'] if len(norm(t))>1 and norm(t) not in generic}
        hit=sum(min(6,len(w))*4 for w in words if token(q,w))
        specificity,_=highlight(row,q or area)
        signals=[w for w in STYLE_CRAFT[code]['signals'] if token(q,w)]
        concept=0 if not signals else 78+9*min(6,max(map(len,signals)))+min(4,len(signals))
        sc=(660 if direct else 0)+specificity+hit+concept+(26 if norm(row['course']) in q else 0)
        # A familiar prop is weak evidence for the lesson. Keep distinct
        # disciplines apart unless the teacher actually requests a crossover.
        language=re.search(r'英[语言文]|口语|句型|语法|强调句|翻译|english|[a-z]{3,} [a-z]{2,}',q+' '+area)
        if not direct and specificity<500:
            if code.startswith('en-') and not language and re.search('为什么|原理|机制|生物|物理',q) and not signals:
                sc=0
            if code=='en-05' and language and re.search(r'\b[a-z]{2,} (?:up|in|out|off|away|back|over|down|on)\b',q):
                sc+=120
            if code=='en-03' and re.search('童话|故事|剧情|小剧场|做.*动画|拍.*[只位名个]',q):
                sc+=10
            if code.startswith('sport-') and re.search('表面|形状|连通|拓扑|几何',q) and not signals:sc=0
            if code=='art-03' and re.search('颜色|色彩|冷暖|红|绿|蓝|金黄',q) and re.search('绘画|油画|画中|画里|画作|星空|作品|美术|艺术',q):sc+=115
            if code=='gallery-01' and re.search('人物|画中|画里',q) and re.search('讲|说|自述|独白',q):sc+=145
            if code=='math-09' and re.search('顺序|操作|先后',q) and re.search('洗牌|反转|对称|置换',q):sc+=80
        if any(norm(t) in q or (area and norm(t) in area) for t in row['subjects'] if t!='其他'):sc+=4
        if norm(row['group']) in q or area and norm(row['group']) in area:sc+=3
        if any(s['title'] and (norm(s['title']) in q or q==s['id']) for s in row.get('examples',[])):sc+=160
        if not direct:
            if code=='code-04' and re.search(r'c\+\+|python|编程|代码',q):sc+=9
            if code=='en-01' and re.search('英语|english|外语',q):sc+=10
            if code.startswith('en-') and code!='en-01' and specificity and re.search('英语|英文|外语|english',q+' '+area):sc+=35
            if code=='math-03' and re.search(r'c\+\+|python',q) and not re.search('公式|数学|矩阵|复数|旋转',q):sc-=18
            # A teacher may name a difficulty without naming a catalogue entry.
            if code=='math-08' and re.search('截面|截出|空间几何|三视图|异面直线|俯视|侧视|从[正侧]面看',q):sc+=42
            # Specific conversational actions outrank the generic 英语口语
            # subject match, but never an explicit clip, ID or method name.
            if re.search('英语|英文|口语|english',q+' '+area):
                if code in requested:sc+=330
                if code=='en-03' and re.search('语气|礼貌|接话|接住|寒暄|插话|委婉|二维|2d',q):sc+=225
                if code=='en-02' and re.search('指路|问路|方位|空间位置|立体|三维|3d',q):sc+=225
            if code=='math-06' and re.search('约瑟夫|环形|调度',q):sc+=18
            if code=='bio-09' and re.search('叶绿体|光合作用|类囊体',q):sc+=10
            if code=='code-03' and re.search('递归|字符串|类型转换',q):sc+=18
            if code=='code-01' and re.search('语法树|冒泡|编译|捕获|dom',q):sc+=12
            if '排序' in q and not re.search('种群|遗传|生物',q) and code in ('bio-05','code-01'):sc-=55
        return sc
    scores=sorted([(score(x),x) for x in data],key=lambda x:-x[0])
    if not q and not area:return []
    if scores[0][0]<=0:return []
    minimum=max(1,min(44,scores[0][0]*.38)) if q else 1
    return [r for s,r in scores if s>=minimum]
def wants_one_style(text):
    # Count the requested recommendations, not objects in the subject matter.
    q=norm(text).replace(' ','')
    one=r'[一1](?:种|个|款|套)'
    if re.search(r'(?:不要|别|不必|不限于|不止)(?:只|仅)?(?:推荐|给|选|挑)?(?:我)?'+one,q):
        return False
    style=r'(?:[^，。！？,.!?]{0,14}的)?(?:动画|视频|教学|讲解|呈现|表现|画面|制作){0,3}(?:风格|类型|讲法|形式|方式|方案)'
    request=r'(?:推荐|建议|挑选?|选择?|只要|想要|只给|给我|仅需)(?:我|给我)?'
    if re.search(r'(?:推荐|建议|选|挑|适合)(?:用|我用|给我)?哪(?:一)?(?:种|个|款)'+style,q) and not re.search(r'(?:多|几|[两二三四五2-9])(?:种|个|款)'+style,q):
        return True
    enough=r'(?:就(?:行|好|够|可以)|即可)'
    return bool(re.search(request+one+'(?:'+style+'|'+enough+'|[，。！？,.!?]|$)',q)
                or re.search(one+style+enough,q))
def named_style(item, text):
    """A named visual reference can be given without a class topic."""
    q=norm(text)
    if not re.search('画风|风格|画法|动作方式|表演方式',q):
        return None
    clips=item.get('examples',[])
    labels=title_index(clips)
    selected={code for label,code in labels.items() if label in q}
    matches=[c for c in clips if c['id'] in selected]
    if len(matches)!=1:
        return None
    return matches[0]

def only_style(item, text):
    clip=named_style(item,text)
    if not clip:
        return False
    # Accept a bare style selection. Never trim an actual lesson from the request.
    q=norm(text).replace(title_key(clip['title']),'',1)
    q=re.sub(r"""[\s「」《》“”‘’"'。？！!?.]""",'',q)
    return bool(re.fullmatch(
        r'(?:请|我|帮我|给我|用|要|想|做|拍|喜欢|按|模仿|参考|来|一部|一段|一个|这种|的)*'
        r'(?:风格|画风|画法|动作方式|表演方式)(?:的|动画|短片|视频|吧|就行)*',q))

def recommend(data,topic,subject=''):
    ranked=rank(data,topic,subject);by={s['id']:s for s in data}
    if not ranked:return []
    # Keep one explicit reference. Catalog lookup and an explicit comparison stay available.
    if re.search('画风|风格|画法|表演方式|动作方式',topic):
        selected=[item for item in ranked if named_style(item,topic)]
        if len(selected)==1 and not re.search('对比|比较|其他.{0,3}风格|另外.{0,3}风格|几种风格|[两二三四五]种风格|不想用|不要用|不喜欢',topic):
            return selected
    if wants_one_style(topic or subject):return ranked[:1]
    ids=[r['id'] for r in ranked[:3]]+ranked[0]['related']
    excluded=dimensions(norm(topic))[2]
    return [by[i] for i in dict.fromkeys(ids) if i in by and i not in excluded][:3]
def clip_for(item,choice):
    title=style_key(choice)
    clips=item.get('examples',[])
    code=title_index(clips).get(title,title)
    return next((c for c in clips if code==norm(c['id'])),next(iter(clips),{}))
def topic_guide(item,topic):
    """A new lesson can borrow a method without inheriting a sample's question."""
    q=norm(topic)
    if not q or not item.get('topicGuides') or any(norm(c['title']) in q for c in item.get('examples',[])):return {}
    for guide in item.get('topicGuides',[]):
        if any(token(q,norm(term)) for term in guide['terms']):
            return dict(why=guide['why'],example=guide['example'],question=guide['question'],
                        note='这是本课的镜头建议。沿用讲法，按老师的题目重新设计场景和讲解。')
    return {}
# Keep replay metadata out of new work even if the teacher chooses by exact title.
def design(item, topic, *, visual_reference=False):
    """Return constraints for the director, without guessing a plot from a sample."""
    topic=topic.strip()
    profile=STYLE_CRAFT[item['id']]
    method,proof=profile['craft'],profile['verify']
    reference=named_style(item,topic)
    request=topic
    if only_style(item,topic):
        topic=''
    task=dict(mode='original' if topic else 'style',method=item['id'],name=item['name'],
              lessonMethod=method,proof=proof,
              note='按本课目标重新编导。只借用表现手法，独立设计动作与证据。内置场景的复拍参数仅供明确复拍时使用。')
    if reference:
        task['reference']={'id':reference['id'],'variant':reference['variant']}
        if not topic:
            task['request']=request
    task['storyboard']={
        'inherit':['画风','动作表演方式'],
        'camera':profile['camera'],
        'decide':'先确定本题的行动与观众获知信息的顺序。让走位、景别、机位、镜头长短、切换或停留各有理由。明确指定的拍法优先。',
        'review':'遮住字幕和名称，与样片及同批作品比较走位、关键动作、视点和揭示时机。仍可整套互换时重排。'}
    if topic:
        task.update(topic=topic,
                    scope='本次要求决定学科、语言和交付。跨学科只迁移适用的画法和运动，另按新题核验事实与证据。',
                    making='从本课目标倒推可见的证据。删去专名后若仍可逐镜还原旧故事，重写动作与结果。',
                    delivery='影片连续展示动作与讲解。课堂提问、作答和交互界面留给配套课件。')
        if item['id'].startswith('en-'):
            task['performance']='语言和角色由本课决定。英语短剧默认有角色对白和听者反应，按实录排表演与字幕。寓言和纯故事按叙述需要选用对白或独白。明确无声时遵从要求。'
    else:
        task.update(question='你想讲一个什么故事，或者哪个知识点？',making='沿用对话里已有的需求。只有内容未定才问，明确要推荐时再给选题。')
    return task

def requests_design(topic):
    # Explicitly creative language also occurs in free-text gallery requests.
    return bool(re.search(r'新(?:课|题|片|故事|视频|动画|作品|情境|案例)|另(?:做|写|讲)|换(?:题|个题|个故事)|'
                          r'重新(?:创作|设计|制作|拍)|只(?:借|参考|保留|沿用)|画风|风格|用它讲|参考《|借用|讲法|的方式|的手法|用《|照着《|'
                          r'帮我(?:讲|做|拍)|做一(?:段|个|部)|想(?:让|讲|练|教|做)|学生总|怎么讲|怎么演',topic))

def brief(item,topic=''):
    def original():
        task=design(item,topic)
        state='已选画风，沿用已有课题或补充内容' if task['mode']=='style' else '新课需另行编导'
        return dict(task,selected=item['route'],why=task['lessonMethod'],sample=[],state=state)
    if requests_design(topic) or named_style(item,topic) or re.search('推荐|适合.*风格|讲讲|演示|做一期|做一集|讲清|拍一',topic):
        return original()
    info=dict(method=item['id'],selected=item['route'],name=item['name'],course=item['course'],why=item['method'],
              example=item['example'],sample=item.get('examples',[]),state=item['availability'])
    guide=topic_guide(item,topic)
    if guide:return {**info,**guide,'sample':[],'state':'新课需另行编导'}
    _,clip=highlight(item,topic)
    if clip:
        info.update(clip=clip['id'],pick=clip['title'],example=clip['prompt'],question=clip['question'])
    elif topic.strip():
        return original()
    return info
def proposal(item,topic):
    result=design(item,topic)
    result.update(selected=item['route'],why=result['lessonMethod'],sample=[],
                  state='按本课设计。确认后沿用原需求。')
    return result

def get_choice(rows,methods,choice,select):
    choice=style_key(choice)
    wanted=match(methods,choice)
    if wanted:
        row=select(rows,wanted['route'])
        return row,wanted,clip_for(wanted,choice)
    if re.fullmatch(r'[a-z]+-?\d+(?:-[a-z]+)?',norm(choice)):
        raise ValueError('没有这个风格编号。请运行 route --list 查看可用编号。')
    exact=None
    try:exact=select(rows,norm(choice))
    except ValueError as e:
        similar=[x['id']+' '+x['name'] for x in methods if norm(choice) and norm(choice) in norm(x['name'])]
        if similar:raise ValueError('可按这些风格精确选择：'+'、'.join(similar[:7])) from e
        raise
    return exact,None,None
def enrich(item,example):
    return dict(lessonMethod=item['method'],course=item['course'],proof=item['guard'],title=example.get('title') or item['name'],
                availability=item['availability'],examples=item['examples'],example=example.get('prompt') or item['example'],ideas=item['topics'],
                question=example.get('question') or item.get('ask') or item['topics'][0].rstrip('？')+'？',related=item['related'],name=item['name'],
                making=item.get('making',''),guideSection=item.get('guideSection',''),
                variables=item.get('variables',''),requires=item.get('requires',''))

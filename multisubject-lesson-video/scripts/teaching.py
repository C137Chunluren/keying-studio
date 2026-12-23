"""Resolve visible style and title choices to the correct teaching method, using local files only."""
from __future__ import annotations
import unicodedata,re
def norm(t):
    return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',str(t)).strip(' \n\t《》「」').lower().replace('’', "'")).strip()
def match(methods,key):
    key=norm(key);key=re.sub(r'^(math|code|art|gallery|bio|en|sport)\s*[-_ ]?0?(\d{1,2})$',lambda m:f'{m[1]}-{int(m[2]):02}',key)
    if not key:return None
    for row in methods:
        if key==row['id']:return row
        if not key.isdigit() and any(key==norm(c['id']) for c in row.get('examples',[])):return row
    exact=[row for row in methods if key in [norm(t) for t in [row['name'],*row.get('aliases',[]),*[c['title'] for c in row.get('examples',[])]]]]
    if len(exact)==1:return exact[0]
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
def rank(data,topic,subject=''):
    q=norm(topic);area=norm(subject)
    def score(row):
        direct=norm(row['name']) in q or row['id'] in q
        words={norm(t) for t in row['tags']}
        hit=sum(min(6,len(w))*4 for w in words if token(q,w))
        specificity,_=highlight(row,q or area)
        sc=(660 if direct else 0)+specificity+hit+(26 if norm(row['course']) in q else 0)
        if any(norm(t) in q or (area and norm(t) in area) for t in row['subjects'] if t!='其他'):sc+=4
        if norm(row['group']) in q or area and norm(row['group']) in area:sc+=3
        if any(s['title'] and (norm(s['title']) in q or q==s['id']) for s in row.get('examples',[])):sc+=160
        if not direct:
            code=row['id']
            if code=='code-04' and re.search(r'c\+\+|python|编程|代码',q):sc+=9
            if code=='en-01' and re.search('英语|english|外语',q):sc+=10
            if code.startswith('en-') and code!='en-01' and specificity and re.search('英语|英文|外语|english',q+' '+area):sc+=35
            if code=='math-03' and re.search(r'c\+\+|python',q) and not re.search('公式|数学|矩阵|复数|旋转',q):sc-=18
            if code=='math-06' and re.search('约瑟夫|环形|调度',q):sc+=18
            if code=='bio-09' and re.search('叶绿体|光合作用|类囊体',q):sc+=10
            if code=='code-03' and re.search('递归|字符串|类型转换',q):sc+=18
            if code=='code-01' and re.search('语法树|冒泡|编译|捕获|dom',q):sc+=12
            if '排序' in q and not re.search('种群|遗传|生物',q) and code in ('bio-05','code-01'):sc-=55
        return sc
    scores=sorted([(score(x),x) for x in data],key=lambda x:-x[0])
    if not q and not area:return []
    if not scores[0][0]:return []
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
def recommend(data,topic,subject=''):
    ranked=rank(data,topic,subject);by={s['id']:s for s in data}
    if not ranked:return []
    if wants_one_style(topic or subject):return ranked[:1]
    ids=[r['id'] for r in ranked[:3]]+ranked[0]['related']
    return [by[i] for i in dict.fromkeys(ids) if i in by][:3]
def clip_for(item,choice):
    title=norm(choice)
    return next((c for c in item.get('examples',[]) if title in (norm(c['title']),norm(c['id']))),next(iter(item.get('examples',[])),{}))
def topic_guide(item,topic):
    """A new lesson can borrow a method without inheriting a sample's question."""
    q=norm(topic)
    if not q or not item.get('topicGuides') or any(norm(c['title']) in q for c in item.get('examples',[])):return {}
    for guide in item.get('topicGuides',[]):
        if any(token(q,norm(term)) for term in guide['terms']):
            return dict(why=guide['why'],example=guide['example'],question=guide['question'],
                        note='这是本课的镜头建议。沿用讲法，按老师的题目重新设计场景和讲解。')
    return {}
def brief(item,topic=''):
    info=dict(method=item['id'],selected=item['route'],name=item['name'],course=item['course'],why=item['method'],
              example=item['example'],sample=item.get('examples',[]),state=item['availability'])
    guide=topic_guide(item,topic)
    if guide:return {**info,**guide,'sample':[],'state':'新课需另行编导'}
    _,clip=highlight(item,topic)
    if clip:
        info.update(clip=clip['id'],pick=clip['title'],example=clip['prompt'],question=clip['question'])
    return info
def get_choice(rows,methods,choice,select):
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

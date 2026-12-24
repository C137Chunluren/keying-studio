"""Create an offline experiment after the assistant has read and checked the source diagram."""
import argparse,json,math,re,webbrowser
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SCENES={
 'lens':((4,35,.1,25),[(5,15,.1,10),(3,45,.1,23),(35,55,.1,45)]),
 'cart':((0,100,.1,51),[(5,32,1,18),(0,.6,.01,.12),(1,15,.01,9.81)]),
 'section':((0,100,.1,50),[(.5,30,.1,4)]*3+[(0,10,.1,1)]*3),
 'slot':((0,360,.1,22),[(30,80,1,60),(.5,2,.1,1),(.2,3,.1,1)]),
 'slope':((-2,2,.01,1.5),[(-1,1,.1,.6),(.3,1.3,.1,.8)]),
 'wave':((0,360,1,90),[(0,1.5,.05,1),(1.5,5,.1,3)])}
def value(n,domain):
 lo,hi,step,_=domain
 if type(n) not in (int,float) or not math.isfinite(n) or not lo<=n<=hi or abs((n-lo)/step-round((n-lo)/step))>1e-7:raise ValueError(f'请检查数值范围 {lo} 到 {hi}，步长 {step}')
 return n
def build(data,target):
 if not isinstance(data,dict) or set(data)-{'model','value','params','title','question','note','goal','tools','view'}:raise ValueError('配置只接受 model、value、params、title、question、note、goal、tools、view。')
 name=data.get('model')
 if name not in SCENES:raise ValueError('此题需要新建互动模型，参阅 references/interactive.md。')
 raw=(ROOT/'assets/理科互动.html').read_text('utf8')
 goals=json.loads(raw.split('const lessonGoals=',1)[1].split(';\n',1)[0])[name]
 goal=data.get('goal','')
 if 'goal' in data and (not isinstance(goal,str) or goal not in goals):
  raise ValueError('本模型可用的学习目标为 '+', '.join(goals))
 main,parameters=SCENES[name]
 nums=data.get('params',[v[3] for v in parameters])
 if not isinstance(nums,list) or len(nums)!=len(parameters):raise ValueError('参数个数不匹配。')
 out=dict(model=name,params=[value(n,d)for n,d in zip(nums,parameters)],value=value(data.get('value',main[3]),main),detached=True)
 if 'tools' in data:
  subset=data['tools']
  if (not goal or not isinstance(subset,list) or not subset
      or any(not isinstance(tool,str) or tool not in goals[goal]['tools'] for tool in subset)
      or len(set(subset))!=len(subset)):
   raise ValueError('请指定 goal，并从该目标允许的操作中选择不重复的 tools。')
  out['tools']=subset
 if goal:
  out['goal']=goal
  if 'value' not in data and goal in ('area','volume'):out['value']=20
 if name in ('section','cart'):
  if name=='section' and not any(nums[3:]):raise ValueError('平面法向量不能是零向量。')
  view=data.get('view',goals.get(goal,{}).get('view','orbit'))
  if view not in ('orbit','flat','graph'):raise ValueError('视图只能选 orbit、flat、graph。')
  if 'view' in data or goal:out['view']=view
 elif 'view' in data:raise ValueError('只有 section 与 cart 接受 view。')
 for k in ('title','question','note'):
  if k in data:
   if not isinstance(data[k],str) or not 0<len(data[k].strip())<=200:raise ValueError('请输入 1–200 字的课堂文字。')
   out[k]=data[k].strip()
 if name=='slot' and goal!='speed' and 'question' not in data and 'title' not in data:
  a=out['params'][0]
  out.setdefault('question',f'槽角为 {a}°。曲柄经过 {90-a}° 时，销还在转，滑杆会怎样？再找出另一个换向点。')
  out.setdefault('note','可调参数为演示初值，请与原题核实。正方向向右。')
 start=raw.index('<script id="config" type="application/json">')+len('<script id="config" type="application/json">')
 data=json.dumps(out,ensure_ascii=False,allow_nan=False).replace('<',r'\u003c').replace('>',r'\u003e').replace('&',r'\u0026')
 html=raw[:start]+data+raw[raw.index('</script>',start):]
 # Keep independent lessons offline without shipping OCR weights or unused WebGL assets.
 i=html.index('<script id="engine" type="application/octet-stream">')
 html=html[:i]+html[html.index('<script type="text/plain" id="notices">',i):]
 if name not in ('cart','section'):
  start=html.index('<img id="room"')
  html=html[:start]+html[html.index('>',start)+1:]
  html=html[:html.index('<script id="three-engine">')]+html[html.index('<script id="config"'):]

 html=re.sub(r'<nav class="tabs"[^>]*>.*?</nav>', '', html, count=1, flags=re.S)
 target=Path(target)
 if target.suffix.lower()!='.html':raise ValueError('请输出至新的 .html 文件。')
 target.parent.mkdir(parents=True,exist_ok=True)
 with target.open('x',encoding='utf8',newline='\n')as f:f.write(html)
 return target.resolve().as_uri()
def main(args=None):
 ap=argparse.ArgumentParser(description='读图并核对题意后，把参数和教学问题制作成离线互动页。')
 g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--config',type=Path);g.add_argument('--model',choices=SCENES)
 ap.add_argument('--out',type=Path,required=True);ap.add_argument('--open',action='store_true')
 a=ap.parse_args(args)
 if a.config and a.config.stat().st_size>32768:raise ValueError('请只提供本题的简明配置。')
 output=build(json.loads(a.config.read_text('utf-8-sig')) if a.config else {'model':a.model},a.out)
 print(output)
 if a.open:webbrowser.open(output)
if __name__=='__main__':main()
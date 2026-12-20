"""Create an offline experiment after the assistant has read and checked the source diagram."""
import argparse,json,math,re,webbrowser
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SCENES={
 'slot':((0,360,.1,22),[(30,80,1,60),(.5,2,.1,1),(.2,3,.1,1)]),
 'slope':((-2,2,.01,1.5),[(-1,1,.1,.6),(.3,1.3,.1,.8)]),
 'wave':((0,360,1,90),[(0,1.5,.05,1),(1.5,5,.1,3)])}
def value(n,domain):
 lo,hi,step,_=domain
 if type(n) not in (int,float) or not math.isfinite(n) or not lo<=n<=hi or abs((n-lo)/step-round((n-lo)/step))>1e-7:raise ValueError(f'请检查数值范围 {lo} 到 {hi}，步长 {step}')
 return n
def build(data,target):
 if not isinstance(data,dict) or set(data)-{'model','value','params','title','question','note'}:raise ValueError('配置只接受 model、value、params、title、question、note。')
 name=data.get('model')
 if name not in SCENES:raise ValueError('此题需要新建互动模型，参阅 references/interactive.md。')
 main,parameters=SCENES[name]
 nums=data.get('params',[v[3] for v in parameters])
 if not isinstance(nums,list) or len(nums)!=len(parameters):raise ValueError('参数个数不匹配。')
 out=dict(model=name,params=[value(n,d)for n,d in zip(nums,parameters)],value=value(data.get('value',main[3]),main),detached=True)
 for k in ('title','question','note'):
  if k in data:
   if not isinstance(data[k],str) or not 0<len(data[k].strip())<=200:raise ValueError('请输入 1–200 字的课堂文字。')
   out[k]=data[k].strip()
 if name=='slot':
  a=out['params'][0]
  out.setdefault('question',f'槽角为 {a}°。曲柄经过 {90-a}° 时，销还在转，滑杆会怎样？再找出另一个换向点。')
  out.setdefault('note','可调参数为演示初值，请与原题核实。正方向向右。')
 raw=(ROOT/'assets/理科互动.html').read_text('utf8')
 start=raw.index('<script id="config" type="application/json">')+len('<script id="config" type="application/json">')
 data=json.dumps(out,ensure_ascii=False,allow_nan=False).replace('<',r'\u003c').replace('>',r'\u003e').replace('&',r'\u0026')
 html=raw[:start]+data+raw[raw.index('</script>',start):]
 target=Path(target)
 if target.suffix.lower()!='.html':raise ValueError('请输出至新的 .html 文件。')
 target.parent.mkdir(parents=True,exist_ok=True)
 with target.open('x',encoding='utf8')as f:f.write(html)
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
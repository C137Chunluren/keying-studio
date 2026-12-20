"""Admit one short offscreen job. Keep the NVIDIA compute workload independent."""
from pathlib import Path
import sys,os,time,json,subprocess,msvcrt,ctypes
from datetime import datetime
from CPU import BASE,free_mem,system_cpu as cpu,update_review,storage_ok
P=Path
ROOT=(P(os.environ.get('LOCALAPPDATA',str(P.home())))/'Temp'/'KY-silent-v1')
ROOT.mkdir(exist_ok=True,parents=True)
LOG=ROOT/'显卡调度.jsonl'
def engines():
    """Combine GPU engine time across processes, without collecting their names."""
    c=ctypes;pd=c.WinDLL('pdh')
    class Row(c.Structure):
        _fields_=[('name',c.c_wchar_p),('status',c.c_uint32),('value',c.c_double)]
    q,h=c.c_void_p(),c.c_void_p()
    if pd.PdhOpenQueryW(None,0,c.byref(q)):return None
    try:
        if pd.PdhAddEnglishCounterW(q,r'\GPU Engine(*)\Utilization Percentage',0,c.byref(h)):return None
        if pd.PdhCollectQueryData(q):return None
        time.sleep(.55)
        if pd.PdhCollectQueryData(q):return None
        for attempt in range(2):
            b,n=c.c_uint32(),c.c_uint32()
            pd.PdhGetFormattedCounterArrayW(h,512,c.byref(b),c.byref(n),None)
            if not b.value:return None
            b.value+=8192;buf=c.create_string_buffer(b.value)
            if pd.PdhGetFormattedCounterArrayW(h,512,c.byref(b),c.byref(n),buf):continue
            rs=c.cast(buf,c.POINTER(Row));busy={}
            for i in range(n.value):
                if rs[i].status>1:continue
                engine=rs[i].name.partition('_luid_')[2]
                if engine.endswith(('engtype_3D','engtype_Compute','engtype_Graphics')):
                    busy[engine]=busy.get(engine,0)+max(rs[i].value,0)
            return round(min(100,max(busy.values())),1) if busy else None
    finally:pd.PdhCloseQuery(q)
def smi(arg):
    return subprocess.check_output(['nvidia-smi',arg,'--format=csv,noheader,nounits'],timeout=6,text=True,errors='replace',creationflags=subprocess.CREATE_NO_WINDOW).strip()
def take():
    m={'time':datetime.now().isoformat(timespec='seconds')}
    try:
        i,t=cpu()
        g=smi('--query-gpu=utilization.gpu,memory.free,memory.used,temperature.gpu,utilization.encoder,utilization.decoder').splitlines()[0]
        m['compute']=len([s for s in smi('--query-compute-apps=pid').splitlines() if s.strip().isdigit()])
        m['busiest3D']=engines();i1,t1=cpu()
        m.update(dict(zip(['gpu','freeMiB','usedMiB','tempC','enc','dec'],[int(n) for n in g.split(',')])))
        m['cpu']=round(100-100*(i1-i)/max(t1-t,1),1)
    except FileNotFoundError:
        m.update(busiest3D=engines(),integrated=True)
        i1,t1=cpu()
        m['cpu']=round(100-100*(i1-i)/max(t1-t,1),1)
    except Exception as ex:m['error']=str(ex)[:90]
    m['ramMiB']=free_mem()
    return m
def suitable(m):
    if m.get('error') or m.get('busiest3D') is None:return False
    if m.get('integrated'):
        return m['cpu']<70 and m['ramMiB']>=2300 and m['busiest3D']<50 and 'intel' in m.get('gl','').lower()
    if m['cpu']>=83 or m['tempC']>=81 or m['busiest3D']>=72 or m['ramMiB']<1800:return False
    if m['ramMiB']>=2150 and m['compute']==0 and m['gpu']<45 and m['freeMiB']>=4608 and m['enc']<40 and m['dec']<60:return True
    return ('intel' in m.get('gl','').lower() and m['busiest3D']<58 and m['gpu']<72
            and m['freeMiB']>=1800 and m['cpu']<55 and m['tempC']<78)
def intel_check(cmd):
    # Only the already-tested interpreter and its default Windows offscreen context.
    exe=P(sys.executable)
    if P(cmd[0]).resolve()!=exe.resolve():return ''
    lib=P(os.getenv('KY_GL_LIB') or BASE)
    code="import sys;sys.path.insert(0,sys.argv[1]);import moderngl as gl;ctx=gl.create_standalone_context(require=330);print(ctx.info['GL_RENDERER']);ctx.release()"
    try:
        p=subprocess.run([str(exe),'-I','-B','-c',code,str(lib)],capture_output=True,text=True,timeout=8,creationflags=subprocess.CREATE_NO_WINDOW)
        if not p.returncode:return p.stdout.strip()
    except (OSError,subprocess.SubprocessError):pass
    return ''
def log(g,ev,m):
    line=json.dumps(dict(group=g,event=ev,**m),ensure_ascii=False)
    with LOG.open('a',encoding='utf-8') as f:f.write(line+'\n')
    print(line,flush=True)
def run(g,cmd):
    if g not in ('03','05','07','08','09','test') or not cmd:raise SystemExit('GPU.py 组号 程序 [参数...]')
    if os.environ.get('KY_SILENT_SLOT'):raise SystemExit('不要嵌套 GPU.py/CPU.py')
    t=time.monotonic();gl=''
    while time.monotonic()-t<100:
        if not storage_ok():return 75
        with (ROOT/'drawing.lock').open('a+b') as lock:
            lock.seek(0)
            try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
            except OSError:
                time.sleep(4);continue
            try:
                a=take()
                if not suitable(a) and a['ramMiB']>=1800 and not gl and not a.get('error'):
                    gl=intel_check(cmd)
                a['gl']=gl
                if suitable(a):
                    time.sleep(.65);a=take();a['gl']=gl
                if suitable(a):
                    log(g,'start',a)
                    temp=ROOT/g;temp.mkdir(exist_ok=True)
                    env={**os.environ,'KY_SILENT_SLOT':'3d-'+g,'TMP':str(temp),'TEMP':str(temp),'TMPDIR':str(temp),'KY_TEMP':str(temp),'CUDA_VISIBLE_DEVICES':'-1','MKL_NUM_THREADS':'1','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'2','RAYON_NUM_THREADS':'2','PYTHONDONTWRITEBYTECODE':'1'}
                    proc=subprocess.Popen(cmd,env=env,creationflags=subprocess.BELOW_NORMAL_PRIORITY_CLASS)
                    while True:
                        try:code=proc.wait(timeout=12);break
                        except subprocess.TimeoutExpired:log(g,'sample',take())
                    log(g,'done',{'time':datetime.now().isoformat(timespec='seconds'),'code':code})
                    return code
                log(g,'defer',a)
            finally:
                lock.seek(0);msvcrt.locking(lock.fileno(),msvcrt.LK_UNLCK,1)
        time.sleep(7)
    print('没有可用 3D 时段，保留成果，转做其他工作再重试。',flush=True)
    return 75
if __name__=='__main__':
    if sys.argv[1:]==['--check']:
        m=take();log('00','check',m);print('admit:',suitable(m))
    else:
        code=run(sys.argv[1],sys.argv[2:])
        if code==0:update_review()
        sys.exit(code)

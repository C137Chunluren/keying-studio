"""在本机错峰执行明确使用软件渲染的命令。此入口不能替代渲染器的 CPU 选项。"""
import os, sys, time, tempfile, shutil, subprocess, pathlib, ctypes
if os.name=="nt":import msvcrt
from contextlib import contextmanager
P = pathlib.Path
BASE=P(__file__).resolve().parent
def storage_ok(announce=False):
    # Inside a teacher's directory only reserve the room required by the current shot.
    # The production coordinator continues to use its separate machine-level reserve.
    disks=[P(tempfile.gettempdir()),P.cwd()]
    limit=max(0.75,float(os.environ.get('KY_FREE_GIB','1.5')))
    def need(path):
        drive=path.resolve().drive.rstrip(':').upper()
        var='KY_RESERVE_'+drive+'_GIB'
        return max(0.75,float(os.environ.get(var,limit)))
    ok=all(shutil.disk_usage(path).free/(1<<30)>need(path) for path in disks)
    if not ok:print('临时盘或输出盘空间不足，暂缓本次制作。',flush=True)
    return ok
def update_review():pass
def system_cpu():
    idle,ker,user=(ctypes.c_uint64() for i in range(3))
    if not ctypes.windll.kernel32.GetSystemTimes(ctypes.byref(idle),ctypes.byref(ker),ctypes.byref(user)):raise OSError()
    return idle.value,ker.value+user.value
def cpu_load():
    i,t=system_cpu()
    time.sleep(.3)
    j,u=system_cpu()
    return round(max(0.,100.-(j-i)*100/max(u-t,1)),1)
def capacity(mem,load):
    if mem<1550 or load>=88:return 0
    if mem<2050 or load>=68:return 1
    if mem<2850 or load>=50:return 2
    return 4 if mem>=4150 and load<35 else 3
def free_mem():
    class MEM(ctypes.Structure):
        _fields_ = [('size',ctypes.c_uint32),('use',ctypes.c_uint32)]+[('field'+str(i),ctypes.c_uint64) for i in range(7)]
    v=MEM();v.size=ctypes.sizeof(v)
    if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(v)):
        # Keep space for the OS and the separate voice process even if the page file is busy.
        return int(min(v.field1,max(0,v.field3-512*1024**2))/1024**2)
    return 0
def first_waiter(ticket):
    # A crashed worker's lock is released by Windows. Never delete another worker's file.
    for old in sorted(ticket.parent.glob('job-*.wait')):
        if old.name>=ticket.name:break
        try:
            with old.open('r+b') as a:
                try:msvcrt.locking(a.fileno(),msvcrt.LK_NBLCK,1)
                except OSError:return False
                msvcrt.locking(a.fileno(),msvcrt.LK_UNLCK,1)
        except FileNotFoundError:continue
        except OSError:return False
    return True
def available_slot(root,limit):
    if not limit:return None
    candidate=None;occupied=0
    for n in range(4):
        f=(root/f'slot{n}.lock').open('a+b');f.seek(0)
        try:msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:
            f.close();occupied+=1;continue
        if candidate is None and n<limit:
            candidate=(n,f)
        else:f.close()
    if candidate and occupied>=limit:candidate[1].close();return None
    return candidate
@contextmanager
def slot(g):
    root=P(tempfile.gettempdir())/'KY-silent-v1'
    root.mkdir(exist_ok=True,parents=True)
    ticket=root/f'job-{time.time_ns():020d}-{os.getpid()}-{g}.wait'
    peer=ticket.open('x+b')
    started=time.monotonic();report=0;lock=None
    try:
        msvcrt.locking(peer.fileno(),msvcrt.LK_NBLCK,1)
        while True:
            if not storage_ok():raise SystemExit(75)
            elapsed=time.monotonic()-started
            mem=free_mem()
            if first_waiter(ticket):
                load=cpu_load()
                limit=capacity(min(mem,free_mem()),load)
                lock=available_slot(root,limit)
                if lock:
                    n,handle=lock
                    peer.close()
                    try:ticket.unlink(missing_ok=True)
                    except OSError:pass
                    d=root/g;d.mkdir(exist_ok=True)
                    os.environ['KY_CPU_INDEX']=str(n)
                    print(f'CPU {g}, slot {n+1}/{limit}, scratch {d}, available RAM {mem} MiB, load {load}%, queued {elapsed:.1f}s',flush=True)
                    yield d
                    return
                if not limit and elapsed>=300:raise SystemExit(75)
            if elapsed>=report:
                print(f'{g} 排队 {elapsed:.0f}s · RAM {mem} MiB',flush=True);report=elapsed+60
            time.sleep(2)
    finally:
        if lock:lock[1].close()
        peer.close()
        try:ticket.unlink(missing_ok=True)
        except OSError:pass
def run(g,cmd):
    if g not in ('01','02','03','04','05','06','07','08','09','10','test') or not cmd:raise SystemExit('python CPU.py 组号 待执行程序 [参数...]')
    if any(t in a.lower() for a in cmd if a.startswith('-') or a.lower().startswith(('h264','hevc','av1')) for t in ('_nvenc','_qsv','_amf','--gpu','--cuda')):raise SystemExit('仅限软件渲染')
    if os.environ.get('KY_SILENT_SLOT'):raise SystemExit('套用了一次 CPU.py，无需嵌套。')
    if os.name!='nt':
        import fcntl
        temp=P(tempfile.gettempdir())/'KY-silent-v1'/g
        temp.mkdir(parents=True,exist_ok=True)
        if not storage_ok():return 75
        with (temp.parent/'cpu.lock').open('a+b') as f:
            fcntl.flock(f,fcntl.LOCK_EX)
            return subprocess.call(cmd,env={**os.environ,'KY_SILENT_SLOT':g,'TMPDIR':str(temp),'KY_TEMP':str(temp),'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'2','LIBGL_ALWAYS_SOFTWARE':'1','CUDA_VISIBLE_DEVICES':'-1','PYTHONDONTWRITEBYTECODE':'1'})
    with slot(g) as d:
        env={**os.environ,'KY_SILENT_SLOT':g,'CUDA_VISIBLE_DEVICES':'-1','NVIDIA_VISIBLE_DEVICES':'none','HIP_VISIBLE_DEVICES':'-1','ROCR_VISIBLE_DEVICES':'-1','OPENCV_OPENCL_RUNTIME':'disabled','LIBGL_ALWAYS_SOFTWARE':'1','OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'2','MKL_NUM_THREADS':'1','NUMEXPR_NUM_THREADS':'1','RAYON_NUM_THREADS':'2','BLIS_NUM_THREADS':'1','PYTHONDONTWRITEBYTECODE':'1','TEMP':str(d),'TMP':str(d),'TMPDIR':str(d),'KY_TEMP':str(d)}
        exe=shutil.which(cmd[0]) or cmd[0]
        # Set the inherited affinity before creating the child. Keep the parent shell unchanged.
        k=ctypes.WinDLL('kernel32',use_last_error=True)
        self_handle=ctypes.c_void_p(-1)
        pm,sm=ctypes.c_size_t(),ctypes.c_size_t()
        if k.GetProcessAffinityMask(self_handle,ctypes.byref(pm),ctypes.byref(sm)):
            ids=[1<<i for i in range(64) if (pm.value>>i)&1]
            if len(ids)>2:
                j=int(os.environ.get('KY_CPU_INDEX',0))*2%len(ids)
                k.SetProcessAffinityMask(self_handle,ctypes.c_size_t(ids[j]|ids[(j+1)%len(ids)]))
        return subprocess.call([exe,*cmd[1:]],env=env,creationflags=subprocess.BELOW_NORMAL_PRIORITY_CLASS)
if __name__=='__main__':
    if len(sys.argv)<3:raise SystemExit('python CPU.py 组号 待执行程序 [参数...]')
    code=run(sys.argv[1],sys.argv[2:])
    sys.exit(code)

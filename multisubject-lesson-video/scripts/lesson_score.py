"""Locally synthesized, speech-aware underscoring. No samples or network."""
import json, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d

def record(folder,voice,model,old):
    import importlib.util, shutil
    spec=importlib.util.spec_from_file_location("teacher_voice",voice)
    teacher=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(teacher)
    req=teacher.load(folder/'narration.json')
    dst=folder/'takes'
    dst.mkdir()
    teacher.sheet(req,dst)
    pending,done=[],[]
    def save(row):
        p=dst/(row['id']+'.wav')
        a,sr=sf.read(p,dtype='float32')
        if a.ndim!=1 or len(a)<sr*.08 or not np.all(np.isfinite(a)) or np.max(np.abs(a))<.0001:
            raise ValueError('Check recording '+row['id'])
        seconds=len(a)/sr
        done.append(dict(id=row['id'],seconds=seconds,near_limit=seconds>=teacher.call_args(row)['max_new_tokens']/12.5-.12))
        tmp=dst/'partial.tmp'
        tmp.write_text(json.dumps(done),'utf8')
        tmp.replace(dst/'partial.json')
        print('Recorded',len(done),'/',len(req['lines']),flush=True)
    ready={}
    if old:
        prev=Path(old)
        if prev.is_symlink() or not prev.is_dir():raise ValueError('Check previous takes folder')
        idx=next((prev/k for k in ('takes.json','partial.json') if (prev/k).is_file()),None)
        if idx:
            ready={str(r['id']):float(r['seconds']) for r in json.loads(idx.read_text('utf-8-sig'))}
    for row in req['lines']:
        k=row['id']
        if k in ready:
            source=prev/(k+'.wav')
            if source.is_file() and source.resolve().parent==prev.resolve():
                meta=sf.info(source)
                if abs(meta.frames/meta.samplerate-ready[k])<.002:
                    shutil.copyfile(source,dst/source.name)
                    save(row)
                    continue
        pending.append(row)
    if pending:
        def track():
            for row in pending:
                yield row
                save(row)
        teacher.synth(dict(req,lines=track()),dst,Path(model))
    if len(done)!=len(req['lines']):raise ValueError('Incomplete recording')
    teacher.dump(dst/'takes.json',sorted(done,key=lambda r:r['id']))

def score(folder):
    cues=json.loads((folder/'sound/cues.json').read_text('utf-8'))
    speech,rate=sf.read(folder/'sound/mix.wav',dtype='float32')
    n=len(speech)
    bed=np.zeros((n,2),np.float32)
    def key(at,note,gain,pan,d):
        start=max(0,round(rate*at))
        count=min(n-start,round(rate*d))
        if count<=0:return
        t=np.arange(count,dtype='float32')/rate
        f=440*2**((note-69)/12)
        p=2*np.pi*t*f
        body=(np.sin(p)+.38*np.sin(2.001*p)*np.exp(-1.6*t)+.13*np.sin(3.006*p)*np.exp(-4*t)+.055*np.sin(4.013*p)*np.exp(-9*t))
        envelope=(1-np.exp(-t*130))*np.exp(-t*2.85/d)*np.minimum(1,(d-t)*6)
        for channel,k in enumerate((1-pan,1+pan)):
            tap=body*envelope*(gain*np.sqrt(k*.5))
            bed[start:start+count,channel]+=tap
            for lag,amp in ((.085,.13),(.159,.085),(.254,.048)):
                after=start+round(rate*lag*(1+.07*channel))
                if after<n:bed[after:after+min(count,n-after),channel]+=tap[:min(count,n-after)]*amp
    chords=[(50,57,62,66,76),(45,57,61,64,71),(47,54,62,66,73),(43,55,59,62,69),(50,57,64,66,74)]
    for i,e in enumerate(cues['events']):
        t=e['start']
        a,b,c,d,z=chords[i%4 if i<len(cues['events'])-1 else 4]
        key(t,a,.06,-.12,3.9)
        key(t+.085,b,.035,.35,3.5)
        key(t+.18,d,.029,-.27,3.1)
        if e['gap']>=.48 or i==len(cues['events'])-1:
            at=e['end']-.18
            key(at,c,.036,-.17,1.65)
            key(at+.18,z,.026,.36,1.65)
    def smooth(x,time):return uniform_filter1d(x,max(1,int(rate*time)))
    mask=smooth(np.clip(maximum_filter1d(np.abs(speech),round(.128*rate))*9,0,1),.24)
    fade=np.minimum(1,np.arange(n,0,-1)/(.68*rate))
    bed*=((1-.65*mask)*fade)[:,None]
    mix=bed+speech[:,None]*.92
    sf.write(folder/'score.wav',bed,rate,subtype='PCM_24')
    sf.write(folder/'master.wav',mix*min(1,.95/(np.max(np.abs(mix))+1e-7)),rate,subtype='PCM_24')
def phrases(folder,takes,ff):
    import subprocess
    rows=json.loads((folder/'narration.json').read_text('utf-8'))['lines']
    target=json.loads((folder/'intent.json').read_text('utf-8')).get('seconds')
    dst=folder/'phrases'
    dst.mkdir()
    tmp=folder/'edges'
    tmp.mkdir()
    lengths=[]
    for i,r in enumerate(rows):
        name=f'{i+1:02d}.wav'
        x,sr=sf.read(takes/name,dtype='float32')
        block=max(1,sr//100)
        env=np.sqrt(np.mean(np.pad(x*x,(0,-len(x)%block)).reshape(-1,block),axis=1))
        active=np.flatnonzero(env>max(.0005,np.max(env)*.009))
        if not active.size:raise ValueError('No audible phrase '+name)
        a=max(0,active[0]*block-round(.09*sr))
        b=min(len(x),(active[-1]+1)*block+round(.16*sr))
        lengths.append((b-a)/sr)
        sf.write(tmp/name,x[a:b],sr,subtype='PCM_24')
    silence=sum(row['gap'] for row in rows)+.25
    speed=max(1,min(1.09,sum(lengths)/max(.1,float(target)-silence))) if target else 1
    for f in tmp.glob('*.wav'):
        subprocess.run([ff,'-nostdin','-v','error','-n','-i',str(f),'-af',f'atempo={speed:.6f}' if speed>1.002 else 'anull','-c:a','pcm_s24le',str(dst/f.name)],check=True)
    (folder/'pacing.json').write_text(json.dumps(dict(seconds=target,speech=lengths,silence=silence,speed=speed),indent=2),'utf-8')
if __name__=='__main__':
    if sys.argv[1]=='record':record(Path(sys.argv[2]),Path(sys.argv[3]),sys.argv[4],sys.argv[5])
    elif len(sys.argv)>2:phrases(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3])
    else:score(Path(sys.argv[1]))


"""Original wind, sea and plucked tones. No borrowed audio."""
import sys, wave
import numpy as np
from pathlib import Path
sr=48000
folder=Path(sys.argv[1]);folder.mkdir(exist_ok=True,parents=True)
x=np.arange(sr*32)/sr
a=np.zeros((len(x),2))
rng=np.random.default_rng(295)
for k in range(2):
    n=rng.normal(0,1,len(x))
    sea=np.convolve(n,np.hanning(190)/62,'same')
    hiss=np.convolve(n,np.hanning(10)/7,'same')
    high=np.zeros(len(x))
    for p in [1.2,5.5,9.8,13.3,18.4,23.5,26.7,30.7]:
        high+=np.exp(-((x-p-k*.15)/1.4)**2)
    a[:,k]=(.15*sea+.036*hiss)*(.22+high**1.55)
def play(t,key,d,vol,pan=.5,pad=False):
    v=x[:int(sr*d)]; hz=440*2**((key-69)/12)
    p=2*np.pi*hz*v+.018*np.sin(v*2*np.pi*5)
    if pad:
        y=np.sin(p)+.21*np.sin(p*2+.19)+.2*np.sin(p*1.006)
        e=np.sin(v*np.pi/d)**1.4
    else:
        y=np.sin(p)+.45*np.sin(2.005*p)*np.exp(-1.4*v)+.24*np.sin(3.004*p)*np.exp(-4*v)+.3*np.sin(4.012*p)*np.exp(-9*v)
        e=(1-np.exp(-139*v))*np.exp(-5*v/d)*np.minimum(1,(d-v)*25)
    y*=e*vol
    i=round(t*sr)
    n=min(len(a)-i,len(v))
    a[i:i+n]+=y[:n,None]*np.sqrt([1-pan,pan])
for t,k in [(0,38),(4.2,34),(8.35,36),(12,38),(17,41),(21.3,36),(25.2,34),(27.8,38)]:
    play(t,k,5.8,.069,.37,True);play(t,k+7,5.2,.051,.61,True);play(t+.4,k+24,4,.026,.22,True)
for t,k in [(.14,74),(.32,69),(1.5,65),(3.2,62),(4.91,58),(5.13,65),(6.4,70),(7.55,72),(9.08,67),(9.2,72),(10.26,77),(11.25,79),(12,77),(13.03,69),(13.1,74),(14.39,81),(16,77),(18.16,72),(18.45,69),(19.14,65),(21.62,65),(22.33,67),(23.04,72),(24.5,62),(26.08,65),(26.31,70),(27.55,74),(28.56,79),(29.28,81),(30.04,74)]:
    play(t,k,2.7,.127,.5+.26*np.sin(t))
for delay,g in [(.143,.17),(.342,.12),(.738,.07)]:
    p=int(delay*sr);a[p:]+=a[:-p,::-1]*g
a*=np.clip(x/.18,0,1)[:,None]*np.clip((32-x)/1.13,0,1)[:,None]
a=.874*np.tanh(2.5*a)
with wave.open(str(folder/'sound.wav'),'wb') as f:
    f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((a*32767).astype('<i2').tobytes())

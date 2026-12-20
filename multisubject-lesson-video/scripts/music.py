"""Synthesize the score and synchronized foley locally. No source recordings."""
import numpy as np
import sys,wave
from pathlib import Path
sr=48000
out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
audio=np.zeros((32*sr,2))
random=np.random.default_rng(261219)
def add(t,y,pan=0):
    i=round(t*sr);n=min(len(y),len(audio)-i)
    if n>0: audio[i:i+n] += y[:n,None]*np.sqrt([.5-pan*.42,.5+pan*.42])
def note(t,midi,d=.48,gain=.13,pan=0,kind=0):
    x=np.arange(round(d*sr))/sr
    hz=440*2**((midi-69)/12)
    phase=2*np.pi*hz*x
    if kind==0:
        sound=np.sin(phase)+.23*np.sin(2.004*phase)*np.exp(-8*x)+.12*np.sin(3.01*phase)*np.exp(-20*x)
        env=(1-np.exp(-270*x))*np.exp(-5*x/d)
    elif kind==1:
        sound=np.sin(phase)+.27*np.sin(2*phase)+.12*np.sin(3*phase)
        env=(1-np.exp(-65*x))*np.exp(-4*x/d)
    else:
        sound=np.sin(phase)+.27*np.sin(2.01*phase)+.08*np.sin(3*phase)
        env=(1-np.exp(-28*x))*np.sin(np.pi*x/d)**1.5
    add(t,sound*env*gain*np.minimum(1,(d-x)*120),pan)
def fx(t,d,f1,f2,gain,pan=0,noise=0):
    x=np.arange(int(sr*d))/sr
    phase=2*np.pi*(f1*x+(f2-f1)*x*x/(2*d))
    a=random.normal(size=len(x))
    a=np.convolve(a,np.ones(15)/15,mode='same')
    w=np.sin(np.pi*(x/d)**.65)**2
    add(t,(np.sin(phase)*(1-noise)+noise*a)*gain*w,pan)
for k,(a,b,c,d) in enumerate([(50,57,62,66),(45,52,61,64),(47,54,62,66),(43,50,59,62),
                               (50,57,62,66),(45,52,61,64),(43,50,59,62),(45,52,61,64),
                               (47,54,62,66),(43,50,59,62),(50,57,62,66),(45,52,61,64),
                               (43,50,59,62),(45,52,61,64),(50,57,62,66),(50,57,62,69)]):
    s=2*k;vol=.29 if k in (12,13) else 1
    for j,key in enumerate([b,c,d]):note(s,key,1.99,.024*vol,(j-1)*.58,2)
    note(s,a-12,1.15,.136*vol,0,1)
    if k<15:
        note(s+1.25,b-12,.7,.088*vol,0,1)
        for j,key in enumerate([b,c,d,c]):
            note(s+.25+j*.5,key,.52,.052*vol,-.36+.25*j)
            fx(s+j*.5+.02,.08,150,60,.078*vol,0,.22)
        fx(s+.52,.07,740,155,.075*vol,.5,.86)
        fx(s+1.51,.082,710,145,.07*vol,.33,.89)
# Stair hops and soft wooden impacts.
for j,key in enumerate([62,64,66,69,74]):
    t=.34+j*.62;p=.57-.24*j
    fx(t,.18,300+j*45,510+j*55,.079,p)
    fx(t+.57,.112,357,110,.18,p,.39);note(t+.62,key,.48,.19,p)
# Copy, turn and land.
for t,k in [(4.24,69),(4.42,74),(4.6,78),(4.92,81),(5.81,78),(6.52,76),(7.32,73)]:
    note(t,k,.55,.127,.18)
fx(4.32,.75,170,755,.22,-.32,.91)
fx(6.05,1.49,270,577,.29,.42,.92)
fx(7.79,.93,670,86,.21,.26,.88)
fx(8.59,.3,153,48,.36,.11,.36)
for j,n in enumerate([62,66,69,74,78]):note(8.66+j*.066,n,.86,.138,j*.3-.68)
for i in range(5):fx(8.94+i*.19,.075,360,125,.115,-.55+i*.28,.55)
fx(10.36,.21,202,68,.204,.63,.34)
for j,n in enumerate([74,71,69,66,62]):
    note(11.25+.58*j,n,.49,.159,-.58+j*.28)
    fx(11.25+.58*j,.11,460,180,.152,0,.52)
for t,n in [(14.58,66),(14.82,69),(15.21,74),(15.39,78),(15.64,81),(16.54,78),(17.24,76),
            (18.58,69),(18.84,71),(19.24,74),(20.02,78),(20.56,76),(21.02,74),(21.75,73),(22.28,69),(22.7,76),(23.48,73),(24.27,71)]:
    note(t,n,.72,.113,.16)
for j in range(3):
    fx(24.4+j,.097,1000,501,.144,-.35+j*.35,.17)
    note(24.4+j,74,.32,.056)
for j,n in enumerate([62,66,69,74,78,81,86]):note(27.85+j*.087,n,1.1,.143,-.47+j*.14)
for j,n in enumerate([81,78,74,69,74]):note(29.21+j*.26,n,1.12,.143,.37-j*.2)
for d,g in [(0.117,.099),(0.224,.058),(0.365,.031)]:
    n=round(sr*d);audio[n:]+=audio[:-n,::-1]*g
audio[-sr//2:]*=np.linspace(1,0,sr//2)[:,None]
audio=.835*np.tanh(2.2*audio)
with wave.open(str(out/'sound.wav'),'wb') as f:
    f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((audio*32766).astype('<i2').tobytes())

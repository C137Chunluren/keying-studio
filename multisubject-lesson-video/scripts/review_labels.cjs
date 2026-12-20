'use strict';
// Review hints for the same trusted local scene already approved for rendering.
// Uses only the public stage API. No writes, extra movie, browser, network or audio.
const path=require('node:path'), fs=require('node:fs');
const [stagePath,sourcePath]=process.argv.slice(2);
const root=fs.realpathSync(process.cwd()), source=fs.realpathSync(sourcePath);
if(!source.startsWith(root+path.sep)||path.extname(source)!=='.cjs')
  throw Error('Use a trusted scene in the current lesson folder');
const stage=require(path.resolve(stagePath));
const film=require(source)();
if(!Number.isInteger(film.seconds)||film.seconds<3||film.seconds>120)throw Error('Unsupported duration');
const canvas=require('@napi-rs/canvas').createCanvas(192,108),ctx=canvas.getContext('2d');
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const hz=10, windows=[],active=new Map();
const f=x=>+x.toFixed(2);
let total=0;
function inspect(g,t) {
  const arrows=[],texts=[];
  const proxy={...g,
    arrow(p,q,c=g.white,w=5,k=1){
      if(k*g.ctx.globalAlpha>=.38&&dist(p,q)>4)arrows.push({q:q.slice(),c,L:dist(p,q)});
    },
    text(p,s,size=42,c=g.white,k=1){
      const label=String(s).trim();
      if(k*g.ctx.globalAlpha>=.38&&label.length<=24&&/\d/.test(label))
        texts.push({p:p.slice(),label,size,c});
    }
  };
  film.draw(proxy,t);
  const bucket=new Map();
  for(const x of texts){
    const key=JSON.stringify([x.c,x.label]);
    bucket.set(key,bucket.has(key)?null:x);
  }
  for(const [key,x] of bucket){
    if(!x)continue; // Ambiguous duplicate labels cannot be tracked by text alone.
    const near=arrows.filter(a=>a.c===x.c).map(a=>({L:a.L,d:dist(a.q,x.p)})).sort((a,b)=>a.d-b.d)[0];
    const L=near&&near.d<=Math.max(55,x.size*1.7)?near.L:null;
    let w=active.get(key);
    if(!w||t-w.end>1.55/hz||dist(w.p,x.p)>350){
      w={label:x.label,t0:t,rows:[]};active.set(key,w);windows.push(w);
    }
    w.rows.push({t,L});w.end=t;w.p=x.p;
  }
}
const viewed={...film,draw:inspect};
for(let i=0;i<film.seconds*hz;i++)stage(ctx,viewed,i/hz,false);
const notes=[];
for(const w of windows){
  const paired=w.rows.filter(x=>x.L!==null);
  if(paired.length<3)continue;
  total++;
  const start=paired[0].t,end=paired.at(-1).t,ls=paired.map(x=>x.L);
  const lo=Math.min(...ls),hi=Math.max(...ls);
  if(end-start>=.29&&hi-lo>=Math.max(8,.06*hi)){
    notes.push({label:w.label,seconds:[f(start),f(end)],arrowPx:[f(lo),f(hi)],
       check:'数字相同而同色箭头长度变化。核对显示时段、瞬时数值和变焦比例。'});
  }
  if(w.end-end>=.6){
    notes.push({label:w.label,seconds:[f(end+1/hz),f(w.end)],
       check:'曾贴近箭头的数字仍在显示，现已脱离同色箭头。检查是否有历史位置或引线。'});
  }
}
process.stdout.write(JSON.stringify({samplesPerSecond:hz,matchedWindows:total,notes,
  limits:'只关联同色、靠近箭头端点、无同名歧义、含数字的 text。变焦、投影、引导动画可能误报。不是物理量校验，未覆盖其他文字或全部帧。'}));

'use strict';
// For an authored project scene only. Rendering never evaluates text from slides or lesson data.
const fs=require('node:fs'), path=require('node:path');
const [src,base,out,op]=process.argv.slice(2);
const file=k=>path.resolve(out,k);
const store=(p,obj)=>fs.writeFileSync(file(p),JSON.stringify(obj,null,2),{flag:'wx'});
const scene=require(path.resolve(src));
if(typeof scene!=='function') throw Error('scene.cjs must export a lesson factory function');
const doc=scene();
if(!doc.title||typeof doc.draw!=='function'||!Array.isArray(doc.lines)||doc.lines.length<1||doc.lines.length>40)throw Error('Expected title, lines and draw(g,t)');
const lines=doc.lines.map((v,i)=>{
  if(typeof v==='string')v={text:v};
  if(!v||typeof v.text!=='string'||!v.text.trim()||v.text.includes('\n'))throw Error('Line '+(i+1)+' needs one subtitle text');
  return {text:v.text,spoken:v.spoken||v.text,gap:v.gap??.3,voice:v.voice||'像在答疑，短句连贯，重音放在要观察的对象上。'};
});
  function align(scene,clock){
    const f=scene(),starts=clock.events.map(v=>v.start),ends=clock.events.map(v=>v.end);
    const seconds=Math.max(3,Math.ceil(clock.duration+.15));
    const shots=clock.events.map(({text},i)=>[i?starts[i]:0,f.lines[i].action||'镜头 '+(i+1),text]);
    return {title:f.title,seconds,shots,draw(g,t){
      const elapsed=t-starts[g.j],span=Math.max(.01,ends[g.j]-starts[g.j]),u=g.clamp(elapsed/span);
      f.draw({...g,starts,ends,seconds,u},t);
    }};
  }
if(op==='prepare'){
  const canvas=require('@napi-rs/canvas').createCanvas(320,180);
  const stage=require(path.join(base,'scripts','stage.cjs'));
  // Validate the authored callbacks and their cue indices before allocating the voice model.
  const total=Number(doc.seconds||lines.length*5);
  if(!Number.isFinite(total)||total<=0)throw Error('seconds must be a positive number');
  const step=total/lines.length;
  const events=lines.map((v,i)=>({text:v.text,start:i*step,end:(i+.89)*step}));
  const draft=align(scene,{duration:total-.15,events});
  const ctx=canvas.getContext('2d');
  for(const event of events){
    for(const t of [event.start,event.start+step*.55,event.end])stage(ctx,draft,t);
  }
  store('intent.json',{title:doc.title,actions:doc.lines.map(v=>v.action||''),lesson:doc.lesson||{},seconds:doc.seconds||null,score:doc.score!==false});
  store('narration.json',{group:'04',style:doc.style||'自然、清晰的普通话，语气亲切，像大学教师在身旁一边指图一边解释。',speaker:doc.speaker||'Vivian',lines});
}else if(op==='film'){
  const audio=JSON.parse(fs.readFileSync(file('sound/cues.json'),'utf8'));
  if(audio.events.length!==lines.length||audio.events.some((v,i)=>v.text!==lines[i].text))throw Error('Scene and speech mismatch');
  const engine=path.join(base,'scripts','shoot.cjs');
  const source='function lesson(){return ('+align.toString()+')(('+scene.toString()+'),'+JSON.stringify(audio)+')}';
  fs.writeFileSync(file('timed.cjs'),'module.exports = '+source+';',{flag:'wx'});
  const child=require('node:child_process').spawnSync(process.execPath,[engine,file('timed.cjs'),file('motion'),'--mp4'],{windowsHide:true,stdio:'inherit'});
  if(child.status!==0)throw Error('Scene rendering failed');
}else throw Error('unknown action');


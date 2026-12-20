// Original short: two identical staircases. Run with Node and @napi-rs/canvas.
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const fs=require('fs'),path=require('path'),{once}=require('events'),{spawn}=require('child_process');
const fps=30, seconds=32, W=1080,H=1920, TAU=2*Math.PI;
const c=createCanvas(W,H),g=c.getContext('2d');
const problem=process.env.LESSON_LAYERS===undefined?10:Number(process.env.LESSON_LAYERS);
if(!Number.isInteger(problem)||problem<6||problem>15)throw Error("LESSON_LAYERS must be an integer in [6,15].");
const answer=problem*(problem+1)/2;
const cnN=n=>n<10?'零一二三四五六七八九'[n]:(n===10?'十':'十'+cnN(n-10));
const navy='#142F43', ink='#152E3E',paper='#FFF9E9',blue='#177C91',ocean='#095972',orange='#EB602D',gold='#FFCB51';
const cn='"Microsoft YaHei"',num='"Arial Rounded MT Bold"';
let t=0;
const sat=x=>Math.max(0,Math.min(1,x)), smooth=x=>sat(x)**2*(3-2*sat(x)),r=(a,b)=>smooth((t-a)/(b-a)),mix=(a,b,x)=>a+(b-a)*x;
const span=(a,b,f=.26)=>r(a,a+f)*(1-r(b-f,b)),sin=Math.sin,cos=Math.cos;
const on=(alpha,fn)=>{if(alpha<=.001)return;g.save();g.globalAlpha*=sat(alpha);fn();g.restore()};
function line(x,y,x1,y1,col=ink,w=5){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()}
function disk(x,y,rad,col,stroke='',w=3){g.fillStyle=col;g.beginPath();g.arc(x,y,rad,0,TAU);g.fill();if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}}
function rect(x,y,w,h,col,rad=0,stroke='',lw=3){g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,rad);g.fill();if(stroke){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke()}}
function poly(pts,fill,stroke='',w=3){g.beginPath();for(const [i,p] of pts.entries())i?g.lineTo(...p):g.moveTo(...p);g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}}
function label(s,x,y,size,col=ink,font=cn,bold=true,align='center',max=960){g.textBaseline='middle';g.textAlign=align;g.fillStyle=col;g.font=(bold?'bold ':'')+size+'px '+font;g.fillText(s,x,y,max)}
function math(s,x,y,size,col=ink,max=940){label(s,x,y,size,col,num+', '+cn,false,'center',max)}
function sparkle(x,y,a,color){g.save();g.translate(x,y);g.rotate(t*1.4);poly([[0,-a],[a*.22,-a*.2],[a,0],[a*.22,a*.2],[0,a],[-a*.22,a*.2],[-a,0],[-a*.22,-a*.2]],color);g.restore()}
function burst(x,y,start,color,scale=1){
 const u=(t-start)/.6;if(u<0||u>1)return;on((1-u)**.64,()=>{for(let i=0;i<10;i++){let a=i*TAU/10+.15,k=(20+115*u)*(i%2?.8:1.2)*scale;let px=x+k*cos(a),py=y+k*sin(a)+38*u*u;line(px,py,px+16*(1-u)*cos(a),py+16*(1-u)*sin(a),i%3?color:gold,7*(1-u)+1)}})
}
let seed=52;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const bg=createCanvas(W,H);let b=bg.getContext('2d');
b.fillStyle=paper;b.fillRect(0,0,W,H);
for(let x=-20;x<W+1;x+=56)for(let y=-10;y<H+1;y+=56){b.fillStyle='#9FB9AC66';b.beginPath();b.arc(x,y,1.9,0,TAU);b.fill()}
for(let j=0;j<70000;j++){b.fillStyle=rand()<.6?'#87673c0b':'#fffdf441';b.fillRect(rand()*W,rand()*H,rand()*2.4,.9+rand())}
b.fillStyle='#ECDDB499';b.fillRect(0,0,W,16);b.fillStyle='#243C50';b.fillRect(0,0,446,16);b.fillStyle='#EA6B3D';b.fillRect(446,0,90,16);
function block(x,y,u,type,heat=0){
 const size=u-4,d=Math.max(3,u*.065),q=u*.12;let base=type?orange:blue,shade=type?'#BB4C28':'#0B5970';
 rect(x+2,y+3,size,size,shade,q,navy,Math.max(2,u*.033));
 rect(x+2,y+2,size,size-d,base,q,navy,Math.max(2,u*.033));
 line(x+u*.15,y+u*.12,x+u*.76,y+u*.12,'#FFFFFF67',Math.max(2,u*.045));
 if(type){line(x+u*.35,y+u*.57,x+u*.59,y+u*.33,'#FFDBACAA',u*.05);line(x+u*.46,y+u*.6,x+u*.63,y+u*.43,'#FFDBACAA',u*.04)}
 else {disk(x+u*.47,y+u*.48,u*.048,'#90DCCDB7')}
 if(heat>0)on(heat,()=>rect(x+4,y+4,u-8,u-10,'#FFED9D5C',q,'#FFFCBC',6))
}
function figure(x,y,scale,face,walk=0,air=0,raise=0,look=0){
 g.save();g.translate(x,y);g.scale(scale*face,scale);
 const bend=7*air, bob=2*sin(t*4)+3*walk*walk-bend;
 let ankle=-4;
 for(let i of [-1,1]){
  let footx=i*(19+walk*13)-i*air*6+walk*8,footy=ankle-Math.max(0,i*walk)*14-air*(i>0?19:6);
  let kneex=footx*.6+air*14+9, kneey=(footy-50)/2;
  line(i*9,-54+bob,kneex,kneey,ink,12);line(kneex,kneey,footx,footy-6,ink,11);
  rect(footx-10,footy-11,27,12,ink,6);line(footx-6,footy-2,footx+13,footy-2,'#C07C41',3)
 }
 g.translate(0,bob);
 const wind=sin(t*8)*5;
 poly([[-14,-86],[-62,-91+wind],[-51,-79+wind],[-66,-73+wind],[-18,-72]],'#F17439',ink,4);
 for(let i of [-1,1]){
  const h=i>0?raise:air*.7;
  const hx=i*(36+10*air+11*h)-walk*15*i,hy=-46-air*27-h*68,elx=i*(35+6*h)-walk*7*i,ely=-64-h*9-air*10;
  line(13*i,-77,elx,ely,ink,11);line(elx,ely,hx,hy,ink,10);disk(hx,hy,10,gold,ink,4)
 }
 rect(-21,-91,42,45,'#23877F',15,ink,5);rect(-22,-62,44,15,navy,5);rect(-7,-60,14,10,'#F5B74F',3);
 rect(-25,-92,51,13,'#F37841',6,ink,4);
 g.translate(0,-115);g.rotate(look+walk*.06);
 rect(-35,-30,72,55,'#F0CA8D',22,ink,5);rect(-29,-26,67,45,'#FFE7B7',19,ink,3);
 const blink=(t%3.45)<.105&&t>.2;
 for(let e of [-6,22])if(blink)line(e-4,-4,e+4,-4,ink,4);else {disk(e,-6,5,ink);disk(e+1,-8,1.4,'white')}
 disk(31,3,4,'#EE9B6F');g.beginPath();g.moveTo(5,4);g.quadraticCurveTo(10,10,16,3);g.strokeStyle=ink;g.lineWidth=3;g.stroke();
 g.beginPath();g.arc(-1,-22,40,Math.PI,TAU);g.closePath();g.fillStyle=gold;g.fill();g.strokeStyle=ink;g.lineWidth=5;g.stroke();
 rect(-43,-27,95,12,'#F9AE24',5,ink,4);line(-5,-56,-5,-34,'#FFF3B9',6);
 rect(-14,-64,17,36,gold,6,ink,3);
 g.restore()
}
const X=186,Y=820,U=116,B=1400;
function actor() {
 let x=921,y=B,air=0,wave=0,step=0,face=-1,scale=.96;
 if(t<3.55){
 let v=Math.min(5,Math.max(0,t-.34)/.62),n=Math.floor(v),f=v-n;
 const pts=[921,708,592,476,360,244];
 x=mix(pts[n],pts[Math.min(n+1,5)],smooth(f));air=sin(Math.PI*f);y=B-U*(n+smooth(f))-92*air;
 step=sin(f*TAU); }
 else if(t<8.75){x=244;y=Y;face=1;wave=r(3.84,4.32)*(1-r(8.24,8.66));}
 else if(t<10.42){let f=sat((t-8.75)/1.67);let j=sat((f-.61)/.39);x=mix(244,826,sat(f/.61))+122*smooth(j);y=Y+j*j*580-104*sin(j*Math.PI)-11*Math.abs(sin(f*TAU*4))*(1-j);air=sin(j*Math.PI);face=1;step=sin(f*TAU*4)}
 else {x=948;y=B;wave=r(10.7,11.12)*(1-r(13.9,14.2))+.88*span(17.3,19)+span(21.3,23.5)+span(27.9,31.7);step=0}
 if(t>3.5&&t<3.75)face=1;
 on(.15+.08*(1-air),()=>rect(x-32,y+2,64,8,ink,6));
 figure(x,y,scale,face,step,air,wave,-.12*wave+.035*sin(t*3))
}
function dimension(n,u,y,alpha,letters=false){
 on(alpha,()=>{
 const L=X-27,R=X+u*(n+1),TY=y-54;
 line(X,TY,R,TY,ink,4);for(let x of [X,R])line(x,TY-13,x,TY+13,ink,5);
 const tx=letters?'n + 1':String(n+1);rect(534-74,TY-31,148,62,paper,12);math(tx,534,TY,50,navy);
 line(L,y,L,B,ink,4);for(let j of [y,B])line(L-12,j,L+12,j,ink,5);
 rect(L-56,(y+B)/2-34,77,68,paper,8);math(letters?'n':String(n),L-18,(y+B)/2,47,navy)
 })
}
function stairs(n,flip,glow=-1){
 let u=696/(n+1),y=B-u*n;
 for(let i=0;i<n;i++)for(let j=0;j<=i;j++) {
   const h=(glow===(flip?n-1-i:i))?.95:0;
   block((j-n/2)*u,(i-n/2)*u,u,flip,h)
 }
}
function diagram(n,alpha,copy,letters=false){
 const u=696/(n+1),y=B-n*u;
 on(alpha,()=>{
  line(113,B+5,993,B+5,ink,6);line(134,B+17,226,B+17,'#BDB193',3);line(810,B+19,962,B+19,'#BDB193',3);
  let glow=(t>=11.25&&t<14.15)?Math.min(4,Math.floor((t-11.25)/.58)):-1;
  g.save();g.translate(X+n*u/2,B-n*u/2);stairs(n,0,glow);g.restore();
  if(n===5)on(1-r(4.12,4.6),()=>{for(let i=0;i<5;i++){let z=Y+(i+.5)*U;math(String(i+1),X-48,z,45,navy)}})
  let fly=0,turn=1,drop=1;
  if(n===5){fly=r(4.4,5.95);turn=r(6.05,7.58);drop=r(7.73,8.67)}
  on(copy,()=>{
   const dx=X+n*u/2+u*fly,dy=B-n*u/2-510*fly*(1-drop);
   const s=1-.34*fly*(1-drop);
   g.save();g.translate(dx,dy);g.rotate(turn*Math.PI);g.scale(s,s);stairs(n,1,glow);g.restore()
  })
  if(n===5){burst(875,1390,8.62,orange);burst(870,828,8.62,orange);burst(234,824,8.62,blue)}
  const dim=n===5?span(10.13,23.98):r(27.48,27.9);
  dimension(n,u,y,dim,letters)
 })
}
const titles=[
 [-1,4.04,'楼梯一共有几块砖？'],[4.04,8.66,'复制一份，再转半圈'],[8.66,11.1,'两份，刚好拼满！'],
 [11.1,14.55,'每行都是 6 块'],[14.55,18.6,'一份，要除以 2'],[18.6,21.77,'换成 n 层也一样'],[21.77,24.18,'所以，前 n 项的和…'],
 [24.18,27.9,'试一试，'+problem+' 层呢？'],[27.9,32.8,problem+' 层，一共 '+answer+' 块']
];
const sub=[
 [0,4.02,'从上往下，每层多一块。'],
 [4.02,6.02,'把这一份记作 S，复制一份。'],
 [6.02,8.72,'橙色楼梯转半圈，放进空位。'],
 [8.72,11.12,'现在，长方形里有两份楼梯。'],
 [11.12,14.53,'一共五行，每行六块。'],
 [14.53,18.56,'三十块平分成两份，每份十五块。'],
 [18.56,21.77,'每行都比层数多一块，共 n 行。'],
 [21.77,24.18,'两份拼成长方形，一份取一半。'],
 [24.18,27.9,'想一想，拼完以后每行几块？'],
 [27.9,32,cnN(problem)+'行，每行'+cnN(problem+1)+'块，再取一半。']
];
function reveal(a,b,fn){const alpha=span(a,b,.24);on(alpha,()=>{g.save();g.translate(0,(1-alpha)*19);fn();g.restore()})}
function formula(s,y,size=80,color=ink){math(s,534,y,size,color,929)}
function render(i){
 t=i/fps;g.drawImage(bg,0,0);g.lineJoin='round';g.lineCap='round';
 g.save();g.translate(80,117);g.rotate(-.07);
 rect(-4,-4,41,43,gold,8,ink,3);line(4,29,26,7,ink,4);line(14,30,29,15,ink,4);g.restore();
 label('小禾的数学工地',146,137,36,navy,cn,true,'left');math('01',952,141,39,blue);
 for(let [a,b,s] of titles)reveal(a,b,()=>label(s,534,264,84,ink,cn,true,'center',948));
 on(1-r(23.84,24.17),()=>diagram(5,1,r(4.31,4.55)*(1-.83*span(15.05,18.54)),t>=18.58));
 on(r(24.17,24.54),()=>diagram(problem,1,r(27.67,28.12)));
 actor();
 reveal(-1,4.04,()=>{formula('1 + 2 + 3 + 4 + 5 = ?',457,78);line(120,531,783,531,blue,7);line(873,530,943,530,orange,7)});
 reveal(4.19,7.94,()=>{math('S',121,976,80,blue);line(124,1028,160,1028,blue,6)})
 reveal(5.4,7.9,()=>{let a=6.1+(t-5.3)*1.3;for(let j=0;j<3;j++){let z=a+j*2.08;sparkle(534+282*cos(z),590+225*sin(z),16+4*sin(t*5+j),j===2?gold:orange)}})
 reveal(8.7,11.1,()=>{
 math('S',286,471,110,blue);math('+',392,468,83);math('S',492,471,110,orange);math('=',613,468,83);math('2S',761,471,112,ink);
 });
 reveal(11.1,14.55,()=>{let k=Math.min(5,Math.max(1,Math.floor((t-11.25)/.58)+1));
 math(String(k),328,428,97,blue);math('+',439,428,78);math(String(6-k),539,428,97,orange);math('= 6',710,428,92);
 formula('2S = 5 × 6 = 30',576,70,ink)});
 reveal(14.55,18.6,()=>{formula('S = 30 ÷ 2',437,82);on(r(15.18,15.52),()=>{rect(362,530,344,125,gold,20,ink,5);formula('15',591,100);burst(710,581,15.48,orange,.75)})});
 reveal(18.6,21.77,()=>{formula('1 + 2 + · · · + n = S',430,75,blue);formula('2S = n × (n + 1)',575,79,ink)});
 reveal(21.77,24.18,()=>{formula('1 + 2 + · · · + n',394,66,blue);formula('= n × (n + 1) ÷ 2',556,79);line(198,625,864,625,orange,7)});
 reveal(24.18,27.9,()=>{formula('1 + 2 + · · · + '+problem+' = ?',448,73);for(let j=0;j<3;j++){disk(467+j*67,590,18,t<25.33+j*.99?orange:'#E0DACC',ink,3)}})
 reveal(27.9,32.7,()=>{formula(problem+' × '+(problem+1)+' ÷ 2',406,79);rect(367,491,334,128,gold,24,navy,5);formula('= '+answer,555,84);burst(380,544,28.17,orange,.7);burst(690,544,28.17,blue,.7)});
 for(const [a,b,s] of sub)on(span(a-.09,b,.14),()=>label(s,530,1544,49,navy,cn,true,'center',942));
 line(82,1665,990,1665,'#DFDECD',5);line(82,1665,82+908*t/seconds,1665,blue,6);disk(82+908*t/seconds,1665,8,blue);
 label('图解数学',82,1723,34,'#627974',cn,false,'left');
 label('等差数列  /  从 1 加到 n',982,1723,34,'#627974',cn,false,'right');
}
function timing(sec){const x=Math.round(sec*1000);return '00:00:'+String(Math.floor(x/1000)).padStart(2,0)+','+String(x%1000).padStart(3,0)}
async function build(){
 let out=path.resolve(process.argv[2]||'preview');fs.mkdirSync(out,{recursive:true});
 let frames=process.argv.slice(3).map(Number);
 if(frames.length){for(let d of frames){render(Math.round(d*fps));fs.writeFileSync(path.join(out,'f'+d+'.jpg'),c.toBuffer('image/jpeg',87))}return}
 const ff=process.env.FFMPEG_BINARY;if(!ff)throw new Error("FFMPEG_BINARY required");
 const enc=spawn(ff,['-nostdin','-v','error','-n','-f','rawvideo','-s',W+'x'+H,'-pix_fmt','rgba','-framerate',String(fps),'-i','pipe:0','-i',path.join(out,'sound.wav'),'-c:v','libx264','-preset','veryfast','-threads','5','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',path.join(out,'两份楼梯的秘密.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const done=once(enc,'close');
 for(let i=0;i<seconds*fps;i++){
   render(i);
   if(!enc.stdin.write(Buffer.from(c.data())))await once(enc.stdin,'drain');
 }
 enc.stdin.end();const [code]=await done;if(code)throw Error("Encoding error "+code);
 fs.writeFileSync(path.join(out,'两份楼梯的秘密.srt'),sub.map(([a,b,s],i)=>[i+1,timing(a)+' --> '+timing(b),s].join('\n')).join('\n\n')+'\n');
}
build().catch(e=>{console.error(e);process.exitCode=1});

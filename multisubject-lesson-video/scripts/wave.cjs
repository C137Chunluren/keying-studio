// The Great Wave, The Met JP2972. Original camera cuts, teaching cues and score.
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const fs=require('fs'),path=require('path'),{once}=require('events'),{spawn}=require('child_process');
const out=path.resolve(process.argv[2]), req=JSON.parse(fs.readFileSync(process.argv[3],'utf8').replace(/^\uFEFF/,''));
const imagePath=process.argv[4],W=1080,H=1920, FPS=30, N=32;
const critical=['opening','look','first','second','reveal','frame','ask','answer','question','principle','meaning'];
if(req.template!=='wave'||critical.some(k=>typeof req[k]!=='string'||Array.from(req[k]).length<1||Array.from(req[k]).length>22||/[\r\n]/.test(req[k])))throw Error('请核对任务卡字段和每行字数（1—22）');
const c=createCanvas(W,H),g=c.getContext('2d');let t=0,img;
const red='#e05d3f',w='#fff3dc',navy='#112437',sage='#9CC7BD',ink='#102938';
const cn='STZhongsong',sans='Microsoft YaHei';
function clamp(u){return Math.max(0,Math.min(1,u))}
const ease=u=>clamp(u)**2*(3-2*clamp(u)), ramp=(a,b)=>ease((t-a)/(b-a));
const fade=(a,b)=>ramp(a,a+.25)*(1-ramp(b-.18,b));
const lerp=(a,b,x)=>a+(b-a)*x;
function op(a,fn){if(a<=0)return;g.save();g.globalAlpha*=a;fn();g.restore()}
function rect(x,y,a,b,col){g.fillStyle=col;g.fillRect(x,y,a,b)}
function txt(s,x,y,size=62,col=w,font=cn,align='center',mw=934,bold=false){g.font=(bold?'bold ':'')+size+'px "'+font+'"';g.textAlign=align;g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y,mw)}
function line(x,y,u,v,color=w,z=2){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=z;g.stroke()}
function pt(x,y,s,color){g.beginPath();g.arc(x,y,s,0,2*Math.PI);g.fillStyle=color;g.fill()}
function tag(k,x,y,size=64){rect(x,y,size,size,red);txt(k,x+size/2,y+size/2,size*.62,w,cn)}
function art(x,y,a,b,cx,cy,span){
 const sourceH=span*b/a;
 const x1=Math.max(0,Math.min(2000-span,cx-span/2)),y1=Math.max(0,Math.min(1350-sourceH,cy-sourceH/2));
 g.drawImage(img,x1,y1,span,sourceH,x,y,a,b);
 return (px,py)=>[x+(px-x1)*a/span,y+(py-y1)*a/span];
}
function ring(x,y,rx,ry,p,rot=0){
 if(p<.001)return;
 g.beginPath();g.ellipse(x,y,rx,ry,rot,-1.7,p*Math.PI*2-1.7);g.strokeStyle='#15243790';g.lineWidth=10;g.stroke();g.lineWidth=6;g.strokeStyle='#FFDC88';g.stroke()
}
function frameBorder(x,y,bw,bh){
 for(const dx of [0,bw])for(const dy of [0,bh]){
  let a=x+dx,v=y+dy;line(a,v,a+(dx?-37:37),v,w,4);line(a,v,a,v+(dy?-37:37),w,4)
 }
}
function header(k){
 const section=['看轮廓','找线索','看全画','找船只','读构图'][k];
 tag('观',72,90,58);txt('画 里 有 话',156,120,33,w,cn,'left');
 txt('0'+(k+1)+'     /     '+section,1006,121,30,sage,sans,'right');
 line(72,179,1008,179,'#BBB69C88',1.4)
}
function page(x,s){txt(x,540,316,82,w,cn,'center',944);txt(s,540,439,41,sage,sans,'center',930)}
function ticks(from,y){for(let j=0;j<3;j++)pt(490+j*50,y,11,t>from+(j+1)*1.07?'#3C5966':'#ffad7d')}
function lower(a,b){txt(a,540,1455,66,w,cn,'center',938);txt(b,540,1560,42,sage,sans,'center',930)}
function detail(t0,t1,isA){
 const q=ramp(t0+.2,t1-.18);
 const dist=isA?lerp(415,855,q):lerp(315,838,q);
 const xy=art(0,488,W,870,isA?lerp(701,660,q):lerp(1261,1386,q),isA?lerp(802,823,q):lerp(890,836,q),dist);
 let [x,y]=isA?xy(684,753):xy(1256,890);
 const p=ramp(t0+.34,t0+1.25)*(1-ramp(t0+1.42,t0+2.25));
 ring(x,y,250*p,133*p,p,-.08);
 tag(isA?'甲':'乙',56,542,82);
 if(isA){page(req.look,'跟着这段白色轮廓走。');op(ramp(6.03,6.52),()=>lower('浪尖',req.first))}
 else{page('再看乙。','把视线移到更远的地方。');op(ramp(9.96,10.45),()=>lower('雪顶',req.second))}
}
function whole(y=570){const xy=art(0,y,W,729,1000,675,2000);return xy}
function display(i){
 t=i/FPS;g.lineCap='round';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 rect(0,0,W,H,navy);
 const k=t<4.9?0:t<13?1:t<18?2:t<26?3:4;header(k);
 if(t<4.9){
  txt(req.opening,540,300,81,w,cn,'center',924);
  const a=ramp(0,4.95);
  art(46,420,988,496,692,795,lerp(530,415,a));
  art(46,945,988,496,1255,890,lerp(385,302,a));
  tag('甲',71,445,80);tag('乙',71,970,80);
  frameBorder(46,420,988,496);frameBorder(46,945,988,496);
  txt('先选一个，再找画里的证据。',540,1534,45,sage,sans);
  ticks(.94,1645)
 }else if(t<9.05){detail(4.9,9.05,true)}
 else if(t<13){detail(9.05,13,false)}
 else if(t<18){
  page(req.reveal,'葛饰北斋    《神奈川冲浪里》');
  const xy=whole();
  let [x,y]=xy(1257,912);ring(x,y,71,54,ramp(13.22,14.25));
  op(ramp(14.3,14.97),()=>{let [a,b]=xy(674,798);ring(a,b,95,71,1);tag('甲',a-30,b-144,52);tag('乙',x-26,y-135,52)});
  lower('一动，一静。',req.frame)
 }else if(t<26){
  page(req.ask,t<21.96?'沿着木色的细线，从左往右找。':'哪一艘最容易被漏掉？');
  const xy=whole();
  const places=[[318,845,126,49,.47],[1180,1196,190,49,.15],[1574,896,183,48,-.43]];
  places.forEach(([cx,cy,w,h,rot],idx)=>{
   const [x,y]=xy(cx,cy),z=ramp(21.58+idx*.71,22.07+idx*.71);
   op(z,()=>{ring(x,y,w,h,z,rot);tag(String(idx+1),x-24,y-(idx===2?156:122),55)})
  });
  if(t<21.64)ticks(18.12,1515);
  op(fade(23.27,26.04),()=>txt(req.answer,540,1498,60,w));
 }else{
  page(req.question,'想想浪、船与山，哪一个离我们更近。');
  const z=ramp(26,29);
  art(0,555,W,729,lerp(1015,1000,z),lerp(702,675,z),lerp(1680,2000,z));
  op(ramp(27.34,28.18),()=>lower(req.principle,req.meaning))
 }
 if(t<13)txt('葛饰北斋   /   木版画局部',540,1756,31,'#B3C3BF',sans);
 else {line(72,1677,1008,1677,'#BBB69C88',1.4);txt('葛饰北斋   《神奈川冲浪里》    约 1830—1832 年',540,1741,32,w);txt('The Metropolitan Museum of Art    /    JP2972    /    Public Domain',540,1804,26,sage,'Georgia')}
 for(const j of [4.9,9.05,13,18,26])if(Math.abs(t-j)<.115)op(.88*(1-Math.abs(t-j)/.115),()=>rect(0,0,W,H,'#101F31'));
 op(ramp(31.61,32),()=>rect(0,0,W,H,'#0c1d29'))
}
function tc(s){const x=Math.round(s*1000);return '00:00:'+String(Math.floor(x/1000)).padStart(2,'0')+','+String(x%1000).padStart(3,'0')}
async function main(){
 fs.mkdirSync(out,{recursive:true});img=await loadImage(imagePath);
 if(img.width!==2000||img.height!==1350)throw Error('This camera plan uses JP2972 at 2000 x 1350 pixels');
 const pts=process.argv.slice(5).map(Number);
 if(pts.length){for(const v of pts){display(Math.round(v*FPS));fs.writeFileSync(path.join(out,'f'+v+'.jpg'),c.toBuffer('image/jpeg',89))}return}
 const enc=spawn(process.env.FFMPEG_BINARY,['-nostdin','-v','error','-n','-f','rawvideo','-s',W+'x'+H,'-pix_fmt','rgba','-framerate',String(FPS),'-i','pipe:0','-i',path.join(out,'sound.wav'),'-c:v','libx264','-preset','veryfast','-threads','5','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',path.join(out,'浪里有几座山.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const done=once(enc,'close');
 for(let i=0;i<N*FPS;i++){display(i);if(!enc.stdin.write(Buffer.from(c.data())))await once(enc.stdin,'drain')}
 enc.stdin.end();const [exit]=await done;if(exit)throw Error("Encoding failed");
 const cues=[[0,4.8,req.opening+'\n先选一个，再找画里的证据。'],[4.94,6.1,req.look],[6.15,9,req.first],[9.1,10,'再看乙。'],[10.1,12.9,req.second],[13.04,17.9,req.reveal+'\n'+req.frame],[18.08,21.9,req.ask+'\n沿着木色的细线，从左往右找。'],[22,23.23,'哪一艘最容易被漏掉？'],[23.36,25.9,req.answer],[26.04,27.48,req.question],[27.6,31.7,req.principle+'\n'+req.meaning]];
 fs.writeFileSync(path.join(out,'浪里有几座山.srt'),cues.map(([a,b,s],i)=>[i+1,tc(a)+' --> '+tc(b),s].join('\n')).join('\n\n')+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})

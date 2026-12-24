(()=>{try{
'use strict';
let cv=document.createElement('canvas'), g=cv.getContext('2d',{alpha:false}), W=1280,H=720,
 {sin,cos,PI,abs,sqrt,min,max,pow,floor,atan2}=Math, TAU=2*PI, paper='#fff4d5', ink='#12252b',mint='#4ffad2',red='#ff4e2c',
 sat=x=>max(0,min(1,x)),lerp=(a,b,x)=>a+(b-a)*x,ramp=(a,b,t)=>sat((t-a)/(b-a)),smooth=x=>x*x*(3-2*x),s=(a,b,t)=>smooth(ramp(a,b,t)),
 beat=(a,b,t,w=.24)=>s(a,a+w,t)*s(b,b-w,t),hit=(a,t,d=.3)=>t<a?0:Math.exp(-(t-a)*6/d),rnd=i=>{let k=sin(i*74.177+130.35)*8373.123;return k-floor(k)};
cv.width=W;cv.height=H;
function path(t,a){for(let i=2;i<a.length;i+=2)if(t<=a[i])return lerp(a[i-1],a[i+1],s(a[i-2],a[i],t));return a.at(-1)}
const imgs={},loadImg=async(name,src)=>{let im=imgs[name]=new Image();im.src=src;await im.decode();return im};
const pics=Promise.resolve();
function wrap(x,y,a=0,z=1,q=z){g.save();g.translate(x,y);g.rotate(a);g.scale(z,q)}
function end(){g.restore()}
function poly(p,fill,stroke,w=1,close=true){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);if(close)g.closePath();style(fill,stroke,w)}
function style(f,c,w=1){if(f){g.fillStyle=f;g.fill()}if(c){g.strokeStyle=c;g.lineWidth=w;g.stroke()}}
function line(p,c,w){poly(p,null,c,w,false)}
function disc(x,y,r,f,c,w=1,h=r){if(r<=0||h<=0)return;g.beginPath();g.ellipse(x,y,r,h,0,0,TAU);style(f,c,w)}
function box(x,y,w,h,f,r=0,c,b){g.beginPath();g.roundRect(x,y,w,h,r);style(f,c,b)}
function txt(v,x,y,size,col=paper,font='Arial',weight=700,align='center',border=0){g.font=weight+' '+size+'px '+font;g.textAlign=align;g.textBaseline='middle';if(border){g.strokeStyle='#111a20';g.lineWidth=border;g.strokeText(v,x,y)}g.fillStyle=col;g.fillText(v,x,y)}
function halo(x,y,r,col,op=1){if(r<1)return;g.save();g.globalAlpha*=op;let d=g.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,col);d.addColorStop(1,col.slice(0,7)+'00');disc(x,y,r,d);g.restore()}
function dust(t,col,n=80,wind=.8){for(let i=0;i<n;i++){let m=rnd(55+i);g.globalAlpha=(.18+.62*rnd(i*9))*(.74+.26*sin(i+t*3));let x=(rnd(i+2)*1480+t*wind*(22+65*m))%1480-80,y=740*rnd(i*3+4)+sin(i*5+t)*18-14;disc(x,y,.45+2.4*m*m,col)}g.globalAlpha=1}
function shade(amount=.4){let h=g.createRadialGradient(640,338,270,640,338,770);h.addColorStop(0,'#110b1700');h.addColorStop(1,'rgba(11,5,16,'+amount+')');box(0,0,W,H,h)}
function sparks(t,x,y,n,col='#ffd589',speed=1){if(t<0||t>.68)return;g.save();g.globalAlpha=1-s(.05,.65,t);g.globalCompositeOperation='lighter';halo(x,y,260*(1-s(0,.21,t)),'#ffb225');for(let i=0;i<n;i++){let a=rnd(i)*TAU,r=speed*(120+700*rnd(i+98))*t,dx=cos(a),dy=sin(a),l=6+27*rnd(i+4);line([x+dx*r,y+dy*r+300*t*t,x+dx*(r+l),y+dy*(r+l)+300*t*t],col,1+4*rnd(i+74))}end()}
function shadow(x,y,w,a=.48){g.save();g.translate(x,y);g.scale(1,.17);halo(0,0,w,'#180b14',a);end()}
// The little runner's feet, hands and head are keyed separately. Coordinates face right.
function runner(t,x,y,k=1,face=1,o={}){
 const pitchBlack='#0a090e', ink='#050509';
 let {hop=0,lean=0,knee=0,run=0,air=0,guard=0,look=0,pc=0,spin=0,hand=0,shock=0,eyes=0}=o;
 const phase=o.step??t*16.8,swing=sin(phase),stance=cos(phase),breath=sin(t*4.25),squash=o.squash||0;
 const bob=1.68*breath+run*(6+6*cos(phase*2-.63)),hy=-93+knee*39-bob;
 let armSwing=sin(phase-.22)*run,neckX=lean*49+run*(13+2.5*cos(2*phase-.42)),neckY=hy-64+abs(lean)*13+run*3;
 const headX=neckX+lean*16+look*7+run*4,headY=neckY-38.3+.9*sin(4.25*t-.55)+run*2.1*cos(2*phase-1.1);
 let recoil=o.recoil||0;
 const rig=o.rig;
 if(rig){Object.assign(rig,{headX,headY,neckX,neckY,hipY:hy,legs:[],arms:[]})}
 if(!o.clear)shadow(x,y+2,116*k*(1-hop*.001),.69);
 if(!rig){wrap(x,y-hop-99*k,spin,k*face,k);g.translate(0,99);g.scale(1+squash*.66,1-squash)}
 function bone(points,color=pitchBlack,w=14){
  line(points,ink,w+6);line(points,color,w);
  if(o.velvet){const d=points.map((v,i)=>v-(i%2?2.7:2.1));line(d,'#262628',w*.68);line(d,'#212123',w*.55)}
 }
 // Two-link solve with independent foot roll and hand targets.
 function hinge(a,b,c,d,l,side){
  let dx=c-a,dy=d-b,len=max(.1,Math.hypot(dx,dy)),r=sqrt(max(1,l*l-len*len*.25))/len*side;
  return [(a+c)*.5+dy*r,(b+d)*.5-dx*r]
 }
 for(let j of [-1,1]){
  let q=(phase/TAU+(j<0?.5:0)+1000)%1,f=sat((q-.39)/.61),flyStep=sin(PI*f);
  let stride=q<.39?50-q*100/.39:-50+100*smooth(f)-21*sin(TAU*f);
  let footX=lerp(j*(28+knee*13),stride,run)+air*(-30+40*j),footY=-8-run*flyStep*(39+10*cos(f*PI))-air*(32+j*17);
  if(o.velvet){
   footX+=j*(19*o.brace+6*o.slide)-7*o.brace;footY-=o.slide*max(j,0)*13
  }
  let [kx,ky]=hinge(0,hy,footX,footY,46.3,1),toe=run*(.86*flyStep-.16*cos(TAU*q))+.21*air;
  if(rig){rig.legs.push({kx,ky,footX,footY,toe});continue}
  bone([0,hy,kx,ky,footX,footY,footX+15*cos(toe),footY+15*sin(toe)],j<0?'#14121a':pitchBlack,15);if(o.velvet&&run<.36&&air<.2)box(footX-9,footY-9,37,18,ink,6)
 }
 let ax=neckX*.79,ay=neckY+14;
 function arm(j){
  let w=.5+.5*cos(phase-.42+(j<0?PI:0)),wave=o.wave||0;
  let hx=ax+23*j+10+sin(t*4+j)*2,yy=ay+71-2*breath;
  hx=lerp(hx,ax-60+119*w,run);yy=lerp(yy,ay+37-37*w-13*abs(armSwing),run);
  hx=lerp(hx,ax+34+j*48,air);yy=lerp(yy,ay-44+j*34+9*sin(t*11+j),air);
  hx=lerp(hx,ax+61+j*6-recoil*24,guard);yy=lerp(yy,ay-10+j*23,guard);
  hx=lerp(hx,ax+49+j*14,pc);yy=lerp(yy,ay+47-10*max(0,sin(37*t+j*1.68)),pc);
  if(j>0){
   hx=lerp(hx,ax+54+4*sin(12*t),hand);yy=lerp(yy,ay-48+6*cos(t*9),hand);
   hx=lerp(hx,ax+49+19*sin(19*t),wave);yy=lerp(yy,ay-50+5*cos(t*19),wave)
  }
  if(o.grasp){
   hx=lerp(hx,o.gripX+2*j,o.grasp);yy=lerp(yy,o.gripY+j*3,o.grasp)
  }
  let [ex,ey]=hinge(ax,ay,hx,yy,39.8,-1);
  if(j>0){ex=lerp(ex,ax+52,wave+hand);ey=lerp(ey,ay-8,wave+hand)}
  if(rig){rig.arms.push({ax,ay,ex,ey,hx,yy});return}
  bone([ax,ay,ex,ey,hx,yy],j<0?'#18151a':pitchBlack,13);disc(hx,yy,8.6,j<0?'#18151a':pitchBlack,ink,2);
 }
 if(rig){arm(-1);arm(1);return}
 arm(-1);bone([0,hy,neckX*.41+2,hy*.48+neckY*.52,neckX,neckY],pitchBlack,18);
 g.save();g.globalAlpha*=1-(o.bare||0);let u=neckX,v=neckY+6,F=sin(t*8+run*sin(phase))*8+10*air-12*lean;
 poly([u+5,v-7,u-34,v-14,u-66,v-4+F,u-104,v-22-F,u-85,v+6-F,u-60,v+16+F,u-31,v+4,u+5,v+10],red,'#591f21',3);
 line([u-7,v,u-31,v-5,u-63,v+5+F],'#ffad4b',3);box(u-18,v-9,36,18,red,6,'#782519',2);
 end();wrap(headX,headY,look*.29+.031*run*sin(phase-.7));if(o.velvet){
  const silk=g.createRadialGradient(-18,-26,1,-9,-17,56);
  silk.addColorStop(0,'#414143');silk.addColorStop(.55,'#1d1d20');silk.addColorStop(1,'#09090c');
  disc(0,0,34.5,silk,ink,2);
 }else{disc(0,0,39,pitchBlack,ink,4);disc(-13,-23,11,'#25242c',null,0,5)}
 let blink=beat(.8,.96,(t+.8)%2.9,.077);for(let j of [-1,1]){let a=(o.aimX??(eyes*14+13))+j*11;disc(a,o.aimY??1,4.5+shock,o.bare>.96?"#fff":paper,null,0,1.3+(1-blink)*(8+shock*3));if(guard>.3)line([a-5,-15-j*2,a+5,-15+j*2],paper,3)}
 if(shock>.1)disc(14,19,shock*5,paper);else if(o.grin){let mx=(o.aimX??15)*.77,my=16+(o.aimY??1)*.73;line([mx-6,my,mx,my+2,mx+6,my-2],paper,2.6)}end()
 if(pc>.01){wrap(ax+52,ay+53,0,pc*face,pc);g.scale(face,1);poly([-40,0,47,0,55,5,-44,5],ink,'#b5d8db',3);poly([39,-3,57,-62,67,-62,51,2],'#17252f','#d7e9da',3);line([-17,-5,30,-5],mint,4);halo(24,-17,55,'#20fed1',.46);end()}
 arm(1);end()
}
function typing(t,start,dur,word,x,y,scale=1){
 let p=ramp(start,start+dur,t),z=s(start-.2,start+.08,t);if(!z)return;wrap(x,y,0,z*scale);let w=word.length*18.1+100;g.shadowColor='#06202d66';g.shadowBlur=23;box(-w/2,-34,w,68,'#071821f5',12,'#cdf8e4',2);g.shadowBlur=0;
 txt('›',-w/2+23,-2,39,'#ff9157','Consolas');txt(word.slice(0,Math.ceil(p*word.length))+(sin(t*15)>.25?'▎':''),-w/2+48,0,33,mint,'Consolas',700,'left');end()
}




;
'use strict';
// The master artwork stays in 1280 × 720 stage units. Compose a new camera gate for every aspect ratio.
// In portrait we move the actors inside the set, then reframe the camera and set the captions separately.
const film=document.querySelector('#art')||document.querySelector('canvas'), filmCtx=film.getContext('2d',{alpha:true});
const gateView={left:0,top:0,w:W,h:H,cx:640,cy:360,compact:0,wide:0,aspect:W/H};
function projectorSize(){
 const a=innerWidth/innerHeight;
 let scale=Math.min(2,devicePixelRatio||1,2180/innerWidth,1550/innerHeight);
 film.width=Math.round(innerWidth*scale);film.height=Math.round(innerHeight*scale);
 gateView.aspect=a;
}
projectorSize();
function compose(t){
 let d=gateView,{aspect:a}=d;
 let w=min(W,H*a),h=min(H,W/a),cx=640,cy=360,P=s(1.47,.46,a),V=s(1.08,.43,a),wide=s(1.77,2.57,a);
 if(t<14.4){
  cx+=P*track(t,[[0,1],[3.4,0],[4.1,48],[4.95,152],[5.9,34],[6.41,74],[7.37,65],[8.3,44],[8.86,89],[9.19,155],[9.77,38],[11.53,36],[11.97,88],[12.54,32],[13,0]])[0];
  cy+=wide*path(t,[0,-6,3,0,4.56,22,5.4,76,7.21,47,8.41,60,9.7,26,11.36,30,13,0]);
 }else if(t<25.78){
  cx+=P*track(t,[[14.4,0],[16.26,-83],[17.39,-90],[19.4,-34],[21.14,66],[22.78,160],[23.38,144],[24.9,0]])[0];
  cy+=wide*path(t,[14.4,-40,16,0,17.5,89,21.5,97,23.67,29,24.43,3]);
 }else if(t<46.68){
  // Actual 3D camera is adjusted in lens. Keep the port establishment wide, even on a narrow phone.
  cy+=wide*path(t,[25.78,0,30,12,33,0,34.7,-34,36.6,-18,43,-32,46,0]);
 }else if(t<60.28){
  let arrive=s(58.88,60.28,t);cx-=P*118*arrive;cy-=wide*168*arrive;
 }else{
  cx-=P*118;cy-=wide*168;
 }
 // On ultra-wide screens leave headroom for the actors.
 d.left=max(0,min(W-w,cx-w*.5));d.top=max(0,min(H-h,cy-h*.5));d.w=w;d.h=h;
 d.cx=d.left+w*.5;d.cy=d.top+h*.5;d.compact=P;d.portrait=V;d.wide=wide;
 window.bottomExtra=d.top+h-720;
}
function present(){
 const d=gateView;filmCtx.globalCompositeOperation='copy';filmCtx.drawImage(cv,d.left,d.top,d.w,d.h,0,0,film.width,film.height)
}
function overlay(x,y,k=1){
 let v=gateView;
 wrap(v.left+v.w*x,v.top+v.h*y,0,k)
}
function openingText(t){
 if(t>=3.14)return;
 let v=gateView,scale=min(v.w/542,v.h/480,1.17);
 overlay(.5,.79,scale);g.globalAlpha=beat(.21,3.09,t,.48);g.shadowColor='#2b1110';g.shadowBlur=13;
 txt('The owl stole every sunrise.',0,0,37,paper,'Georgia',500,'center',4);
 txt('猫头鹰偷走了每一个日出。',0,49,24,paper,'"STSong","SimSun"',600,'center',3);end()
}
function cinemaTitles(t){
 const v=gateView,ratio=min(v.w/884,v.h/560,1);
 if(t>=34.4&&t<53.1){
  overlay(.5,1,ratio);g.translate(-640,-720);
  captions(t<(frameBase)?t-17.31:t-18.055);end()
 }
 if(t>60.145&&t<60.471){
  let q=beat(60.145,60.471,t,.149);
  halo(526,211,208*q,'#dbffed',q*.91);halo(541,215,92*q,'#ffffff',.78*q)
 }
 if(t>59.3&&t<61.41){
  let k=min(1.04,v.w/342),cx=lerp(536,v.cx,v.compact);
  typing(t,59.5,.674,'save(world)',cx,99+v.wide*23,k*(1-s(60.72,61.267,t)))
 }
 if(t>=44.52&&t<46.32){
  overlay(.5,.82,min(v.w/593,1.10));
  typing(t-17.31,27.34,.58,'portal(leaf, [me, Liezus])',0,0,1-s(28.51,28.94,t-17.31));end()
 }
}










;
'use strict';
const T=THREE,vec=(...p)=>new T.Vector3(...p),rad=PI/180,render3=makeRenderer();
function makeRenderer(){
 const canvas=document.createElement('canvas'),conf={antialias:true,alpha:true,preserveDrawingBuffer:false,powerPreference:"high-performance"};
 const gl=canvas.getContext("webgl2",conf)||canvas.getContext("webgl",conf);
 if(!gl)return {domElement:canvas,setSize(){},setClearColor(){},weak:true};
 const r=new T.WebGLRenderer({...conf,canvas,context:gl});
 const info=gl.getExtension('WEBGL_debug_renderer_info');
 r.weak=!!(info&&/SwiftShader|llvmpipe|software|basic render|softpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
 return r
}
render3.setSize(innerWidth<660?960:1280,innerWidth<660?540:720);render3.setClearColor(0,0);
const plaza=new T.Scene(), actors=new T.Scene(), camera=new T.PerspectiveCamera(34,16/9,.05,200);
function light(scene,color,power,x,y,z){let l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)}
plaza.fog=new T.FogExp2(0xffdcc3,.0245);
plaza.add(new T.HemisphereLight(0xfffaff,0xaa8cbb,1.52));
light(plaza,0xffe0af,2.55,-8,10,4);light(plaza,0xffb070,1.89,-7,4,-6);
actors.add(new T.HemisphereLight(0xfff5ee,0xd8b3b8,1.67));
light(actors,0xffefd8,2.19,3,6,4);light(actors,0xffce90,3.06,-4,3,-6);
const boxG=new T.BoxGeometry(),roundG=new T.SphereGeometry(1,26,18),smallRound=new T.SphereGeometry(1,12,9),midRound=new T.SphereGeometry(1,18,12),bushG=new T.DodecahedronGeometry(1,0),cylG=new T.CylinderGeometry(1,1,1,14),poleG=new T.CylinderGeometry(1,1,1,7),coneG=new T.ConeGeometry(1,1,8),black='#1a1421',mats={};
function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
function group(parent,...p){return add(parent,new T.Group(),...p)}
function mat(c){return typeof c==='object'?c:(mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.66}))}
const outline=new T.MeshBasicMaterial({color:0x1b1420,side:T.BackSide});
function shape(p,geom,c,x,y,z,a,b=a,d=a,trim=0){let m=add(p,new T.Mesh(geom,mat(c)),x,y,z);m.scale.set(a,b,d);if(trim){let edge=add(m,new T.Mesh(geom,outline));edge.scale.set(1+trim/a,1+trim/b,1+trim/d)}return m}
function ball(p,...a){let n=max(a[4],a[5]||0,a[6]||0);return shape(p,n>.319?roundG:n>.105?midRound:smallRound,...a)}
function cube(p,...a){return shape(p,boxG,...a)}
const up=vec(0,1,0);
function bind(m,a,b,r){let v=vec(...a),u=vec(...b).sub(v);m.position.copy(v).addScaledVector(u,.5);m.scale.set(r,u.length(),r);m.quaternion.setFromUnitVectors(up,u.normalize());return m}
function texture(w,h,fn){let canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;fn(canvas.getContext('2d'),w,h);let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
function billboard(p,w,h,x,y,z,tex){return shape(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}),x,y,z,1)}
const shadowTex=texture(128,128,c=>{let gr=c.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#240f28a8');gr.addColorStop(.4,'#2a142777');gr.addColorStop(1,'#2a142700');c.fillStyle=gr;c.fillRect(0,0,128,128)});
function floorShadow(x,z,w,h){let m=billboard(plaza,w,h,x,.015,z,shadowTex);m.rotation.x=-PI/2;return m}
const masonry=new Map(),dummy=new T.Object3D();
function prop(geom,col,x,y,z,a,b,d,rz=0,rx=0,ry=0){dummy.position.set(x,y,z);dummy.scale.set(a,b,d);dummy.rotation.set(rx,ry,rz);storeProp(geom,col)}
function stay(a,b,r,c){bind(dummy,a,b,r);storeProp(poleG,c)}
function storeProp(geom,col){dummy.updateMatrix();if(!masonry.has(geom))masonry.set(geom,[]);masonry.get(geom).push([dummy.matrix.clone(),new T.Color(col)])}
function block(...a){prop(boxG,...a)}
function shrub(x,y,z,r,col){prop(bushG,col,x,y,z,r,r*.97,r,.16,x%9,y%7)}
function townTree(x,y,z,k){
 stay([x,y,z],[x+.06,y+2.9*k,z],.105*k,'#623731');
 for(let j=0;j<6;j++){let a=rnd(j)*TAU,l=.94*rnd(j+6)*k;
 let p=[x+l*cos(a),y+(2.1+rnd(j+9))*k,z+l*sin(a)];stay([x,y+k,z],p,.056*k,'#593136');shrub(...p,.82*k,'#264e43')}
 for(let j=0;j<48;j++){let a=j*2.4,r=1.32*sqrt(j/48)*k;shrub(x+cos(a)*r,y+3.44*k-r*r*.65/k+.46*rnd(j)*k,z+sin(a)*r,k*(.3+.31*rnd(j+800)),['#d5bc45','#84943d','#5a933d','#35664b','#2c634a'][floor(j/12+rnd(j))])}}
const paintWalls=['#d4714f','#f0c57d','#f6d797','#7bb3af','#f49f61','#dc6264','#e9aa71','#fae8c6'];
function house(x,z,width,height,i){
 let wall=paintWalls[(i+2)%8],roof=i%4?'#af3d2f':'#3c4b65',sill='#ffe0ac',glass='#224163',shutter=i%3?'#2a6265':'#5d3234',y=-1.6;
 block(wall,x,y+height*.5,z-1.56,width,height,3.1);
 block('#44283b',x,-.67,z+.075,width*.81,1.65,.1);
 for(let q=-1;q<=1;q++){block('#ffaa5d',x+q*.96,-.59,z+.14,.81,1.2,.049);block('#48263b',x+q*.96,-.59,z+.21,.068,1.23,.05)}
 for(let topSide of [-1,1]){block('#6d4333',x+topSide*.431*width,-.7,z+.22,.113,1.81,.12);}
 let top=y+height;
 for(let j of [-1,1]){
 block(roof,x,top+.38,z-1.55+j*.88,width+.4,.22,2.2,0,j*.47);
 for(let a=0;a<5;a++)block(i%4?'#cd5231':'#40526b',x,top+.9-a*.206,z-1.55+j*.408*a,width+.42,.1,.13,0,j*.47)}
 block('#773a36',x,top-.09,z,width+.25,.16,3.4);
 block(sill,x,top-.25,z,width+.16,.21,.3);
 block(wall,x+width*.24,top+.84,z-1.4,.47,1.4,.5);block(roof,x+width*.24,top+1.5,z-1.4,.62,.16,.6);
 let floors=floor(height/1.87),cols=max(2,floor(width/1.24));
 for(let j=0;j<floors;j++){let v=top-1.17-j*1.86;
 for(let q=0;q<cols;q++){let u=x+width*((q+.5)/cols-.5),sz=.64;
 block(sill,u,v,z+.03,sz+.16,1.23,.11);block(rnd(i*14+q*17+j*7)>.79?'#ffb844':glass,u,v,z+.095,sz,1.08,.049);
 block('#9a7161',u,v+.1,z+.129,sz,.046,.035);block(sill,u,v,z+.13,.04,1.1,.04);
 for(let e of [-1,1])block(shutter,u+e*.456,v,z+.15,.2,1.16,.086,0,0,.19*e);
 block(sill,u,v-.62,z+.14,1,.115,.33);
 if((i+j+q)%3===0){block('#813f33',u,v-.52,z+.32,.83,.17,.3);for(let a=-2;a<=2;a++){shrub(u+.15*a,v-.41,z+.33,.15,'#254939');shrub(u+.15*a,v-.31+.04*cos(a),z+.4,.09,a%2?'#e33740':'#fd7f59')}}
 }}
 for(let j=0;j<11;j++){let col=j%2?'#ffe1a8':(i%2?'#af3132':'#288580'),u=x+width*(j-5)/11;
 block(col,u,.41,z+.57,width/11+.01,.11,1.41,0,.38);block(col,u,.06,z+1.18,width/11,.26,.09)}
}
function lamp(x,z,k){let metal='#25243b';stay([x,0,z],[x,3.8*k,z],.056*k,metal);
 for(let [y,r,h] of [[.44,.138,.87],[.05,.23,.11],[.84,.17,.08],[3.38,.27,.074],[4.06,.35,.08]])prop(poleG,metal,x,k*y,z,k*r,h*k,k*r);
 for(let j of [-1,1])stay([x+j*.14*k,3.38*k,z],[x+j*.24*k,4.06*k,z],.027*k,metal);
 prop(coneG,metal,x,k*4.26,z,.4*k,.38*k,.4*k);shrub(x,4.48*k,z,.056*k,metal);
 prop(poleG,'#ffbe50',x,3.72*k,z,k*.176,k*.6,k*.176)}


;
const mouth=[0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.01, 0.04, 0.89, 1.0, 1.0, 1.0, 1.0, 0.89, 0.53, 0.57, 1.0, 1.0, 0.72, 0.25, 0.63, 1.0, 1.0, 0.56, 0.13, 0.54, 0.53, 0.08, 0.08, 0.92, 1.0, 1.0, 1.0, 0.65, 0.45, 0.24, 0.01, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.04, 0.11, 0.74, 0.94, 0.88, 0.62, 0.5, 0.89, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.91, 1.0, 0.9, 0.59, 0.3, 0.25, 0.14, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.04, 0.21, 0.74, 1.0, 1.0, 1.0, 1.0, 1.0, 0.93, 0.91, 0.82, 0.88, 1.0, 1.0, 1.0, 0.64, 0.13, 0.04, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.04, 0.09, 0.63, 1.0, 0.23, 0.68, 1.0, 1.0, 1.0, 1.0, 0.3, 0.33, 0.7, 1.0, 0.85, 0.3, 0.14, 0.34, 1.0, 1.0, 1.0, 1.0, 0.85, 0.37, 0.08, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.01, 0.01, 0.01, 0.05, 0.89, 1.0, 0.99, 0.12, 0.53, 1.0, 0.92, 0.89, 0.78, 0.44, 0.13, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.05, 0.07, 0.03, 0.82, 1.0, 1.0, 1.0, 0.17, 0.51, 0.94, 1.0, 1.0, 1.0, 1.0, 0.98, 0.85, 0.72, 0.59, 0.34, 0.05, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
;
'use strict';
const matte=c=>new T.MeshBasicMaterial({color:c});
const jet=matte('#1d1425'),chalk=matte('#fffaf0'),jade=new T.MeshStandardMaterial({color:'#090912',roughness:.68,metalness:.07}),skin='#ffaa74',coat='#f69e21',boots='#392545',scarf='#ff351a';
function traveler(L){
 let root=group(actors),body=group(root),head=group(body,0,L?1.86:1.66,0),waist=group(body,0,.84,0);
 let white=L?'#fff4d9':jade;
 if(L){
  // Round glasses, curls, field jacket and the leather satchel
  ball(waist,0x1e3452,0,.016,0,.29,.16,.19,.016);
  let shirt=shape(waist,new T.CylinderGeometry(.217,.335,.70,28),coat,0,.389,0,1,1,.86,.037);
  ball(waist,coat,0,.68,0,.234,.132,.187,.018);
  ball(waist,'#9b4932',0,.41,-.27,.334,.397,.215,.02);
  ball(waist,'#ffd450',0,.712,-.10,.34,.15,.31,.02);
  for(let i of [-1,1]){
   let trim=bind(shape(waist,cylG,'#773d35',0,0,0,1),[.16*i,.73,.11],[.265*i,.152,.165],.039)
   ball(waist,0xffca64,.24*i,.24,.177,.058,.041,.028);
   ball(head,skin,i*.535,-.028,-.02,.11,.139,.105,.015)
  }
  cube(waist,'#fff6dd',0,.302,.266,.021,.47,.045);
  ball(head,skin,0,0,0,.56,.513,.52,.02);
  ball(head,'#341e26',0,.18,-.16,.594,.504,.512,.023);
  for(let j=0;j<13;j++){let a=-1.56+j*.26,r=.116+.09*rnd(j+3);ball(head,j%4?'#361f26':'#502b27',.51*sin(a),.156+.366*cos(a)+.05*sin(j*4),.16+.10*cos(a),r,r*1.06,r,.011)}
  for(let j of [-1,1]){
   ball(head,'#f57559',.345*j,-.146,.379,.087,.045,.025);
   let glasses=group(head,.213*j,.002,.472);glasses.rotation.y=j*.285;
   ball(glasses,'#fff8ea',0,.0,0,.188,.184,.048,.016);
   shape(glasses,new T.TorusGeometry(.186,.024,8,36),jet,0,0,.022,1);
   let brow=ball(head,jet,.214*j,.228,.446,.106,.028,.029);brow.rotation.z=.18*j;
  }
  cube(head,jet,0,.02,.541,.093,.038,.031);
  ball(head,'#fc9462',0,-.104,.521,.046,.034,.058)
  let label=texture(512,168,(c,w,h)=>{c.fillStyle='#fff4d5';c.fillRect(0,0,w,h);c.strokeStyle='#321825';c.lineWidth=22;c.strokeRect(0,0,w,h);c.font='bold 124px Arial';c.textAlign='center';c.fillStyle='#231425';c.fillText('Liezus',256,128)});
  let tag=billboard(waist,.44,.145,0,.455,.282,label);tag.rotation.x=.14;tag.rotation.z=.06;
 }else{
  ball(head,jade,0,0,0,.37,.367,.365,.022);

  shape(waist,cylG,jade,0,.235,0,.087,.68,.084,.015);
  ball(waist,scarf,0,.482,0,.187,.085,.164,.013);
 }
 let ribbon=[];
 if(!L)for(let i=0;i<9;i++)ribbon.push(cube(waist,scarf,0,0,0,.129,.126,.04,0));
 let eyes=[-1,1].map(j=>ball(head,L?jet:chalk,(L?.212:.115)*j,0,L?.54:.35,L?.061:.038,L?.09:.08,L?.031:.022));
 let lip=ball(head,L?jet:chalk,0,L?-.237:-.155,L?.464:.335,.09,.032,.022);
 let tongue=ball(head,'#ff685a',0,-.256,.483,.068,.051,.021);tongue.visible=L;
 let limbs=[];
 for(let j of [-1,1]){
  function limb(c,r){return shape(body,cylG,c,0,0,0,r,.45,r,.014)}
  let a=L?.084:.067,b=L?.092:.065;
  let arm=[limb(L?coat:jade,a),limb(L?coat:jade,a),ball(body,L?coat:jade,0,0,0,a,a,a,.01),ball(body,L?skin:jade,0,0,0,.097,.096,.09,.015)];
  let leg=[limb(L?'#364469':jade,b),limb(L?'#364469':jade,b),ball(body,L?'#364469':jade,0,0,0,b,b,b,.01),ball(body,L?boots:jade,0,0,0,L?.112:.081,.078,.168,.016)];
  if(L)ball(leg[3],'#f7e2b3',0,-.59,0,1.04,.33,1.02,.05);
  limbs.push({j,arm,leg,a,b})
 }
 let leaf=group(body);let stem=bind(shape(leaf,cylG,'#366436',0,0,0,1),[0,0,0],[-.31,.468,0],.016);
 let blade=ball(leaf,'#80cd32',-.237,.345,0,.144,.288,.039,.014);blade.rotation.z=.61;
 for(let i=0;i<5;i++){let a=-.11-i*.059,b=.151+i*.083;
 if(i<4)for(let j of [-1,1])bind(shape(leaf,poleG,'#336637',0,0,0,1),[a,b,.044],[a-.02+j*.07,b+.07+j*.057,.044],.006)}
 bind(shape(leaf,poleG,'#e8ed94',0,0,0,1),[-.081,.128,.044],[-.376,.544,.044],.007);
 return {root,body,waist,head,eyes,lip,tongue,limbs,ribbon,leaf,L,contact:floorShadow(0,0,1.78,.90)}
}
const hero=traveler(false),lez=traveler(true);
const terminal=group(hero.body,0,1.03,.43);
cube(terminal,'#133446',0,-.024,.031,.69,.047,.39,.02);
cube(terminal,'#275969',0,-.002,.006,.646,.01,.316);
for(let i=-4;i<5;i++)for(let j=-1;j<2;j++)cube(terminal,mint,i*.065,.012,j*.092,.055,.018,.069);
let lcd=group(terminal,0,.006,.213);lcd.rotation.x=.33;
cube(lcd,'#123147',0,.205,0,.70,.427,.032,.025);
cube(lcd,mint,0,.205,-.017,.646,.376,.016);
cube(lcd,mint,0,.205,.03,.17,.038,.018);
cube(lcd,paper,.14,.205,.03,.035,.083,.018);
function pose(person,t,opts){
 let {root,body,head,eyes,lip,tongue,limbs,ribbon,waist,leaf,L,contact}=person;
 let {x=0,y=0,z=0,k=1,yaw=0,pitch=0,roll=0,turn=0,gaze=0,tilt=0,fly=0,show=0,shrug=0,point=0,run=0,crouch=0,dim=1,ecstatic=0}=opts;
 let code=L?0:opts.typing??beat(20.38,22.55,t,.26)+beat(24.03,25.91,t,.22)+beat(26.93,28.10,t,.22);
 if(!L){terminal.visible=code>.01;terminal.scale.setScalar(code);terminal.position.y=1.08-crouch*.27}
 let breath=.018*sin(4.4*t+(L?0:2)),speech=L?(mouth[floor(t*24)]||0):0,pulse=sin(opts.step??t*15),phase=opts.step??t*14.3;
 let walk=-.032*run*cos(phase*2-.33),dip=-.213*crouch+walk+breath;
 let weight=run*.035*sin(phase-.51)+.014*sin(t*3.2+(L?.28:1.5))+.027*shrug;
 let lift=shrug*.026+point*.029+fly*.025;
 root.position.set(x,y,z);root.scale.setScalar(k);root.rotation.set(pitch,yaw,roll,'ZXY');body.scale.set(1+.041*crouch,1-.024*crouch,1);
 contact.position.set(x,.015,z);contact.material.opacity=1-s(.06,1.46,y);contact.scale.setScalar(k);
 head.position.set(weight*1.63,(L?1.931:1.66)+dip+.022*speech+lift,.087*run+.068*crouch);
 head.rotation.set(tilt*.19+speech*.053+.034*run*sin(phase*2-.81)+.043*sin(t*3.71),turn-.084*run*sin(phase+.4),tilt*.23-.046*shrug+.023*sin(3.72*t));
 waist.position.set(weight,.84+dip,0);waist.rotation.set(run*.082,.162*run*cos(phase-.4)+.07*shrug,-weight*1.19);
 if(!L){terminal.position.y=1.065+dip;terminal.rotation.x=.06*sin(t*8.3);terminal.rotation.z=.03*sin(4*t)}
 let blink=beat(2.18,2.34,(t+(L?.25:.76))%2.73,.075)+.8*beat(16.12,16.25,t,.058);
 for(let i=0;i<2;i++){let a=i*2-1,eye=eyes[i];eye.position.x=(L?.212:.112)*a+.022*gaze;eye.scale.y=(.078+ecstatic*.028)*(1-blink*.9);eye.position.y=.009+tilt*.04}
 lip.scale.y=.016+.076*speech+.05*ecstatic;lip.scale.x=(L?.095:.046)+.044*speech;lip.rotation.z=.10;
 tongue.visible=L&&speech>.28;tongue.scale.y=.026*speech;tongue.position.y=-.242-.03*speech;
 function knot(i){
  let u=i/9;return [-.016-.786*u,.495+(.025+u*.052)*sin(t*8.6-4.68*u)+u*(.126+.05*fly),-.118-(.235+run*.466)*u]
 }
 ribbon.forEach((m,i)=>{
  let p=knot(i),q=knot(i+1),v=vec(...q).sub(vec(...p));m.position.set(...p).addScaledVector(v,.5);
  m.scale.set(v.length()+.024,.12-.004*i,.038);m.quaternion.setFromUnitVectors(vec(1,0,0),v.normalize());
 });
 for(let {j,arm,leg,a,b} of limbs){
  let hip=[j*(L?.168:.044),.87+dip,0],ank=[j*(.212+.11*crouch),.092+run*max(0,-j*cos(opts.step??t*15))*.24+fly*(.11+j*.085),j*run*.49*pulse-fly*(.44+j*.16)];
  let kick=0;
  if(opts.walk){
   const f=(1000+phase/TAU+(j<0?.5:0))%1,p=sat((f-.52)/.48);
   let stride=f<.52?.39-1.5*f:-.39+.78*smooth(p)-.093*sin(TAU*p);
   kick=Math.sin(PI*p);
   ank[1]=.087+(.19+.052*cos(p*PI))*kick*run;ank[2]=stride*run;
   ank[0]=j*(.17-.066*run);
  }
  let long=hip[1]-ank[1],dist=max(.1,Math.hypot(long,hip[2]-ank[2])),bend=sqrt(max(.0013,.421**2-(dist*.5)**2))/dist;
  let knee=[(hip[0]+ank[0])*.5+j*(.02+.085*crouch),(hip[1]+ank[1])*.50+ank[2]*bend,(hip[2]+ank[2])*.5+long*bend+fly*(.05+j*.12)];
  bind(leg[0],hip,knee,b);bind(leg[1],knee,ank,b);leg[2].position.set(...knee);leg[3].position.set(ank[0],ank[1],ank[2]+.066);leg[3].rotation.x=-fly*.47+.73*kick*run;leg[3].rotation.y=.135*j*(1-run);
  let shoulder=[j*(L?.226:.04)+weight*1.65,(L?1.452:1.277)+dip+lift,.024-j*run*.07*cos(phase)],ex=[j*(L?.384:.267),shoulder[1]-.279,.022],hand=[j*(L?.431:.364),shoulder[1]-.56,.117];
  function reach(w,E,F){for(let k=0;k<3;k++){ex[k]=lerp(ex[k],E[k],w);hand[k]=lerp(hand[k],F[k],w)}}
  reach(shrug,[j*.521,1.16+dip,.10],[j*.67,1.38+dip+sin(t*8)*.043,.26]);
  let cross=-j*cos(phase-.15);
  reach(run,[j*.18,.981+dip+.074*cross,.194*cross-.047],[j*.212,.77+dip+.18*cross+.094*cross*cross,.371*cross+.129]);

  let wing=sin(t*5.81+j);
  reach(fly,[j*(.41+.061*wing),1.221+.124*j+.098*wing,.13],[j*(.596+.11*sin(t*6)),1.354+.224*j+.152*sin(t*5.8+j-.68),.33]);
  if(opts.stream){
   const lead=max(0,-j*opts.steer),tuck=opts.tuck;
   reach(opts.stream*.87,[j*(.418-.16*tuck),1.18+.37*lead,.12],[j*(.72-.35*lead-.39*tuck),1.01+.91*lead+.14*wing-.19*tuck,.177+.124*wing]);
  }
  if(j===-1&&L)reach(show,[-.477,1.159+dip,.197],[-.718,1.435+dip+sin(t*4)*.042,.34]);
  if(!L&&j===1)reach(point,[.322,1.294+dip,.16],[.53,1.476+dip+.046*sin(t*6),.31]);
  if(!L)reach(code,[j*.28,1.053+dip,.14],[j*.13,1.17+dip+.049*sin(41*t+j*3),.389])
  if(L&&j===1)reach(point,[.518,1.271+dip,.16],[.425,1.67+dip,.38]);
  let loose=(1-run)*(1-code)*(1-fly)*(1-show*.74);ex[0]+=weight+loose*.032*sin(5.4*t+j);hand[0]+=weight+loose*.048*sin(5.4*t+j-.44);hand[1]+=loose*.052*cos(t*3.8+j);hand[2]+=loose*.047*cos(4*t+j);
  if(L&&j>0){let r=opts.hail||0;reach(r,[.54,1.53+dip,.14],[.60+.096*sin(19*t),1.84+dip,.31])}
  bind(arm[0],shoulder,ex,a);bind(arm[1],ex,hand,a);arm[2].position.set(...ex);arm[3].position.set(...hand);
  if(j===-1){leaf.visible=L&&show>.05;leaf.scale.setScalar(show);leaf.position.set(...hand);leaf.rotation.y=.45;leaf.rotation.z=.09*sin(5*t)-.23*beat(22.88,23.97,t,.31)+.06*cos(t*9)}
 }
}
function cameraTo(x,y,z,u,v,w,fov=34,lean=0){camera.fov=fov;camera.updateProjectionMatrix();camera.position.set(x,y,z);camera.lookAt(u,v,w);camera.rotateZ(lean)}
function drawLayers(town,t){render3.autoClear=true;if(town){render3.render(plaza,camera);g.save();g.filter="blur(2.8px)";g.drawImage(render3.domElement,-5,-3,W+10,H+6);g.restore();if(t>27.85)gate(t,27.91,29.27,660,344,3)}
 render3.render(actors,camera);g.drawImage(render3.domElement,0,0,W,H)}





;
'use strict';
// All distances are world coordinates. The canal and rooftops continue beyond the walking set.
function track(t,keys){
 let j=0;while(j<keys.length-2&&keys[j+1][0]<t)j++;
 let a=keys[max(0,j-1)],b=keys[j],c=keys[j+1],d=keys[min(keys.length-1,j+2)],l=c[0]-b[0],r=sat((t-b[0])/l);
 return b.slice(1).map((v,n)=>{let i=n+1;return lerp(v,c[i],smooth(r))+r*(1-r)*l*((1-r)*(c[i]-a[i])/(c[0]-a[0])-r*(d[i]-v)/(d[0]-b[0]))})
}
const seaLevel=-3.37,harborBoats=[],flock=[],wash=new T.WebGLRenderTarget(512,288),haze=[],sunP=vec(-19,18,-65);
let canal,heroGull,glint;
function makeWater(){
 let sh=new T.ShaderMaterial({uniforms:{clock:{value:0},mirror:{value:wash.texture}},
 vertexShader:'varying vec3 world;varying vec4 projected;void main(){world=(modelMatrix*vec4(position,1.)).xyz;projected=projectionMatrix*viewMatrix*vec4(world,1.);gl_Position=projected;}',
 fragmentShader:'varying vec4 projected;varying vec3 world;uniform float clock;uniform sampler2D mirror;void main(){vec2 p=world.xz;float t=clock;vec2 uv=projected.xy/projected.w*.5+.5;float w=sin(p.y*12.+sin(p.x*2.+t)*1.5+t*2.)*.44+sin(p.y*6.2+p.x*1.6-t*1.73)*.34+sin(p.y*32.-t*3.1+sin(p.x*4.-t))*.22;float v=sin(p.y*19.+p.x-t*2.);vec3 ref=texture2D(mirror,clamp(uv+vec2(v*.002,w*.021),.003,.997)).rgb;vec3 col=mix(vec3(.012,.15,.168),ref*vec3(.74,.97,1.),.69);col+=vec3(.016,.08,.082)*(.8+w);col+=vec3(1.2,.93,.53)*smoothstep(.69,.99,w)*smoothstep(-.2,.8,v);gl_FragColor=vec4(col,1.);\n#include <colorspace_fragment>\n}'});
 canal=shape(plaza,new T.PlaneGeometry(164,162),sh,0,seaLevel,0,1);canal.rotation.x=-PI/2
}
function skyPort(){
 let sky=texture(2048,1024,(c,w,h)=>{
 let gr=c.createLinearGradient(0,85,0,580);
 for(let [f,color] of [[0,'#244181'],[.38,'#407bb4'],[.61,'#69bcdf'],[.78,'#d4dace'],[.89,'#ffcc91'],[1,'#e0957e']])gr.addColorStop(f,color);
 c.fillStyle=gr;c.fillRect(0,0,w,h);
 for(let j=0;j<52;j++){
 let x=w*rnd(22+j),y=268+211*rnd(j),k=.34+.8*rnd(j+6);for(let n=0;n<28;n++){
 let px=x+(rnd(n+70)-.5)*137*k,py=y+25*k*rnd(n+155);
 c.fillStyle=n%3?'#fff2cc50':'#ffffff24';c.beginPath();c.ellipse(px,py,k*(4+40*rnd(n+5)),k*(2+19*rnd(n+4)),.01,0,TAU);c.fill()
 }}
 });
 shape(plaza,new T.SphereGeometry(128,46,32),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false}),0,0,0,1);
 const flare=texture(512,512,c=>{let grad=c.createRadialGradient(256,256,0,256,256,256);
 for(let [f,col] of [[0,'#ffffe1'],[.175,'#ffffee'],[.181,'#fff4ccd3'],[.3,'#ffdfa356'],[1,'#ffcc8400']])grad.addColorStop(f,col);
 c.fillStyle=grad;c.fillRect(0,0,512,512)});
 glint=add(plaza,new T.Sprite(new T.SpriteMaterial({map:flare,transparent:true,fog:false,depthWrite:false})),...sunP.toArray());glint.scale.set(36,36,1)
 for(let i=0;i<54;i++){
 let x=i*2.4-64,y=3+sin(x*.146)*3+sin(x*1.3)*1.3;
 prop(bushG,'#37749a',x,0,-54,8,7+y,7,.3);
 prop(bushG,'#346473',x,-1,-42,5,5+rnd(i)*3,6,.16);
 block('#f6c491',x,1.7,-39,2.2,3.2+rnd(i+8)*5,5)
 }
}
function span(){
 // Cut out real arch openings and line the spandrels with individually placed stone voussoirs.
 for(let j=-3;j<=3;j++){
 let x=j*7.7,q=new T.Shape();q.moveTo(-3.85,-4);q.lineTo(-3.85,-.13);q.lineTo(3.85,-.13);q.lineTo(3.85,-4);q.lineTo(3.31,-4);
 q.lineTo(3.31,-3.24);q.bezierCurveTo(3.26,.21,-3.26,.21,-3.31,-3.24);q.lineTo(-3.31,-4);q.closePath();
 shape(plaza,new T.ExtrudeGeometry(q,{depth:5.76,curveSegments:25,bevelEnabled:false}),'#a45844',x,0,-2.86,1);
 for(let i=0;i<22;i++){
 let a=(i+.5)*PI/22;
 block(i%2?'#c68950':'#dca775',x+3.49*cos(a),-3.22+2.77*sin(a),2.97,.461,.34,.22,a-PI/2);
 }
 for(let n=0;n<6;n++)block('#e9b377',x+3.84,-1.1-.48*n,3.1,.5,.453,.42)
 }
 block('#f6c889',0,-.172,0,52,.24,6.21);block('#753532',0,-.345,.02,52,.15,6.03);
 for(let i=-25;i<=25;i++)for(let j=-5;j<=5;j++)block(['#d69873','#edae80','#e4a476','#f2bb87'][(j+54+i)%4],i*.97+j%2*.485,-.047,j*.537,.964,.092,.532);
 for(let j of [-1,1]){
 for(let i=-15;i<=15;i++){
 let x=i*1.56,z=j*2.68;if(j>0&&abs(x)<3.55)continue;
 block('#ac6b4e',x,.395,z,.34,.82,.4);block('#ffe1b0',x,.876,z,.43,.114,.46);block('#e69a62',x,.764,z,.407,.11,.413);
 if(j>0&&i===-3)continue;
 for(let a=1;a<6;a++)stay([x+.26*a,.061,z],[x+.26*a,.76,z],.023,'#382f42');
 for(let y of [.12,.73])block('#3c3040',x+.78,y,z,1.59,.062,.086)
 }}
 for(let x of [-15,-10.4,-6.24,-3.12,3.12,6.24,10.4,15])lamp(x,-2.56,.94);
 for(let x of [-14,-9.36,-4.68,4.68,9.36,14])lamp(x,2.7,1.19);
 for(let x of [-11.2,10.7])townTree(x,0,-1.7,1.23);
 for(let i=0;i<65;i++){let a=-13+i*.4,f=x=>4.55+x*x*.027;stay([a,f(a),-4.6],[a+.4,f(a+.4),-4.6],.012,'#3a2534');prop(coneG,['#e83b24','#ffcf52','#128695','#fff7d6'][i%4],a,f(a)-.23,-4.6,.176,.485,.034,PI+.21*sin(i*9))}
}
function coast(){
 for(let j of [-1,1]){
 for(let i=0;i<7;i++){
 let x=j*(6+i*3.81),z=-11+rnd(i+39)*2.1;
 house(x,z,3.78,5.4+floor(rnd(i+22*j)*5)*1.74,i+9+j*4);
 if(i%2===0)townTree(x+j,-1.42,z+2.25,1.33)
 }
 block('#b87558',j*19,-2.88,-15,30,2.73,16);block('#ffe0aa',j*19,-1.54,-14.97,30.1,.119,16.18);
 for(let i=0;i<6;i++){
 let x=j*(16.52+i*3.74);
 house(x,10.6+2.1*rnd(i*2),3.75,6.7+4*rnd(i+15),i+6);house(x,17.31,3.7,4.75+4*rnd(i+7),i+5);
 if(i%2===1)townTree(j*(11.48+rnd(i)*2),-1.25,5+i*2.98,1.37)
 }
 block('#965139',j*23,-2.87,12,23,2.8,24);block('#ebbc85',j*23,-1.47,12,23.3,.23,24);
 }
 for(let j=0;j<13;j++)house(j*4-23,-24-j%2,3.97,6.8+rnd(j)*4,j+3);
 block('#a06147',0,-2.84,-29,60,2.9,14);
 for(let i of [0,1]){
 let x=i? -9:2.7,z=i?-19:-24.15,w=i?.57:1;
 block('#ffdfa1',x,5.5,z,2.53*w,15,2.4);block('#80392b',x,10.1,z,2.81*w,.39,2.65);
 for(let y of [4.66,9,12.19,12.65])block('#ffe3ae',x,y,z,2.86*w,.16,2.73);
 prop(coneG,i?'#c45339':'#217576',x,15,z,1.96*w,4.8,1.85);stay([x,15,z],[x,18.68,z],.043,'#6f4e34');shrub(x,17.6,z,.201,'#df9f29');
 for(let p of [-.67,0,.67])block('#453039',x+p*w,11.22,z+1.225,.37*w,1.67,.113);
 if(!i){
 let face=texture(256,256,c=>{c.translate(128,128);c.fillStyle='#fff2cd';c.beginPath();c.arc(0,0,121,0,TAU);c.fill();c.strokeStyle='#3f2434';c.lineWidth=12;c.stroke();for(let j=0;j<12;j++){c.fillStyle='#3f2434';c.fillRect(-4,87,8,21);c.rotate(PI/6)}c.beginPath();c.moveTo(-48,-30);c.lineTo(0,0);c.lineTo(48,-62);c.stroke()});billboard(plaza,1.97,1.97,x,7.77,z+1.29,face)
 }}
}
function skiff(x,z,k,angle,color){
 let hull=group(plaza,x,seaLevel+.15,z);hull.scale.setScalar(k);hull.rotation.y=angle;
 ball(hull,'#512c28',0,.059,0,1.92,.443,.716);ball(hull,color,0,.2,0,1.942,.34,.744);
 ball(hull,'#fcdb96',0,.37,0,1.84,.19,.66);
 shape(hull,cylG,'#632a21',-.25,2.36,0,.042,4.04,.042);
 for(let side of [-1,1]){
 let geo=new T.BufferGeometry(),v=[],idx=[];for(let i=0;i<=14;i++){
 let f=i/14,d=(side===1?2.04:1.36)*(1-f),ht=side===1?3.42:2.52;
 for(let j=0;j<=12;j++)v.push(-.25+side*(.074+d*j/12),.875+ht*f+sin(f*PI)*j*.018,.45*(1-f)*sin(j*PI/12));
 for(let j=0;j<12&&i<14;j++){let a=i*13+j;idx.push(a,a+1,a+13,a+1,a+14,a+13)}
 }geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();shape(hull,geo,new T.MeshLambertMaterial({color:side>0?color:'#fff3c5',side:T.DoubleSide}),0,0,0,1)
 }harborBoats.push([hull,x,z,angle])
}
function gull(n){
 let root=group(plaza);ball(root,'#fdfbf0',0,0,0,.135,.106,.41);ball(root,'#fffcf5',0,.078,.259,.113,.104,.16);ball(root,'#ff9227',0,.062,.429,.037,.03,.093);
 let wings=[];
 for(let j of [-1,1]){let shoulder=group(root,.045*j,.04,.015);let half=ball(shoulder,'#fffef7',.34*j,0,0,.399,.039,.168);half.rotation.z=.141*j;
 let wrist=group(shoulder,.59*j,.042,-.036);
 let primary=ball(wrist,'#f5f5ee',.327*j,0,-.07,.46,.038,.116);primary.rotation.y=.205*j;
 for(let i=0;i<4;i++)ball(wrist,i%2?'#45445a':'#383145',j*(.68+.055*i),-.005,-.245+i*.046,.152,.018,.039).rotation.y=.3*j;
 wings.push([j,shoulder,wrist]);ball(root,'#211323',.097*j,.101,.31,.02)
 }
 flock.push({root,wings,n});return root
}
function construct(){
 skyPort();coast();span();makeWater();
 const fixed=new T.MeshLambertMaterial();
 for(let [geom,items] of masonry){
  const chunks=new Map();
  for(let it of items){
   let p=it[0].elements,id=floor((p[12]+6)/14)+','+floor((p[14]+6)/14);
   if(!chunks.has(id))chunks.set(id,[]);chunks.get(id).push(it)
  }
  for(let batch of chunks.values()){
   let m=new T.InstancedMesh(geom,fixed,batch.length);batch.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c)});
   m.computeBoundingSphere();m.matrixAutoUpdate=false;plaza.add(m)
  }
 }
 masonry.clear();
 skiff(-5,9,1.49,.17,'#de4926');skiff(7,4.79,.97,-.96,'#ffb94c');skiff(2,-5,.46,.15,'#f36e46');skiff(9.2,14,1.51,.57,'#fff3d4');skiff(-10.8,-5,.55,.38,'#d44623');
 heroGull=gull(0);for(let i=1;i<=9;i++)gull(i);
}
construct();
// A flock is one instanced draw, including in the canal's reflection.
const birdsParts=[],birdMesh=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshLambertMaterial(),216);
for(let [i,{root}] of flock.entries()){
 plaza.remove(root);root.traverse(child=>{if(child.isMesh){
  birdMesh.setColorAt(birdsParts.length,child.material.color);birdsParts.push([i,child])
 }})
}
plaza.add(birdMesh);birdMesh.frustumCulled=false;birdMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
function updateFlock(e){
 birdMesh.visible=e<6.42;
 if(!birdMesh.visible)return;
 let i=0;
 for(let bird of flock)bird.root.updateMatrixWorld(true);
 for(let [id,node] of birdsParts){if(!id&&!heroGull.visible)continue;birdMesh.setMatrixAt(i,node.matrixWorld);birdMesh.setColorAt(i,node.material.color);i++}
 birdMesh.count=i;birdMesh.instanceMatrix.needsUpdate=true;birdMesh.instanceColor.needsUpdate=true;
}
for(let x of [-14,-9.36,-4.68,4.68,9.36,14]){let blob=floorShadow(x+1.03,1.42,4,.32);blob.rotation.z=-.73;blob.material.opacity=.43}
for(let x of [-11.2,10.7]){let blob=floorShadow(x+.78,-.73,4.7,1.92);blob.material.opacity=.67}
function wind(t){
 for(let [i,[boat,x,z,angle]] of harborBoats.entries()){
  boat.position.set(x+.35*sin(t*.66+i)+t*(i===2?-.166:.105),seaLevel+.12+.05*cos(t*2+i),z+.1*cos(i+t));boat.rotation.set(.061*sin(t*2+i),angle+.08*sin(t+i),.047*sin(2.4*t+i))
 }
 for(let {root,wings,n} of flock){
  for(let [j,a,b] of wings){let w=(.31+.53*sin(2*t+n)**2)*sin(9*t+n*2);a.rotation.z=j*(.081+w);b.rotation.z=j*(-.19+.32*sin(9*t+n*2-.65))}
  if(n){root.position.set(-19+n*2.49+t*1.61,7+rnd(n)*7+.41*sin(t*1.75+n),-14-6*rnd(n*9)-t);root.rotation.y=1.91;root.scale.setScalar(.49+rnd(n)*.39)}
 }
}
function mirrorPort(t){
 canal.material.uniforms.clock.value=t;canal.visible=false;plaza.scale.y=-1;plaza.position.y=seaLevel*2;
 render3.setRenderTarget(wash);render3.render(plaza,camera);render3.setRenderTarget(null);plaza.scale.y=1;plaza.position.y=0;canal.visible=true
}



;
'use strict';
const glide=[[0,2.3,-2.38,21.5,-2.4,.64,-.2,50,-.028],[1,1.56,-1.45,17.1,-1,1.83,-3,50,-.009],[2,-.63,2.61,13.67,.23,3.84,-9,53,.024],[3.25,-3.87,11.72,9.8,-1.93,2.37,-12.1,57,.076],[4.08,-5.71,11.12,7.95,-3.11,.59,-6,55,.043],[5,-6.2,6.1,5.97,-4.5,.92,-.76,49,.002],[5.85,-5.53,2.64,4.66,-5.15,.95,0,39,-.034],[6.6,-4.05,1.25,4.22,-4.26,1.08,0,37,-.012],[7.45,-2.91,.68,4.53,-3.24,1.01,0,35,.009],[8.06,-2.12,.75,4.86,-2.24,1.12,0,35,.013],[8.92,.174,1.19,5.77,-.21,1.25,0,35,-.02],[9.54,1.1,1.23,5.89,.10,1.2,0,33,-.021],[10.72,1.34,1.42,5.65,0,1.23,0,32,.012]];
// The near bird is staged in front of the lens during the crane shot. Wings and eyes are physical geometry.
const flight=[[0,-1.52,-.26,4.38,.41,-.32],[.84,-.11,.084,4.44,.42,.05],[1.8,.46,.43,5.21,1.11,.34],[2.92,.78,.49,6,1.32,.17],[3.82,.19,.34,5.3,1.19,-.32],[4.82,-.82,.22,3.87,.86,-.56],[5.23,-1.29,.33,2.57,.84,.13],[5.67,-.22,.505,.674,1,.56],[6.04,.54,1.54,.08,1.22,1.01]];
function crossBird(e){
 heroGull.visible=e<5.86;if(!heroGull.visible)return;let [x,y,z,k,a]=track(e,flight);
 heroGull.position.copy(camera.position).add(vec(x,y,-z).applyQuaternion(camera.quaternion));
 heroGull.scale.setScalar(k);heroGull.quaternion.copy(camera.quaternion);heroGull.rotateZ(a);heroGull.rotateY(PI-.22*cos(e*2));heroGull.rotateX(.09)
}
function passer(e){
 const P=gateView.compact,stop=-1.14+.34*P;
 let x=track(e,[[0,-11.55],[4,-7.32],[5.88,-5.38],[7.44,-3.22],[8.34,-1.93],[8.94,stop-.088],[9.19,stop+.045],[9.5,stop]])[0];
 let stride=(x-stop)*PI/.75+.23,run=1-s(8.81,9.25,e),settle=beat(8.89,9.36,e,.17);
 pose(hero,e+7.19,{x,y:0,z:-.08*run,walk:true,step:stride,run,yaw:path(e,[0,1.36,6.18,1.22,7.74,1.31,8.5,1.15,9.17,.51,9.51,.61]),tilt:-.39+.23*sin(e*3)*run,ecstatic:.15+settle*.45,shrug:.27*settle,gaze:1,turn:-.26*run+.22*s(8.25,9,e),crouch:.46*settle});
 let hear=beat(7.62,8.96,e,.33),look=s(7.86,8.75,e);
 pose(lez,7.19+e,{x:1.18-.33*P,y:0,z:.08,yaw:lerp(2.94,5.85,look),turn:.55*hear-.146,tilt:-.39*hear+.21*sin(e*4),gaze:-.94,show:0,shrug:.22*beat(8.62,9.23,e),crouch:.35*beat(7.78,8.25,e)+.24*beat(8.66,9.03,e,.14)})
}
function lens(e){
 const v=gateView,P=v.compact,wide=v.wide;
 if(e<10.17){
  cameraTo(...track(e,glide));
  let xx=track(e,[[0,0],[4,0],[5.1,-.41],[5.55,-.13],[6.63,.07],[7.24,.11],[8,.12],[8.91,-.13],[9.58,-.14],[10.24,-.1]])[0]*P;
  camera.zoom=lerp(1,min(1,(v.w/720)*.924),s(7.54,9.19,e))*(1-wide*.155)*(1-.119*P*beat(5.08,8.06,e,.46));
  camera.updateProjectionMatrix();camera.rotateY(-xx*.22);camera.rotateX(.012*P+.031*wide*s(7.36,8.8,e));return
 }
 let L=1.18-.33*P,R=-1.14+.34*P;
 function shot(x,y,z,u,v,Ht,width,roll){
  let h=max(Ht*720/gateView.h,width*720/gateView.w);
  let angle=Math.atan(h/(2*Math.hypot(x-u,y-v,z)))*2/rad;
  cameraTo(x,y,z,u,v,0,angle,roll)
 }
 let p=0;
 if(e<11.64){shot(-.47+.13*p,1.62,3.42,L-.19+.15*P,1.736,2.01,1.99,.008);return}
 if(e<15.45){
  let q=s(11.64,15.45,e);
  shot(.46-q*.75,1.56,5.63-q*.32,.059,1.336,3.24-.17*q,3.98-.79*P,.009-.014*q);return
 }
 if(e<16.96){shot(-.68+.16*p,1.57,3.71,L-.33+.1*P,1.69,2.23,2.44,.009);return}
 if(e<18.71){shot(.18+.24*p,1.58,3.77,R+.16-.078*P,1.35,1.98,1.62,-.016);return}
 if(e<20.01){shot(-.65+.22*p,1.65,3.97,L-.27+.123*P,1.666,2.59,2.356,.013);return}
 let q=s(20.01,22.15,e);
 shot(.56-.87*q,1.36,5.65+.85*q,.03,1.34,3.47+.27*q,3.89-.77*P,.009-.013*q)
}
const staticPort=document.createElement('canvas');staticPort.width=W;staticPort.height=H;
const portInk=staticPort.getContext("2d",{alpha:false});
let portKey='';
function town(e){
 let t=e+7.19;camera.zoom=1;
 if(e<9.51)passer(e);else speak(t);
 lens(e);if(e<10.18)wind(e);crossBird(e);updateFlock(e);
 render3.autoClear=true;
 if(e<6.42)mirrorPort(e);
 if(e<6.42){plaza.add(hero.root,lez.root);render3.render(plaza,camera);actors.add(hero.root,lez.root);g.drawImage(render3.domElement,0,0,W,H)}
 else{
 // The background is static during close-ups. Keep the moving actors sharp in front.
 let key=(e<10.17||e>=11.64&&e<15.45||e>=20.01)?'':(e<11.64?1:e<16.96?2:e<18.71?3:4)+'/'+gateView.aspect;
 if(!key||key!==portKey){
  portKey=key;render3.render(plaza,camera);
  let blur=1.65*s(6.42,7.1,e)+1.9*s(8.1,9.4,e)+(key?1.7:0);
  portInk.filter=blur>.06?'blur('+blur+'px)':'none';portInk.drawImage(render3.domElement,-12,-9,W+24,H+18)
 }
 let drift=key?sin(2.9*e)*3:0;
 g.drawImage(staticPort,drift-4,-3,W+8,H+6);
 if(t>27.55)leafGate(t);render3.render(actors,camera);g.drawImage(render3.domElement,0,0,W,H)}
 g.save();g.globalCompositeOperation='screen';halo(0,55,680,'#ff9a2b',.175);end();shade(.32);camera.zoom=1;camera.updateProjectionMatrix()
}

function speak(t){
 const P=gateView.compact,H=beat;
 const j=s(28.05,28.91,t),j2=s(28.25,29.12,t),show=H(19.61,28.2,t,.39);
 const type=H(20.41,22.37,t,.25)+H(24.01,25.8,t,.18)+H(26.83,28.13,t,.21);
 let tilt=-.39+.86*type-.29*H(19.3,20.08,t)+.26*H(22.58,23.97,t,.28);
 pose(hero,t,{x:lerp(-1.14+.34*P,.15,j),y:j*.81+.28*sin(PI*j),z:0,yaw:path(t,[16.7,.61,17.49,.56,18.12,1.02,18.49,.97,19.15,.52,20.57,.57,21.4,.31,23.07,.68,24.66,.42,26.13,.65,28,.91]),
 tilt,turn:.22-.54*H(17.77,18.88,t,.37)-.22*type,k:1-.99*j,crouch:.42*H(17.81,18.16,t,.13)+.36*H(23.76,24.03,t,.13)+H(27.8,28.21,t,.13),
 shrug:.91*H(18.43,19.61,t,.22)+.37*H(25.72,26.49,t,.31),ecstatic:.67*H(17.3,18.92,t,.24)+.56*H(25.63,27,t),gaze:1-1.74*H(17.8,18.84,t),point:H(20,20.71,t,.24)+H(22.49,23.56,t,.19)+H(25.7,26.48,t,.17),fly:j,roll:-.65*j});
 const ask=H(19,20.4,t,.3),yes=H(26,27.36,t,.24);
 pose(lez,t,{x:lerp(1.18-.33*P,.19,j2),y:j2*.86+.29*sin(PI*j2)+.115*H(26.46,26.87,t,.195),z:.08,tilt:.16*sin(t*4)-.53*ask-.55*H(22.47,24.07,t,.31)+.41*H(24.35,25.73,t,.39)+.61*H(26.19,26.51,t,.14),turn:-.146+.31*H(17.22,18.82,t,.33)-.18*ask,shrug:.87*ask,hail:H(16.96,17.81,t,.22)+yes,show,yaw:-.43-.19*show,point:H(17.68,18.7,t,.18)+H(22.67,23.91,t),ecstatic:.55*yes,gaze:-.94+1.72*H(17.66,18.67,t),crouch:.28*H(16.98,17.49,t,.21)+.55*H(26.23,26.49,t,.12)+.52*H(26.81,27.08,t,.11)+H(28,28.41,t,.16),fly:j2,k:1-.98*j2,roll:.57*j2});
}




;
'use strict';
const graphicRoot='scene/',books={};
function graphic(k){return books[k]??=loadImg(k,graphicRoot+k+'.webp')}
const firstLight=Promise.all(['dial','owl'].map(graphic));
function goldBlade(t,x,y,a,r,n){
 wrap(x,y,a-PI/2,r/220);
 let gold=g.createLinearGradient(-16,0,16,0);['#261015','#a05421','#fbe48c','#b36820','#411923'].forEach((c,i)=>gold.addColorStop(i/4,c));
 poly([-6,23,-7,-17,-3,-99,-16,-134,-8,-178,0,-225,9,-178,16,-134,3,-99,7,-17,6,23],gold,'#351d13',2.8);
 poly([0,-114,-9,-139,0,-181,9,-139],'#41191f','#231d14',2);
 disc(0,-139,6,n?'#cb180e':'#ffde59','#ffe88d',2);
 for(let j of [-1,1]){g.beginPath();g.moveTo(0,-76);g.bezierCurveTo(47*j,-138,32*j,-53,19*j,-79);style(null,'#28150e',5);style(null,'#d59643',2)}end()
}
function owlet(t,x,y,k,angle,beatW=1){
 let o=imgs.owl;wrap(x,y,angle,k/1024);
 for(let j of [-1,1]){
 let w=sin(t*10+.2),open=.83+beatW*(.59*w+.12);
 wrap(j*159,-110,-j*open);
 g.drawImage(o,j<0?0:1040,0,496,1024,j<0?-410:-86,-160,496,1024);end()
 }
 g.drawImage(o,503,0,526,1024,-265,-488,526,1024);
 for(let j of [-1,1]){let x=j*87+6;halo(x,-282,72,'#fc1511',.32+.21*cos(6*t));disc(x+6*cos(t*3),-282+7*sin(t*4),14,'#26060d');disc(x-8,-294,5,'#ffca8a')}
 end()
}
function roman(t){
 let focus=track(t,[[0,659,96,3.55,.106],[1.67,640,202,2.13,.043],[3.3,638,327,1.13,0],[4.47,638,348,1.09,0],[5.18,652,407,1.16,.03],[6.21,671,436,1.41,-.024],[7.26,641,397,1.32,-.02],[8.19,651,436,1.40,.038],[8.88,776,407,1.55,.019],[9.76,856,481,1.99,-.01],[11.44,850,470,1.83,-.02],[12.37,657,369,1.10,0],[13.18,640,325,1.14,0],[14.53,640,252,2.64,0]]);
 let [cx,cy,z,rot]=focus,v=hit(5.86,t,.64)+hit(7.56,t,.53)+hit(8.43,t,.8)+hit(3.62,t,.66);
 wrap(640+v*14*sin(84*t),360+13*v*sin(64*t),rot,z);g.translate(-cx,-cy);
 g.drawImage(imgs.dial,-8,-6,1296,732);
 let key=beat(4.82,11.4,t,.51),hour=path(t,[0,5.51,3.4,5.83,4.37,5.98,5.86,4.83,6.43,6.47,7.56,4.71,8.01,6.08,8.43,4.48,9.02,5.22,11.68,5.74,12.5,TAU]);
 let extended=beat(5.35,8.98,t,.42);
 g.save();g.globalAlpha=1-s(11.86,12.5,t);goldBlade(t,640,252,6.11+floor(t)*.094+.09*s(.68,.84,t%1),196,false);
 goldBlade(t,640,252,hour,151+56*extended,1);
 disc(640,252,17,'#f1b946','#281720',4);disc(640,252,10,'#7b1814','#b58738',2);end();
 let owl=track(t,[[0,-520,119,246,.08],[1.95,229,-270,411,.16],[2.76,445,76,388,.22],[3.53,603,327,618,.03],[4.48,430,324,545,.062],[5.34,228,244,407,.32],[5.87,437,368,422,.46],[6.45,299,217,432,.08],[7.55,442,358,432,.42],[7.97,340,192,445,.34],[8.43,478,358,457,.65],[9.17,339,232,480,.21],[10.71,351,382,569,.09],[11.51,462,262,504,.18],[12.12,536,222,312,.47],[12.91,401,206,392,-.38],[13.69,233,-207,501,-.61]]);
 let dash=s(11.92,12.97,t),sh=beat(5.37,6.34,t,.21)+beat(7.1,7.97,t,.22)+beat(8.11,8.52,t,.116),jump=4*ramp(6.26,6.98,t)*(1-ramp(6.26,6.98,t)),fall=ramp(8.42,9.04,t);
 let hx=track(t,[[0,1478],[3.9,1341],[5.14,771],[5.39,722],[5.67,737],[5.86,712],[5.97,755],[6.28,779],[7,702],[7.26,719],[7.56,707],[7.71,750],[8.26,719],[8.43,730],[9.04,946],[9.19,939],[9.45,921],[11.62,914],[11.95,852],[12.34,734],[13.34,646]])[0];
 let P=gateView.compact,impact=hit(5.86,t,.9)+hit(7.56,t,.79)+hit(8.43,t,.64);
 // Close the distance in the vertical composition and land both blows against the brace.
 let close=P*beat(4.55,9.32,t,.61);
 hx=lerp(hx,658+(hx-658)*.69,close);owl[0]+=close*66;
 let plant=beat(6.09,6.31,t,.1)+beat(6.96,7.27,t,.118)+beat(11.69,12.08,t,.16),crush=beat(9,9.28,t,.11);

 let ring=s(11.51,12.73,t);if(ring){
 let R=149*ring;halo(640,252,R*1.56,'#ffeda1',.91);
 disc(640,252,R,'#e94414','#fff6bd',4);
 g.save();disc(640,252,R);g.clip();g.drawImage(imgs.sea,613,162,401,403,640-R,252-R,R*2,R*2);end()
 }
 shadow(owl[0],612,owl[2]*.56,.56);owlet(t,...owl);
 if(t>3.91&&t<13.29){
 let pc=beat(9.39,11.9,t,.201),h=1-dash*.995;
 runner(t,hx,599,.846*h*(1-.138*close),-1,{hop:jump*(153-gateView.wide*43)+4*fall*(1-fall)*127+dash*344,step:(1312-hx)/35,run:beat(3.9,5.44,t,.18)+beat(11.48,12.23,t,.16),knee:sh*.53+pc*.54+.67*plant+.79*crush,guard:sh,look:-.78+pc*1.47+.45*impact,lean:.25*sh+.42*pc+.21-.5*impact+.31*crush,air:jump+sin(fall*PI)+dash,spin:-s(0,.989,fall)*TAU-dash*1.27,pc,shock:beat(8.39,9.67,t,.19),recoil:impact,squash:.1*crush+.073*plant-.076*jump});
 if(sh>.01){wrap(hx-112,451,.48,sh);g.shadowBlur=19;g.shadowColor='#ffc55e';txt('{',0,0,151,'#fff2a4','Consolas',700,'center',5);end()}
 }
 for(let m of [5.86,7.56,8.43])sparks(t-m,618,432,36,'#ffe6ad',1.12);
 if(t>8.43&&t<8.95)for(let i=0;i<9;i++){let a=t-8.43;wrap(618+800*a*rnd(i),421-780*rnd(i+4)*a+1430*a*a,a*i);txt(i%2?'/':'}',0,0,32,paper,'Consolas');end()}
 dust(t,'#ffe4aa',111,.69);end();
 let pc=beat(9.39,11.9,t,.201);
 if(pc>.001)typing(t,9.67,1.52,'portal("dawn")',gateView.cx-47*(1-P),gateView.top+gateView.h*.236,min(1.46,gateView.w/409)*pc);
 openingText(t);
 shade(.39-.29*s(12.26,14.23,t))
}
function seaBird(t,x,y,z,a,white=true){
 wrap(x,y,a,z);let f=sin(5*t)*.64,c=white?'#fff7df':'#193456';
 for(let j of [-1,1]){
 wrap(0,0,0,j,1);
 g.beginPath();g.moveTo(0,1);g.bezierCurveTo(22,-14-f*50,58,-28-f*62,99,-9-f*77);g.bezierCurveTo(65,-18-f*58,32,8-f*45,4,8);g.closePath();style(c,'#304462',1.15);
 poly([69,-14-f*59,99,-9-f*77,83,-16-f*66],'#203552');end()
 }
 disc(0,5,9,c,'#1d3953',1.2,6);end()
}
function skiff2d(t,x,y,k){
 wrap(x,y,.025*cos(t*2),k);
 let brown='#292634',blue='#203852';
 shadow(7,8,223,.3);
 poly([-214,-66,-160,-38,82,-38,217,-65,156,5,66,18,-144,15],brown);
 for(let j=0;j<4;j++){let l=-46+j*12;line([-195+j*15,l-3,-130,l+12,76,l+14,190-j*8,l],'#af7953',3)}
 line([-211,-65,-155,-42,92,-42,216,-66],blue,8);
 line([-151,-41,-145,-244],blue,7);line([-145,-236,-208,-59],blue,2);
 g.beginPath();g.moveTo(-137,-233);g.quadraticCurveTo(-37,-216,-58,-68);g.lineTo(-137,-75);style('#f9eaca',blue,2.7);
 for(let j=0;j<7;j++)line([-136,-225+j*23,-115+57*(1-pow(.98-j*.137,2)),-218+j*24],'#d4a57d',2);
 line([-141,-226,-138,-69],blue,3);
 if(t>1.43&&t<9.12){
 let q=pow(ramp(1.56,2.65,t),2),a=s(8,8.73,t),flip=1;
 runner(t,43+78*a,-41,.728*(1-.983*a),flip,{clear:true,hop:(1-q)*385+a*209,knee:.94*beat(2.6,3.09,t,.144)+.64*beat(7.78,8.13,t,.126),squash:.139*beat(2.61,2.99,t,.103),lean:.33*beat(2.66,3.21,t,.18)-.21*beat(4.15,4.81,t,.22),eyes:-1.96*beat(3.41,4.86,t,.16),look:-1.13*beat(3.54,6.59,t,.31),air:1-q+a,shock:beat(2.18,3.52,t),hand:beat(5.13,6.62,t),grin:true,pc:beat(6.49,8.12,t,.19),spin:-.36*(1-q)+.46*a})
 }
 end()
}
function woodprint(u){
 let zoom=path(u,[-1,2.73,0,2.61,2.33,1,4.43,1.06,6.8,1.36,8.55,1.22,10.49,1.01]);
 let dx=path(u,[-1,623,2.36,641,5,625,7.56,648,10.5,641]),dy=path(u,[-1,278,2.45,360,4.35,381,6.82,424,10.4,361]);
 wrap(640,360,0,zoom);g.translate(-dx,-dy);g.drawImage(imgs.sea,-2,-2,1284,724);
 for(let i=0;i<110;i++){let x=191+rnd(i)*1070+sin(u+i)*17,y=492+rnd(i+88)*220;
 g.globalAlpha=.1+.42*abs(sin(i+u*1.55));line([x,y,x+27*rnd(i+39),y],abs(x-644)<86?'#ffcf80':'#fff7c8',1.18+rnd(i))}g.globalAlpha=1;
 for(let i=0;i<7;i++)seaBird(u+i*.7,65+u*98-i*37,288-12*i+sin(1.8*u-i)*14,.112+rnd(i)*.08,-.13*cos(i+u),false);
 let x=428+u*27,y=607+6*cos(u*2);

 if(u>7.57&&u<9.3){
 let k=s(7.59,8.13,u)*(1-s(8.81,9.3,u));
 wrap(x+122,y-223,0,k);g.save();disc(0,0,77,'#fff7da','#153355',3);g.clip();g.drawImage(through(),-145,-81,290,163);end();end()
 }
 if(u>-.3)skiff2d(u,x,y,.95);
 for(let j=0;j<6;j++)for(let i=0;i<9;i++){g.beginPath();g.moveTo(-16,656+j*12+i*1.5);for(let k=0;k<23;k++)g.lineTo(k*61,649+j*12+i*1.45+9*sin(k*.96+u*1.66+j)+sin(k+.6*u)*4);style(null,i?'#adc8c241':'#204366ac',i?.8:5)}
 end();
 if(u>5.98&&u<8.1)typing(u,6.61,1.11,'portal("port")',gateView.cx+(1-gateView.compact)*58,gateView.top+gateView.h*.334,min(1.036,gateView.w/392)*beat(6.42,8.09,u,.2));
 if(u>4.22&&u<7.57)seaBird(u,1332-(u-4.22)*468,249+89*cos(u*2.2),.42+.45*sin(PI*s(4.24,7.57,u)),.15*sin(u*3));
}
function through(){return imgs.port}
function birdWipe(t){
 // The print's trailing edge follows the same gull across the real harbour.
 let u=ramp(23.1,25.78,t),bird=lerp(-362,1727,u),cy=166+sin(u*PI)*127,z=1.19+.9*sin(u*PI);
 let head=bird-89+21*sin(5*u),profile=[];
 for(let j=0;j<=154;j++){
 let y=j*4.75;profile.push(head-.00069*(y-cy)*(y-cy)+12*sin(.024*y+5*u)+rnd(j)*10,y)}
 g.save();poly([-355,0,...profile,-355,H]);g.clip();if(paced.fast){if(paced.wet)g.clearRect(0,0,W,H);else g.drawImage(imgs.port,0,0,W,H)}else town(max(0,t-24.5));end();
 line(profile,'#a36739',10);line(profile,'#fff3d8',8);
 if(u<.94)seaBird(.07+u*.267,bird,cy,z,.157*sin(u*6),true);
}







;
const speechLines=[
 [17.31,18.98,0,'Hey! You just missed the ferry.','嘿，你刚错过渡船了！'],
 [19.07,20.61,0,"So, where are you headed?",'那你打算去哪儿？'],
 [20.66,22.77,1,'Inside that leaf.','去那片叶子里面。'],
 [22.90,24.14,0,'You mean ON the leaf?','你是说，在叶子上？'],
 [24.21,26.00,1,'IN. Want a ride?','是里面。捎你一程？'],
 [26.11,27.19,0,"I call shotgun!",'我坐副驾！'],
 [32.67,34.74,0,'Okay… definitely IN.','好吧……还真是里面。']];
function captions(t){
 let info=speechLines.find(a=>t>=a[0]&&t<a[1]);if(!info)return;
 let [a,b,cmd,en,zh]=info,p=beat(a,b,t,.077);
 g.save();g.globalAlpha=p;
 let fade=g.createLinearGradient(0,458,0,720);fade.addColorStop(0,'#0b061a00');fade.addColorStop(1,'#0b061abb');box(0,458,W,264,fade);
 g.translate(0,-gateView.portrait*min(108,43*884/gateView.w));
 let yy=575;
 if(cmd){
  let v=en.slice(0,Math.ceil(en.length*ramp(a,a+.48,t)));
  let len=en.length*23.3+108;
  box(640-len/2,yy-35,len,70,'#0b1925f2',11,'#f9efd9',2);txt('› '+v+(sin(t*18)>0?'▏':''),640-len/2+26,yy,42,mint,'Consolas',700,'left')
 }else{
  const arr=[...en.matchAll(/ON|IN/g)];g.font='900 48px Arial';let x=640-g.measureText(en).width/2,start=0;
  for(let [i,m] of [...arr,{index:en.length,0:''}].entries()){let v=en.slice(start,m.index);txt(v,x,yy,48,'#fff9e7','Arial',900,'left',9);x+=g.measureText(v).width;txt(m[0],x,yy,48,'#ffcf44','Arial',900,'left',9);x+=g.measureText(m[0]).width;start=m.index+m[0].length}
 }
 txt(zh,640,639,34+5*gateView.compact,'#fff7e4','"Microsoft YaHei"',700,'center',6);end()
}



;
'use strict';
// View from the pier traveller's eyes. Two sets share a camera, a runner and the same depth buffer.
const field=new T.Scene(),outside=group(field),inside=group(field),bakeClock={value:0};
const floatLight=new T.HemisphereLight(0xfff9db,0x5e7b63,1.67);field.add(floatLight);
light(field,0xfff9d7,2,-2,7,4);light(field,0xcaff7c,3,-6,4,-8);
const sunRay=vec(-.52,.42,-1).normalize();
function aurora(land){
 const a=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{exterior:{value:land?1:0}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform float exterior;
 void main(){
 vec3 d=normalize(ray);float up=smoothstep(-.3,.7,d.y);
 float k=max(0.,dot(d,normalize(vec3(-.43,.35,-1.))));
 vec3 sky=mix(vec3(.007,.041,.041),vec3(.046,.38,.285),up);
 sky+=vec3(.33,.47,.098)*pow(k,11.);
 if(exterior>.5)sky=mix(vec3(.013,.062,.018),vec3(.216,.33,.043),up)+vec3(.9,.75,.26)*pow(k,6.);
 sky+=vec3(2.,1.3,.72)*pow(k,89.)+vec3(3.,2.,2.)*pow(k,1850.);
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`});
 let dome=shape(land?outside:inside,new T.SphereGeometry(138,32,16),a,0,0,0,1);
 dome.renderOrder=-20;return dome
}
const canopy=aurora(true),submerged=aurora(false);
const bokehTex=texture(768,384,(c,w,h)=>{
 for(let i=0;i<340;i++){
  let x=w*rnd(i+112),y=h*rnd(i+77),r=4+56*rnd(i+43)**2;
  let d=c.createRadialGradient(x,y,0,x,y,r);
  let v=['#062e16','#33450f','#629b22','#94af1e','#d3da58','#fffdb3','#fffbd3'][floor(rnd(i+91)*7)];
  d.addColorStop(0,v+'dd');d.addColorStop(.59,v+'b7');d.addColorStop(1,v+'00');c.fillStyle=d;c.fillRect(x-r,y-r,r*2,r*2)
 }
});
let flares=[];
for(let j=0;j<3;j++){
 let blur=shape(outside,new T.PlaneGeometry(163,81),new T.MeshBasicMaterial({map:bokehTex,fog:false,transparent:true,opacity:.73-j*.133,depthWrite:false}),3,12,-80+j*25,1);
 blur.renderOrder=-17+j;flares.push(blur)
}
function cloud(p,n,land){
 let position=[],ink=[],size=[];
 for(let i=0;i<n;i++){
  let r=rnd(8*i+398);
  position.push((rnd(8*i+5)-.5)*(land?28:38),-5+rnd(8*i+6)*(land?20:26),10-rnd(i*8+9)*(land?47:133));
  ink.push(.47+.53*r,.91+.09*r,.58-.21*r);size.push(.4+2.76*rnd(i+35)**5)
 }
 let geo=new T.BufferGeometry();
 for(let [nm,ar,k]of [['position',position,3],['hue',ink,3],['size',size,1]])geo.setAttribute(nm,new T.Float32BufferAttribute(ar,k));
 let m=new T.ShaderMaterial({uniforms:{t:bakeClock},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
 vertexShader:`attribute float size;attribute vec3 hue;uniform float t;varying vec3 col;varying float a;
 void main(){vec3 p=position;p.xy+=vec2(.42*sin(p.z*42.+t*1.4),.23*cos(t*1.63+p.x*91.));
 vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q;
 a=.89*smoothstep(.28,1.6,-q.z)*(1.-smoothstep(14.,39.,-q.z));col=hue;gl_PointSize=min(81.,size*57./max(.1,-q.z));}`,
 fragmentShader:`varying vec3 col;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(col,a*(.41*exp(-r*r*3.8)+.94*exp(-r*r*41.)));}`});
 let o=new T.Points(geo,m);o.frustumCulled=false;p.add(o)
}
cloud(outside,760,true);cloud(inside,6300,false);
// Separate main rib, lateral veins and capillaries in a repeatable albedo / height texture.
const ribs=texture(1024,1536,(c,w,h)=>{
 c.fillStyle='#050505';c.fillRect(0,0,w,h);
 function stroke(x,y,X,Y,b,width,color){
  c.strokeStyle=color;c.lineCap='round';c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+X)/2,(y+Y)/2+b,X,Y);c.stroke()
 }
 for(let i=-1;i<13;i++)for(let j of [-1,1]){
  let y=i*143+(j+1)*25;
  for(let m=0;m<48;m++){
   let r=m/48,l=28+rnd(i+m)*78,x=w*.5+r*w*.48*j,v=y-275*r+59*r*(1-r);
   let X=x+l*j,Y=v-l*(.39+rnd(m+165));
   stroke(x,v,X,Y,-13,1.65,'#545454');stroke(x,v,X,v+l*.22,3,1.33,'#323232');
   for(let n=1;n<7;n++){let f=n/7;stroke(lerp(x,X,f),lerp(v,Y,f),lerp(x,X,f)+j*(4+14*rnd(n)),lerp(v,Y,f)+19,0,.65,'#555555')}
  }
  for(let [w0,col] of [[18,'#454545'],[8,'#838383'],[3,'#dbdbdb']])stroke(w/2,y,w/2+j*542,y-301,25,w0,col)
 }
 for(let [w0,col]of [[56,'#303030'],[32,'#777777'],[17,'#aaaaaa'],[8,'#fafafa']])stroke(w/2,-20,w/2,h+12,0,w0,col);
});
ribs.colorSpace=T.NoColorSpace;ribs.wrapT=T.RepeatWrapping;
function onLeaf(x,z){let v=x+.44*sin(z*.39);return -.31+.021*x*x+.26*sin(.355*z+.47*x)+.18*cos(.71*x+z*.36)+.32*Math.exp(-v*v/.22)}
const surfaceMat=new T.ShaderMaterial({
 uniforms:{rib:{value:ribs}},
 vertexShader:`varying vec3 p;varying vec3 n;void main(){p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform sampler2D rib;varying vec3 p;varying vec3 n;
 float hash(vec2 v){return fract(sin(dot(v,vec2(117.55,32.41)))*21461.53);}
 void main(){vec2 uv=vec2((p.x+.44*sin(p.z*.39))/22.+.5,-p.z/33.);
 float l=texture2D(rib,uv).r;
 float slope=texture2D(rib,uv+vec2(.002,.001)).r-l;
 float rough=hash(floor(uv*3200.));
 vec3 normal=normalize(n-vec3(slope,.0,slope*.28)+.11*rough);
 vec3 eye=normalize(cameraPosition-p);
 float f=pow(1.-max(dot(normal,eye),0.),4.);
 float ray=.51+.22*sin(1.38*p.x-.38*p.z)+.15*sin(.43*p.z+p.x)+.14*sin(6.*p.x+2.*p.z);
 float V=.25+clamp(dot(normal,normalize(vec3(-.45,.62,-.9))),0.,1.);
 vec3 col=mix(vec3(.008,.061,.008),vec3(.112,.328,.008),smoothstep(-.21,1.03,ray))*V;
 col+=l*vec3(.235,.36,.017)+f*vec3(.075,.148,.067)+rough*.029;
 col+=pow(max(0.,dot(reflect(-eye,normal),normalize(vec3(-.36,.57,-1.)))),11.)*vec3(.38,.41,.092);
 col=mix(col,vec3(.245,.394,.072),smoothstep(11.,43.,length(cameraPosition-p)));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`});
const leafSkin=new T.PlaneGeometry(22,49,120,136);
for(let i=0;i<leafSkin.attributes.position.count;i++){
 let p=leafSkin.attributes.position,x=p.getX(i),z=-p.getY(i)-14;p.setXYZ(i,x,onLeaf(x,z),z)
}
leafSkin.computeVertexNormals();shape(outside,leafSkin,surfaceMat,0,0,0,1);
const waterDrop=new T.ShaderMaterial({uniforms:{},transparent:true,depthWrite:false,
 vertexShader:`varying vec3 n,p;void main(){vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);p=v.xyz;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec3 n,p;void main(){
 vec3 N=normalize(n),eye=normalize(-p);
 float edge=pow(max(0.,1.-dot(N,eye)),2.4);
 float gleam=pow(max(0.,dot(N,normalize(vec3(-.42,.58,1.)))),78.);
 float sky=smoothstep(-.08,.68,N.y);vec3 c=mix(vec3(.001,.045,.013),vec3(.46,.813,.57),sky);
 c+=pow(max(0.,-N.y),3.)*vec3(.86,1.08,.06)+vec3(edge*.71)+vec3(gleam*3.);
 gl_FragColor=vec4(c,clamp(.50+gleam+.49*edge,0.,1.));
 #include <colorspace_fragment>
 }`});
const waterCells=[],dewShades=[];
for(let i=0;i<131;i++){
 let j=i%2?1:-1,x=j*(1.21+rnd(i*2+901)*9.3),z=5-rnd(i+671)*37,r=.046+rnd(i+196)**4*.52;
 if(i<5)[x,z,r]=[[-2.58,-1.29,1.24],[2.8,-4.3,1.47],[-2.02,-11.4,.85],[2.69,-15,1.32],[.04,-24.7,3.38]][i];
 if(abs(x)<1.93&&i>4)r*=.24;
 let y=onLeaf(x,z);waterCells.push([x,y+r*.615,z,r,r*.83,r]);dewShades.push([x,y+.042,z,r*1.12,.045,r*1.05])
}
function collection(parent,geo,material,list){
 let mesh=new T.InstancedMesh(geo,material,list.length);
 for(let i=0;i<list.length;i++){
  let [x,y,z,w,h,d,rz=0,rx=0,ry=0,col]=list[i];
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  if(col)mesh.setColorAt(i,new T.Color(col))
 }
 parent.add(mesh);return mesh
}
collection(outside,midRound,waterDrop,waterCells.slice(5));collection(outside,new T.SphereGeometry(1,36,24),waterDrop,waterCells.slice(0,5));
collection(outside,smallRound,new T.MeshBasicMaterial({color:'#173808',opacity:.31,transparent:true,depthWrite:false}),dewShades);
const footPrint=group(outside);
let footShade=billboard(footPrint,2.05,1.4,0,0,0,shadowTex);footShade.rotation.x=-PI/2;



;
'use strict';
// Stacked thylakoid membranes. Caps, rolled lip and undercut seam form one smooth revolved profile.
const strata=[],ropes=[],lichen=[],antenna=[],rays=[];
let profile=[[0,-.45],[.81,-.46],[.944,-.38],[.996,-.22],[1,.15],[.986,.27],[.96,.381],[.91,.455],[.51,.48],[0,.48]];
const granumGeo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),40);
const membrane=new T.ShaderMaterial({uniforms:{t:bakeClock},vertexShader:`
 varying vec3 p,local,N;varying float seed;
 void main(){
 vec3 v=position;local=v;mat4 m=instanceMatrix;
 seed=m[3].x*19.+m[3].z*.35;
 v.xz*=1.+.021*sin(v.z*7.+v.x*4.7+seed)+.009*sin(12.*v.z+5.*v.x+seed);
 vec4 world=m*vec4(v,1.);
 world.y+=.092*sin(world.x*1.22+world.z*.37)+.056*sin(world.z*2.1+world.x*.67);
 p=world.xyz;N=normalize(normal+vec3(.035*sin(11.*v.x+seed),0.,.047*cos(11.*v.z+seed)));
 gl_Position=projectionMatrix*viewMatrix*world;}`,
 fragmentShader:`varying vec3 p,local,N;varying float seed;uniform float t;
 float jitter(vec2 p){return fract(sin(dot(p,vec2(45.32,154.665)))*37651.3);}
 void main(){
 vec3 n=normalize(N),e=normalize(cameraPosition-p);
 float x=atan(local.z,local.x),a=abs(local.y);
 float u=clamp(.56+n.y*.34+n.x*-.22,0.,1.);
 float v=sin((local.x+local.z)*66.+seed)*.027+sin(35.*x+seed)*.031;
 float specks=jitter(floor((p.xy+p.zy)*73.));
 float rim=pow(max(0.,1.-dot(n,e)),3.);
 float ribs=smoothstep(.68,1.,.5+.5*sin(192.*x+1.52*sin(local.y*6.)))*.14;
 float glisten=.48+.24*sin(.725*p.x+1.3*p.z+.83*t)+.15*sin(.392*p.z+.78*p.y-.48*t);
 vec3 c=mix(vec3(.002,.024,.022),vec3(.057,.244,.006),clamp(u+v+.079*sin(seed),0.,1.));
 c*=.55+glisten+.14*specks+.7*ribs;
 c+=vec3(.048,.24,.072)*rim;
 c+=vec3(.197,.387,.029)*smoothstep(.173,.42,local.y)*(.4+glisten)*(.54+.46*specks);
 float cell=length(fract(vec2(164.*x/3.14159,local.y*7.))-.5);
 c*=.42+.58*smoothstep(-.4,-.07,local.y);
 c*=.45+.55*smoothstep(-.93,.83,sin(.41*p.x+.32*p.z+.08*t)+.26*cos(1.16*p.x-.53*p.z));
 c+=vec3(.251,.58,.095)*smoothstep(.163,.315,local.y)*(1.-smoothstep(.31,.46,local.y))*(.57+.43*specks);
 c+=vec3(.04,.076,.004)*(1.-smoothstep(.05,.47,cell))*(1.-abs(n.y))*(.16+.83*glisten);
 float edges=pow(max(0.,dot(reflect(-e,n),normalize(vec3(-.45,.7,-.38)))),16.);
 c+=edges*vec3(.35,.52,.26);
 c+=vec3(.21,.39,.12)*pow(abs(sin(1.32*p.x+2.17*p.z+.47*t)*sin(2.25*p.x+1.43*p.z-.48*t)),11.)*u;
 float depth=length(cameraPosition-p);
 c=mix(c,vec3(.001,.063,.068)+vec3(.029,.078,.041)*clamp(.14+p.y/12.,0.,1.),1.-exp(-.033*depth-.00083*depth*depth));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
function tower(x,z,r,n,y,id){
 let angle=id===18?0:.084*sin(id*7.79);
 for(let k=0;k<n;k++){
  const d=(k-n+1)*.62,R=r*(.982+.024*sin(k*.72));
  strata.push([x+sin(id+k*.3)*.14,y+d-.278,z+.07*sin(.53*k),R,.553,R,angle,.036*sin(id),k*.02]);
 }
 for(let m=0;m<107;m++){
  let f=TAU*m*.382,rho=r*sqrt(rnd(m*137+id+98))*.95,w=.027+.069*rnd(5*id+m+32),q=x+rho*cos(f);
  lichen.push([q,y+w*.3+(q-x)*angle,z+rho*sin(f),w,w*1.54,w,.2,f,0,m%5===0?'#bedf27':'#4a9321']);
 }
}
// Leave physical openings for the banking camera between the foreground columns.
const layout=[[-6,3,3.65,11,6],[7,0,3.97,14,8],[-7,-10,4.08,15,2.4],[6,-13,4.11,13,5.6],
 [-8.9,-22,4.72,21,9],[2.93,-24,3.72,16,7.8],[-4.12,-34,3.95,16,7.4],[9,-36,4.3,12,2.6],
 [2.66,-47,4.55,23,10.86],[13.02,-46.8,3.64,19,10.04],[-8,-53,4.9,21,9.68],[8.4,-58,4.26,15,4.72],
 [4.61,-69,5.03,20,7.65],[-8.64,-69,4.96,19,8.2],[-5.86,-78,4.16,15,3.32],[9.64,-81,4.5,15,9.37],
 [6.98,-92.87,3.91,19,8.22],[-6.87,-91,3.59,17,6.94],[-1.1,-107,4.19,12,0],
 [-10,-121,5.22,17,3.61],[8,-119,4.32,18,1.1],[3,-128,3.42,21,5.21]];
layout.push([-2.14,-23,3.94,8,.82],[-1.01,-70,4,9,.5],[.25,-81,3.7,8,2.23]);
for(let i=0;i<32;i++){
 let j=i%2?1:-1;
 layout.push([j*(14+rnd(i+3)*8),6-floor(i/2)*8.1,3.4+rnd(i)*2.79,12,2+10*rnd(i+12)])
}
layout.forEach((a,i)=>tower(...a,i));
collection(inside,granumGeo,membrane,strata);
collection(inside,new T.IcosahedronGeometry(1,0),new T.MeshPhongMaterial({shininess:36}),lichen);
const bridgeMat=new T.MeshPhongMaterial({color:0x60a12b,shininess:24,specular:0x8cac4a});
function join(nodes,r){
 let curve=new T.CatmullRomCurve3(nodes.map(p=>vec(...p)));
 let b=shape(inside,new T.TubeGeometry(curve,29,r,11,false),bridgeMat,0,0,0,1);
 for(let i=0;i<90;i++){
  let p=curve.getPoint(i/90),w=.061+.054*rnd(i),f=i*.95;
  antenna.push([p.x,p.y+r*cos(f),p.z+r*sin(f),w,w,w,0,0,0,i%4?'#adc532':'#f4dc3b'])
 }
}
join([[-7,-.41,-10],[-3,-1.06,-12],[2,-.82,-11],[6,-.72,-13]],.34);
join([[-7,10.08,-53],[.8,10.02,-56],[13,8.81,-46]],.53);
// Corrugated connecting membranes form the actual overhead, side and lower limits of the route.
// Raised lobes at their rims give a scale cue when the viewer passes within an arm's length.
const crossings=[],proteins=[],dots=[];
function sill(nodes,r,id){
 const curve=new T.CatmullRomCurve3(nodes.map(a=>vec(...a)));
 crossings.push({curve,r});
 const rim=new T.MeshPhongMaterial({color:id===1?0x83ac29:0x5c9932,shininess:37,specular:0xe4f070});
 shape(inside,new T.TubeGeometry(curve,54,r,22,false),rim,0,0,0,1);
 const count=Math.round(curve.getLength()*5);
 const colors=['#c4d63e','#b0c53c','#7bac3b','#7da91e','#ebbc32'];
 for(let i=0;i<count;i++){
  const p=curve.getPointAt(i/count),tangent=curve.getTangentAt(i/count);
  const side=vec(0,0,1).cross(tangent).normalize(),front=tangent.clone().cross(side);
  for(let j=0;j<12;j++){
   const a=TAU*j/12+.137*sin(i*.24)+.02*i+.051*rnd(i+12*j),n=side.clone().multiplyScalar(cos(a)).addScaledVector(front,sin(a));
   const d=.084+.093*rnd(3*i+43*j),q=p.clone().addScaledVector(n,r-.027);
   proteins.push([q.x,q.y,q.z,d*.85,d,d,.15*i,a,0,colors[(i%17<3?4:j%4)]]);
   if((i+j)%3===0){
    q.addScaledVector(n,d*.83);
    dots.push([q.x,q.y,q.z,.056,.066,.056,0,0,0,j%2?'#ffe989':'#ebff98']);
   }
  }
 }
}
sill([[-9,4.67,-22],[-5.49,3.91,-23.3],[-3.2,3.55,-24],[-1.45,3.79,-24.17],[2,4.87,-24]],.81,1);
sill([[-4,2.55,-34],[1.51,3.33,-35.37],[4.84,3.17,-39],[4.01,2.6,-45]],.56,0);
sill([[-9,7.21,-69],[-5.74,5.66,-68.1],[-2.19,3.64,-68.59],[.43,3.08,-69.14],[4.96,2.14,-69]],.88,2);
sill([[-5.86,2.31,-78],[.84,2.93,-79.7],[2.86,3.54,-80.26],[9.52,5.97,-81]],.78,1);
collection(inside,new T.IcosahedronGeometry(1,0),new T.MeshPhongMaterial({shininess:23,specular:0xb6ce76}),proteins);
collection(inside,new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),dots);
join([[-7,.47,-91],[.62,-.87,-94],[6,.39,-93]],.36);
collection(inside,new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),antenna);
const shaft=texture(96,128,(c,w,h)=>{
 let a=c.createLinearGradient(0,0,w,0);['00','09','45','12','00'].forEach((o,i)=>a.addColorStop(i/4,'#eaff96'+o));c.fillStyle=a;c.fillRect(0,0,w,h);let e=c.createLinearGradient(0,0,0,h);e.addColorStop(0,"#0000");e.addColorStop(.34,"#000");e.addColorStop(.64,"#000");e.addColorStop(1,"#0000");c.globalCompositeOperation="destination-in";c.fillStyle=e;c.fillRect(0,0,w,h)
});
const sunMat=new T.MeshBasicMaterial({map:shaft,transparent:true,opacity:.21,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide});
for(let i=0;i<48;i++){let z=10-rnd(i+540)*130;rays.push([rnd(i+4)*32-16,6,z,2+rnd(i*6)*5.7,51,1,.39+.08*sin(i),-.049,0])}
collection(inside,new T.PlaneGeometry(),sunMat,rays);
const inFog=new T.FogExp2(0x18635b,.044),outFog=new T.FogExp2(0xc6df68,.042);
const landingShadow=billboard(inside,1.9,1.2,-1.42,.096,-107,shadowTex);landingShadow.rotation.x=-PI/2;





;
'use strict';
// Both arms share the camera's transform. The cloth cuff identifies the viewer as Liezus.
const passenger=group(field),wrists=[];
const cuffShade='#8f461f';
for(let j of [-1,1]){
 let shoulder=group(passenger),palm=group(shoulder);
 let sleeve=shape(shoulder,new T.CylinderGeometry(.081,.125,1,19),coat,0,0,0,1);
 let cuff=shape(shoulder,cylG,cuffShade,0,0,0,1);
 let stitch=shape(shoulder,cylG,'#ffc447',0,0,0,1);
 ball(palm,skin,0,0,-.044,.092,.062,.107,.006);
 ball(palm,skin,j*-.067,.019,-.058,.047,.039,.072,.005).rotation.y=.61*j;
 // Only part of the fingers is visible above the curved, mitten-like palm.
 for(let i=0;i<4;i++){
  let x=(i-1.5)*.039;
  let finger=ball(palm,skin,x,.001,-.118+.007*i,.0256,.046,.062-.003*i,.003);
  finger.rotation.y=-x*2.1;finger.rotation.x=.12+.1*i
 }
 wrists.push({j,palm,sleeve,cuff,stitch})
}
function hands(t,bank,flash){
 let P=gateView.compact,v=gateView,glide=beat(2.11,12.16,t,.61),dash=beat(.05,2.19,t,.19);
 let rescue=s(11.56,12.85,t),gap=beat(3.44,4.67,t,.51);
 passenger.position.copy(camera.position);passenger.quaternion.copy(camera.quaternion);
 for(let {j,palm,sleeve,cuff,stitch} of wrists){
  const k=j>0,phase=12.63*t+j*PI/2;
  let reach=path(t,[0,k?.41:.01,.49,k?.78:.48,1.09,.09,1.9,.31,2.7,k?1:.57,3.11,.96,3.84,.11,4.67,k?.5:.12,5.74,.08,6.8,k?.24:1,7.38,k?.41:.26,8.38,k?.84:.1,9.09,.09,9.8,k?.12:.92,10.75,k?.85:.18,11.33,.031,12,k?.56:.16,12.68,k?1:.52,13.6,k?.95:.74]);
  let action=reach-.14*dash*sin(phase)+glide*.072*sin(t*5+.74*j);
  let h=Math.tan(camera.fov*rad*.5),w=h*v.w/H,H0=h*v.h/H;
  let z=.61+.17*action+.12*rescue;
  // One hand instinctively shields the head. Retract the elbow as the edge whips past.
  const shield=k?beat(6.12,6.85,t,.24)+beat(8.94,9.61,t,.25):beat(7.43,8.23,t,.265);
  const skim=k?beat(7.9,8.64,t,.24)+beat(10.23,10.86,t,.24):beat(6.28,7.39,t,.31)+beat(9.25,10.23,t,.27);
  const retract=(k?beat(8,8.34,t,.13):beat(7.66,8.34,t,.21)+beat(9.3,10.04,t,.21));
  let reflex=max(shield,skim);
  z=lerp(z,.63+skim*.14-.24*retract,reflex);
  let inset=1.06-.355*action-(.176-P*.264)*rescue*(k?1:.4);
  let height=-1.45+.826*action+.104*glide-.076*gap+.162*rescue+j*.29*bank;
  inset=lerp(inset,.68+P*.025-.05*shield,reflex);
  height=lerp(height,-.55+.64*shield-.065*skim+.08*sin(14*t+j),reflex);
  let x=z*w*j*inset-.022*bank;
  let y=z*H0*height;
  let A=[.46*j*w,-.48*H0,-.27],B=[x,y,-z],W0=(1-P*.438)*(1-.13*retract);
  // At this depth the lower end of the arm must clear the edge of the frustum.
  A[0]=.448*w*j;A[1]=-.477*H0;
  let u=vec(...B).sub(vec(...A)),l=u.length(),rot=new T.Quaternion().setFromUnitVectors(up,u.clone().normalize());
  for(let [m,f,r,b] of [[sleeve,.49,1,.98],[cuff,.846,.101,.17],[stitch,.762,.103,.038]]){
   m.position.copy(u).multiplyScalar(f).add(vec(...A));m.quaternion.copy(rot);m.scale.set(r*W0,l*b,r*W0);
  }
  palm.position.set(x,y,-z);palm.scale.setScalar(W0);
  palm.rotation.set(.48+.3*action+.24*rescue+.11*sin(6*t+1.5*j)+.53*shield,j*(.2+.31*shield)+.042*bank,j*(.54+action*.31-.34*rescue+.73*shield-.42*skim));
 }
 passenger.visible=true;
}






;
'use strict';
// Time, eye position, bank, vertical field of view. Both actor and viewer follow the same rail.
const plunge=[
 [3,0,6.8,17,.22,75],[3.7,.24,5.1,7,.16,67],[4.51,-.51,4.09,-1,-.08,56],
 [5.28,-.9,3.7,-6,-.098,52],[5.89,-1.83,3.83,-12.46,.09,64],
 // Head straight at the hanging membrane, duck and rebound.
 [6.19,-2.83,3.74,-17.73,.12,73],[6.35,-3.18,3.12,-20.42,.03,76],
 [6.56,-3.39,1.95,-23.72,-.17,81],[6.71,-3.04,1.86,-26.14,-.33,80],
 [7.09,.76,4.31,-32.75,-.14,70],[7.38,2.21,5.17,-36.4,.11,64],
 // Centre the looming stack before throwing the weight of the camera right.
 [7.58,2.96,5.32,-38.89,-.1,65],[7.82,6.02,5.87,-42.1,-.55,77],
 [8.04,8.01,6.84,-45.88,-.36,83],[8.22,8.34,7.14,-49.05,.12,79],
 [8.57,5.37,6.48,-55.8,.41,74],[8.92,.53,4.94,-62.1,.14,66],
 // Drop into the slot, clear the lower lip and climb through the last turn.
 [9.07,-.76,4.42,-64.03,.28,68],[9.37,-2.62,1.8,-68.64,.54,82],
 [9.53,-2.58,1.49,-71.42,.19,83],[9.7,-1.77,1.94,-74.48,-.32,78],
 [9.99,1.66,5.26,-79.29,-.49,75],[10.36,4.04,6.82,-85.04,.04,76],
 [10.66,3.24,6.55,-89.48,.35,72],[10.97,1.26,5.43,-93.29,.11,66],
 [11.41,.42,4.18,-96.15,-.14,59],[11.87,.23,3.39,-97.76,-.088,56],
 [12.59,-.06,2.06,-99,.059,52],[13.21,0,1.45,-100,0,48],[13.92,0,1.45,-100,0,48]
];
// The scout commits before we do. The distance shortens during braking, never jumps on rewind.
const chaseWeight=t=>beat(5.32,12.22,t,.62);
const aheadBy=t=>path(t,[3,.47,4.41,.51,5.11,.51,5.73,.46,6.12,.31,6.65,.28,7.37,.353,7.93,.278,8.78,.31,9.53,.281,10.07,.288,10.7,.364,11.28,.51,11.93,.52,12.74,.58]);
function reactions(t){
 const duck=beat(6.16,6.96,t,.32),bank=beat(7.56,8.49,t,.33),slip=beat(8.99,9.8,t,.28),crest=beat(9.74,10.49,t,.31),brush=beat(10.31,10.99,t,.31);
 return {duck,bank,slip,crest,brush}
}
function velocity(t){
 const a=track(t-.093,plunge),b=track(t+.093,plunge);
 return vec(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
}
const dashCam=[[-.43,-1.48,2.52,9,.12,58],[.3,-1.15,2.39,6.32,.1,56],[1.21,.77,1.64,-.53,-.09,59],[2.09,-.66,1.12,-9.46,.16,67],[2.77,-.07,2.51,-18.06,-.18,73],[3.36,0,1.79,-25.04,-.13,82]];
let cameraTrace=0;
function flightLens(u,land){
 let [x,y,z,bank,fov]=track(u,land?dashCam:plunge);
 const ride=land?0:chaseWeight(u),P=gateView.compact;
 // On the approach, keep looking down the collision line for a fraction longer than our guide.
 let gaze=.501+ride*(aheadBy(u)-.501-.105+.077*P);
 let follow=track(u+gaze,land?dashCam:plunge);
 let endEase=s(11.19,13.12,u);
 let lean=bank*(.72+ride*(.21-.105*P));
 let U=follow[0],V=follow[1]-.33,W0=follow[2];
 if(land){
  U=.21*sin(u*2.63);V=.71+.92*s(1.84,2.71,u);W0=min(z-5,follow[2]);
  y+=.044*sin(14.5*u)*beat(0,2.2,u);
 }else{
  if(ride){
   // Eye leads the body out of each bend. Inertia follows the turn, never randomised camera jitter.
   const {duck,bank:wall,slip,crest,brush}=reactions(u);
   V+=ride*.22;
   const scale=(1-.6*P)*ride;
   U+=scale*(-1.23*beat(7.25,7.84,u,.236)+.32*wall+.18*slip-.13*brush);
   V+=scale*(.85*beat(5.98,6.45,u,.214)-.12*duck+.69*beat(8.8,9.31,u,.2)+.23*crest);
   for(const [at,spin] of [[6.57,-1],[8.04,1],[9.34,-1],[10.08,1]]){
    const d=u-at;
    if(d<0||d>.47)continue;
    let kick=sin(27*d)*Math.exp(-10*d);
    lean+=spin*.056*kick; y+=spin*.088*kick;
   }
  }
  U=lerp(U,0,endEase);V=lerp(V,-.742,endEase);W0=lerp(W0,-107,endEase);
  const shake=.058*beat(11.67,12.81,u,.43);
  x+=shake*cos(u*53);y+=shake*sin(u*66);
 }
 camera.zoom=1;
 let vf=2*Math.atan(Math.tan(fov*rad*.5)*(1+gateView.compact*.32+gateView.wide*.12*(1-endEase)))/rad;
 cameraTo(x,y,z,U,V,W0,lerp(vf,fov,endEase),lean);
 (land?canopy:submerged).position.copy(camera.position);
 cameraTrace=lean;
}
function pilot(u,land){
 let P=gateView.compact;
 if(land){
  let [x,y,z]=track(u+.55,dashCam),jump=beat(1.76,3.26,u,.69);
  x=sin(u*2.3)*.54*(1-P*.65);z=min(z,camera.position.z-3.14);
  y=onLeaf(x,z)+.04+1.63*jump+1.03*s(2.32,3.09,u);
  let w=1-s(1.92,2.39,u);
  pose(hero,30+u,{x,y,z,k:.78,yaw:PI-.17*cos(u*3),pitch:.34+s(1.91,2.97,u)*.84,tilt:.23,walk:true,step:(9-z)*5.775,run:w,fly:1-w,crouch:beat(1.58,1.87,u,.115),roll:.16*sin(u*4)});
  footPrint.position.set(x,onLeaf(x,z)+.069,z);footShade.material.opacity=1-jump;footPrint.scale.setScalar(.84)
 }else{
  let lead=aheadBy(u),ahead=u+lead,chase=chaseWeight(u);
  let [x,y,z]=track(ahead,plunge),turn=beat(3.86,5.95,u,.54),stop=s(11.32,12.62,u),brace=beat(12.06,12.49,u,.151);
  let surf=1-s(11.46,12.24,u);
  const {duck,bank,slip,crest,brush}=reactions(ahead),tuck=max(duck,slip);
  const dart=beat(7.28,8.14,ahead,.37)-beat(8.18,9.14,ahead,.36)+beat(9.44,10.26,ahead,.32)-beat(10.32,11.24,ahead,.39);
  const drift=(1-.72*P)*(.52*sin(2*u)+.44*turn)*(1-.82*chase);
  let k=lerp(.93-.14*turn,.566,stop);
  y-=.396*beat(6.24,6.84,ahead,.219)+.16*beat(9.14,9.56,ahead,.18);
  x=lerp(x+drift,-1.41,stop);z=lerp(z,-107,s(10.8,12.56,u));
  y=lerp(y-1.05*k+.207*sin(u*3.21)-.082*turn,0,stop)+.44*beat(11.55,12.35,u,.396);
  let yaw=lerp(PI+PI*turn+.11*sin(3*u),.57,s(11.8,12.48,u));
  pose(hero,u+32,{x,y,z,k,yaw,turn:turn*.21-.41*beat(12.11,13.04,u,.27),pitch:(1.13-.96*turn)*surf,
    roll:.31*sin(3.1*u)*surf-.41*cameraTrace,fly:surf*(1-.82*turn),tilt:.17*sin(u*4)+.58*s(12.77,13.23,u),gaze:turn*-.6,
    shrug:.8*turn,point:beat(12.36,12.99,u,.2),ecstatic:turn+.86*brace,crouch:brace*.68,typing:s(12.61,12.95,u),
    tuck,steer:dart,stream:chase});
  if(chase){
   // Rotate around the spine, not the feet. Head and arms lead, legs and scarf trail.
   const flight=velocity(ahead+.075),R=hero.root,center=vec(0,k*1.04,0);
   const attitude=new T.Quaternion().setFromEuler(new T.Euler(.74+.32*tuck-.68*Math.asin(flight.y),PI-atan2(flight.x,-flight.z),.75*dart+.24*bank-.37*slip+.09*sin(u*6.2),'YXZ'));
   R.quaternion.slerp(attitude,chase);
   const offset=center.clone().applyQuaternion(R.quaternion);
   R.position.addScaledVector(center.sub(offset),chase);
  }
  landingShadow.material.opacity=s(11.84,12.37,u);
 }
}
function optics(u,land){
 const v=gateView,G=v.compact;
 if(land){
  let sunX=v.cx-v.w*.255;
  g.save();g.globalCompositeOperation='screen';
  halo(sunX,82,342,'#ffd660',.68);halo(sunX,82,84,'#ffffa3',.73);
  for(let i=1;i<=6;i++)halo(sunX+i*67,82+i*61,i*7+12,'#ffef73',.13);end()
 }else{
  let rush=beat(5.37,11.93,u,.6)+.66*beat(3.17,4.28,u,.5);
  if(rush>.001){
   g.save();g.globalCompositeOperation='lighter';
   for(let i=0;i<67;i++){
    let p=(rnd(i+55)+u*(.82+.76*rnd(i)))%1;
    let a=TAU*rnd(i+86),r=92+728*p*p,dx=cos(a),dy=sin(a);
    let q=22+p**5*121;g.globalAlpha=.36*rush*p*p;
    line([640+dx*r,360+dy*r,640+dx*(r+q),360+dy*(r+q)],i%3?'#eeffc2':'#8ffeff',.53+1.83*p*p);
   }
   end()
  }
  let alarm=s(11.25,13.5,u);
  if(alarm>0){
   g.save();g.globalCompositeOperation='screen';
   halo(v.cx+v.w*.45,360,min(845,v.w*.72)*alarm,'#ffc143',.84*alarm);
   halo(v.cx+v.w*.42,342,min(428,v.w*.407)*alarm,'#fff8bd',.92*alarm);
   for(let i=0;i<17;i++){let x=v.cx+v.w*.62-((rnd(i+38)+u*.68)%1)*v.w*.55;halo(x,rnd(i+72)*665,12+24*rnd(i*4),i%2?'#ffe680':'#ffffff',alarm*.61)}
   end()
  }
 }
 let white=beat(3.02,3.59,u,.253);
 if(white){g.save();g.globalAlpha=white;box(0,0,W,H,'#fffde3');end()}
 shade(.26)
}
// Reproject the static membranes through a short virtual shutter. The guide and the hands stay sharp.
let shutter;
function rushPass(t){
 const amount=beat(5.48,11.23,t,.56);
 if(!amount||!render3.capabilities?.isWebGL2){render3.render(field,camera);return}
 if(!shutter){
  const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
  target.depthTexture=new T.DepthTexture(1,1);
  target.texture.colorSpace=T.SRGBColorSpace;
  const uniforms={plate:{value:target.texture},distMap:{value:target.depthTexture},previous:{value:new T.Matrix4()},gain:{value:0},shade:{value:0},guide:{value:new T.Vector2()}};
  const smear=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`uniform sampler2D plate,distMap;uniform mat4 previous;uniform float gain,shade;uniform vec2 guide;
    varying vec2 st;
    void main(){
      float depth=texture2D(distMap,st).r;
      vec4 p=previous*vec4(st*2.-1.,depth*2.-1.,1.);
      vec2 v=(p.xy/p.w*.5+.5-st);
      float z=.05/(1.00025-depth);
      float lock=smoothstep(.094,.185,length((st-guide)*vec2(1.7778,1.)));
      float edge=smoothstep(.07,.65,length((st-.5)*vec2(1.4,1.)));
      v*=gain*min(1.,.061/max(.00001,length(v)))*smoothstep(.84,1.6,z)*mix(.12,1.,lock)*(.43+.84*edge);
      vec3 c=texture2D(plate,st).rgb*2.;
      for(int i=1;i<=6;i++){
       c+=texture2D(plate,st+v*(float(i)/6.-.32)).rgb;
      }
      c*=.125*(1.-shade*(.1+.36*edge))*(1.-gain*.15*edge);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`});
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),smear));shutter={screen,eye,target,uniforms};
 }
 const {target,screen,eye,uniforms}=shutter;
 target.setSize(render3.domElement.width,render3.domElement.height);
 flightLens(t-.0105,false);camera.updateMatrixWorld();
 uniforms.previous.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 flightLens(t,false);camera.updateMatrixWorld();
 uniforms.previous.value.multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
 let f=hero.head.getWorldPosition(vec()).project(camera);
 uniforms.guide.value.set(.5+.5*f.x,.5+.5*f.y);uniforms.gain.value=amount;
 uniforms.shade.value=beat(6.28,6.84,t,.259)+beat(7.71,8.27,t,.27)+beat(9.05,9.54,t,.213);
 render3.setRenderTarget(target);render3.render(field,camera);render3.setRenderTarget(null);
 render3.render(screen,eye)
}
function flightSet(u,freeze=false){
 let land=u<3.26;outside.visible=land;inside.visible=!land;
 bakeClock.value=u;field.fog=land?outFog:inFog;
 flightLens(u,land);
 hero.root.visible=!freeze;field.add(hero.root);
 if(!freeze)pilot(u,land);
 hands(u,cameraTrace,0);if(freeze&&land)passenger.visible=false;
 for(let i=0;i<flares.length;i++)flares[i].position.x=-8+1.9*sin(u*.46+i);
 render3.autoClear=true;rushPass(u);
 actors.add(hero.root);hero.root.visible=true;passenger.visible=true
}
let journeyStart;
function previewLeaf(){
 if(!journeyStart){
  let b=document.createElement('canvas');b.width=740;b.height=416;
  flightSet(0,true);b.getContext('2d').drawImage(render3.domElement,0,0,b.width,b.height);journeyStart=b
 }
 return journeyStart
}
function life(u){
 flightSet(u);g.drawImage(render3.domElement,0,0,W,H);optics(u,u<3.26);
 // The laptop flashes as the world becomes foldable.
 if(u>13.19){let q=s(13.19,13.6,u);halo(539,218,136*q,'#91ffcb',q*.89)}
}








;
'use strict';
// The world can fold away without taking its lead actor with it.
// This pass uses the very same meshes, lights, lens, animation clock and laptop as the preceding flight.
const soloCam=new T.PerspectiveCamera(),actorCrop={left:364,top:89,side:238},entryScale=.543;
const continuation=new T.Scene();
for(const lamp of field.children)if(lamp.isLight)continuation.add(lamp.clone());
continuation.fog=inFog;
const backstage=group(continuation,0,0,0);
function curtainPose(t,o,amount){
 const rig={};runner(t,0,0,1,1,{...o,rig});
 const {root,head,waist,limbs,ribbon}=hero;
 // Convert the existing foot and hand targets to the plane at the end of the original camera path.
 const z=root.position.clone().project(camera).z;
 const at=(x,y)=>vec(2*x/W-1,1-2*y/H,z).unproject(camera);
 const origin=at(483,276),unit=at(483+116*entryScale,276).distanceTo(origin);
 root.position.lerp(origin,amount);root.quaternion.slerp(camera.quaternion,amount);
 root.scale.lerp(vec(unit,unit,unit),amount);
 const dst=(x,y,z=0)=>vec(x/116,-y/116,z);
 const steer=(object,a,b,c)=>object.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(a,b,c,'YXZ')),amount);
 const hip=dst(0,rig.hipY);
 const lean=atan2(rig.neckX,rig.hipY-rig.neckY);
 waist.position.lerp(hip,amount);steer(waist,0,0,-lean);
 head.position.lerp(dst(rig.headX,rig.headY,.036),amount);
 steer(head,.18*o.look-.18*o.shock-.25*beat(68.35,69.25,t,.28),.47+.16*o.run-.51*beat(68.35,69.26,t,.27),-.24*o.look-.025*o.run*sin(o.step));
 const scarfAngle=.28*o.air-.55*o.brace;
 // Leave the scarf fastened at the neck while it settles behind the shoulder.
 function knot(i){
  const v=i/9,fall=.56*s(63.92,64.32,t)*(1-o.run)-1.26*o.air;
  return vec(-.03-.76*v*cos(fall+scarfAngle),.492+(.035+.037*v)*sin(8.6*(t-frameBase+32)-4.68*v)-v*sin(fall+scarfAngle)*.68,-.113-.215*v)
 }
 ribbon.forEach((part,i)=>{
  const p=knot(i),q=knot(i+1),d=q.clone().sub(p);
  part.position.lerp(p.lerp(q,.5),amount);
  part.quaternion.slerp(new T.Quaternion().setFromUnitVectors(vec(1,0,0),d.normalize()),amount)
 });
 for(let i=0;i<2;i++){
  const {j,arm,leg,a,b}=limbs[i],L=rig.legs[i],A=rig.arms[i];
  const blend=(start,target)=>start.clone().lerp(target,amount);
  const legStart=blend(vec(j*.044,waist.position.y+.03,0),hip.clone().add(vec(0,0,.034*j)));
  const knee=blend(leg[2].position,dst(L.kx,L.ky,.09*j));
  const ankle=blend(leg[3].position.clone().add(vec(0,0,-.066)),dst(L.footX,L.footY,.09*j));
  bind(leg[0],legStart.toArray(),knee.toArray(),b);bind(leg[1],knee.toArray(),ankle.toArray(),b);
  leg[2].position.copy(knee);leg[3].position.lerp(dst(L.footX+7,L.footY,.09*j),amount);
  steer(leg[3],0,PI/2,-L.toe);
  const shoulder=blend(arm[0].position.clone().multiplyScalar(2).sub(arm[2].position),dst(A.ax,A.ay,.105*j));
  const elbow=blend(arm[2].position,dst(A.ex,A.ey,.18*j)),palm=blend(arm[3].position,dst(A.hx,A.yy,.14*j));
  bind(arm[0],shoulder.toArray(),elbow.toArray(),a);bind(arm[1],elbow.toArray(),palm.toArray(),a);
  arm[2].position.copy(elbow);arm[3].position.copy(palm)
 }
 terminal.position.lerp(dst(rig.neckX*.79+51,rig.neckY+67,.025),amount);
 steer(terminal,.06,1.12,.01);
 terminal.scale.setScalar(o.pc);terminal.visible=o.pc>.008;
 hero.lip.scale.y=lerp(hero.lip.scale.y,.016+.047*o.shock,amount)
}
const slice=384;
function projectHero(t,o){
 const u=t-frameBase;
 flightLens(13.6,false);camera.updateMatrixWorld();
 pilot(u,false);
 soloCam.copy(camera);
 const {left,top,side}=actorCrop;
 soloCam.setViewOffset(W,H,left,top,side,side);
 if(o)curtainPose(t,o,s(64,64.4,t));
 const actor=hero.root,home=actor.parent,canvas=render3.domElement;
 backstage.add(actor);
 try{
  render3.setViewport(0,0,slice,slice);render3.setScissor(0,0,slice+5,slice+5);render3.setScissorTest(true);
  render3.render(continuation,soloCam);
 }finally{
  render3.setScissorTest(false);render3.setViewport(0,0,canvas.width,canvas.height);
  home.add(actor);terminal.rotation.y=0;terminal.position.x=0;terminal.position.z=.43
 }
 return [canvas,2,canvas.height-slice+2,slice-4,slice-4]
}
function carryHero(c,t,x,y,k,o){
 const sprite=heroFrame(t,o);
 c.save();c.translate(x,y-(o?.hop||0)-99*k);c.rotate(o?.spin||0);c.scale(k,k);c.translate(0,99);
 const squash=o?.squash||0;c.scale(1+squash*.66,1-squash);
 const {left,top,side}=actorCrop;
 const trim=side*2/slice;
 c.drawImage(...sprite,(left+trim-483)/entryScale,(top+trim-276)/entryScale,(side-trim*2)/entryScale,(side-trim*2)/entryScale);
 c.restore()
 if(t<60.9){
  c.save();c.globalCompositeOperation='screen';
  halo(531,218,128,'#bbffe4',.88*(1-s(60.28,60.83,t)));c.restore()
 }
}


const heroStep=192;
function heroSheet(){return gateView.aspect<1.13?'guide-tall':'guide-wide'}
function heroFrame(t,opts){
 if(!render3.weak||t<64)return projectHero(t,opts);
 const frame=Math.min(249,Math.max(0,Math.round((t-64)*30)));
 return [imgs[heroSheet()],(frame%16)*heroStep+1,Math.floor(frame/16)*heroStep+1,heroStep-2,heroStep-2]
}


;
'use strict';
// The proscenium is in viewport units. All folds are evaluated from story time,
// including grip, release and gravity, so scrubbing also runs the fabric in reverse.
const veil={map:document.createElement('canvas'),mesh:null,grain:null,plate:document.createElement('canvas'),key:''};
const frontRow=(w,h)=>Math.min(h,w*1.49);
function pull(t,w,h){
 const size=frontRow(w,h),portrait=s(1.35,.48,w/h);
 const floorY=h*(.911-.055*portrait);
 const rest=w*.528,inner=Math.min(w*.134,size*.267),handY=floorY-size*.153;
 const hold=s(69.68,69.92,t);
 // A shallow first pull tests the weight, a half-step gives it slack, the second leans into it.
 const force=path(t,[69.77,0,70.09,.31,70.29,.19,70.47,.29,70.98,.954,71.12,.898,71.36,1,71.51,1.125,71.74,1.19]);
 const release=s(71.47,72.04,t);
 const x=rest-inner*force;
 const y=handY+size*(.019*beat(69.8,70.39,t,.21)-.007*beat(70.61,71.14,t,.25)-.051*release);
 const drop=max(0,t-72.52),fall=1.42*drop*drop;
 return {w,h,size,portrait,floorY,rest,inner,x,y,force,release,hold,fall,t}
}
function edgeAt(p,y){
 const {w,h,size,t,x,rest,force,hold}=p,dy=(y-p.y)/size,dis=abs(dy);
 const offset=t-71.43-min(dis,1.02)*.474;
 const loose=(1-hold)*.008*size*(sin(4.6*dy)-dy*.2);
 const lag=dis*(dy<0?.28:.79);
 const f=path(t-lag,[69.77,0,70.09,.31,70.29,.19,70.47,.29,70.98,.954,71.12,.898,71.36,1,71.51,1.125,71.74,1.19]);
 const curtain=rest-p.inner*f*Math.exp(-dis*(dy<0?4.95:9.54))+loose;
 const sweep=s(.008,.732,offset);
 return curtain-sweep*w*.887+size*.043*sin(13*dy+offset*7)*sin(sweep*PI)
}
function upperEdge(p,x){
 const {w,h,t,fall}=p,u=x/w,fallTime=max(0,t-72.52);
 return h*(-.215+fall+s(0,.32,fallTime)*(.076*sin(5.61*u+fallTime*2.1)-.104*u+.037*sin(11*u-3*fallTime)+.014*sin(21*u+fallTime*8)))
}
function hemAt(p,x){
 const {floorY,w,size,rest,t,h}=p;
 const u=(x-rest)/size,sweep=s(71.56,72.23,t);
 return floorY+size*(.015+.23*u+.008*sin(9*u)+.01*sin(21*u+.51))+sweep*(w*.52+h*.46)
}
function nap(){
 if(veil.grain)return veil.grain;
 let c=veil.grain=document.createElement('canvas');c.width=384;c.height=384;
 let ink=c.getContext('2d'),im=ink.createImageData(c.width,c.height),n=5489;
 for(let i=0;i<im.data.length;i+=4){
   n=(1664525*n+1013904223)>>>0;
   let k=(n>>>24),q=118+12*sin(i*.79)+(k-128)*.84;
   im.data[i]=im.data[i+1]=im.data[i+2]=q;im.data[i+3]=255
 }
 ink.putImageData(im,0,0);return c
}
function tooth(c,w,h,alpha){
 c.save();c.globalCompositeOperation='overlay';c.globalAlpha=alpha;
 c.fillStyle=c.createPattern(nap(),'repeat');c.fillRect(0,0,w,h);c.restore()
}
function boards(c,p){
 const {w,h,portrait,floorY}=p;
 const wall=c.createRadialGradient(w*.28,h*.58,0,w*.4,h*.42,Math.hypot(w*.75,h*.8));
 wall.addColorStop(0,'#f5f4f3');wall.addColorStop(.56,'#e6e5e4');wall.addColorStop(1,'#cecdcb');
 c.fillStyle=wall;c.fillRect(0,0,w,h);
 const wash=c.createLinearGradient(0,floorY-h*.112,0,h);
 wash.addColorStop(0,'#89858100');wash.addColorStop(.41,'#8d8c8e1b');wash.addColorStop(.75,'#98959742');wash.addColorStop(1,'#8482856e');
 c.fillStyle=wash;c.fillRect(0,floorY-h*.112,w,h*.36);tooth(c,w,h,.115);
 c.save();c.beginPath();c.rect(0,floorY-.022*h,w,h*.3);c.clip();c.scale(2,.68);tooth(c,w,h*2,.095);c.restore();
}
function ground(c,x,y,w,h,a){
 c.save();c.translate(x,y);c.scale(w,h);
 let shadow=c.createRadialGradient(0,0,.005,0,0,1);shadow.addColorStop(0,'rgba(12,10,12,'+a+')');shadow.addColorStop(.36,'rgba(16,14,15,'+(a*.64)+')');shadow.addColorStop(1,'#0f0d1000');
 c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore()
}
// A height field of hanging flutes, radiating tension ridges and a pooled hem.
// The wave travels out from the fist. Fall speed is quadratic and individual pleats lag the free edge.
// One fragment per sample, using the same height profile as the CPU fallback below.
// Reuse the WebGL renderer once the leaf shot has folded away.
let loom;
function velvetGPU(p,left,gain,wave,lift,load,spill){
 const {x,y,w,h,size,t,rest,floorY}=p;
 if(!loom){
  const room=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={shape:{value:new T.Vector4()},pivot:{value:new T.Vector4()},wind:{value:new T.Vector4()},clock:{value:new T.Vector4()}};
  const m=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 uv0;void main(){uv0=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
     uniform vec4 shape,pivot,wind,clock;
     varying vec2 uv0;
     void main(){
      vec2 xy=shape.xy*uv0+shape.zw;
      float y=xy.y-wind.z,t=clock.x,g=wind.x,b=wind.w,l=clock.y;
      vec2 d=vec2(xy.x,y)-pivot.xy;
      float e=xy.x-pivot.z,r=length(d);
      float slack=1.-smoothstep(-.03,.134,pivot.w-y+.079*g);
      float edge=e+.011*sin(4.*y+.36)+.008*sin(8.2*y)+.051*g*sin(y*6.2-4.*t)+g*y*.32;
      edge+=l*sin(8.5*abs(d.y)-12.6*t)*.015+.012*sin(7.*e-2.16*y)+.041*l*sin(8.2*e-6.3*t+.55*y);
      float z=.041*sin(24.*edge+.42*sin(4.*y+2.*t)*b)+.016*sin(49.53*edge+.6*y)+.008*cos(69.*edge-1.4*y);
      float tension=wind.y*smoothstep(69.75,70.05,t-r*.54);
      float a=atan(d.y,d.x+.014);
      float f=a+.07*sin(4.61*a+1.6*r)+.028*sin(8.1*r+3.5*a-1.8*t)*l+.078*r-.038*sin(7.*y-2.3*t)*g;
      float phase=f*17.2+.82*sin(a*6.2+.9)+.92*sin(4.28*r-4.*t)*g;
      z=mix(z,(.076*sin(phase)+.029*sin(1.91*phase+.9)+.009*sin(3.*phase-.6))*r,tension);
      float hem=y-.136*e+.038*sin(8.*e+1.2)+.032*sin(12.*e+.52)+.012*sin(7.1*y+19.*e+g*6.);
      z=mix(z,.024*sin(52.*hem)+.013*cos(88.*hem-1.4)+.009*sin(131.*hem),slack*.86*smoothstep(.025,.19,d.x));
      z+=b*(.16*sin(5.7*y+2.31*e-8.6*t)+.061*sin(8.34*e-7.6*y-4.1*t)+.045*cos(13.8*y+4.*e-12.*t));
      vec3 n=normalize(vec3(-dFdx(z)*clock.z,dFdy(z)*clock.w,1.));
      float k=max(0.,dot(n,vec3(-.67,-.64,.374))),gloss=max(0.,dot(n,vec3(-.49,-.50,.714)));
      float bright=10.+5.*n.z+18.*k*k+pow(gloss,16.)*27.+z*35.;
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      gl_FragColor=vec4(vec3(.987,1.,1.017)*bright*(.91+.18*grain)/255.,1.);
     }`});
  room.add(new T.Mesh(new T.PlaneGeometry(2,2),m));loom={room,cam,uniforms}
 }
 const {room,cam,uniforms:U}=loom,screen=render3.domElement;
 const dx=min(screen.width,Math.ceil((w-left)*min(1,940/max(w,h)))),dy=min(screen.height,Math.ceil(h*min(1,940/max(w,h))));
 U.shape.value.set((w-left)/size,h/size,left/size,0);
 U.pivot.value.set((x-.67*w*wave)/size,y/size+wave*(-.33+.17*sin(4*t)),rest/size,floorY/size);
 U.wind.value.set(wave,gain,lift,spill);
 U.clock.value.set(t,load,dx*size/(w-left),dy*size/h);
 render3.setViewport(0,0,dx,dy);
 render3.render(room,cam);
 render3.setViewport(0,0,screen.width,screen.height);
 return [screen,0,screen.height-dy,dx,dy]
}
function velvet(c,p,still=false){
 const {w,h,x,y,force,release,fall,t,size,rest,portrait,floorY}=p;
 if(fall>1.67)return;
 const path2=new Path2D(),flow=s(71.44,72.48,t),late=s(72.08,72.58,t);
 const X0=max(0,Math.floor(min(x,rest-.021*size)-.036*size-.95*w*s(71.43,72.19,t)));
 const centerX=x-.67*w*flow,centerY=y+size*flow*(-.33+.17*sin(4*t));
 const tension=s(69.73,70.16,t)*(.57+.43*force)*(1-late);
 const travel=fall*h/size;
 const load=beat(69.67,72.96,t,.49),billow=beat(71.34,73.61,t,.73);
 let pixels;
 if(!render3.weak&&render3.capabilities?.isWebGL2){
  pixels=velvetGPU(p,X0,tension,flow,travel,load,billow)
 }else{
 const k=still?min(1,408/max(w,h)):min(1,279/max(w,h));
 const nx=Math.ceil((w-X0)*k)+3,ny=Math.ceil(h*k)+3,N=nx*ny;
 if(!veil.mesh||veil.mesh.length<N){
  veil.mesh=new Float32Array(N+10000);
 }
 const depth=veil.mesh,map=veil.map;
 if(map.width!==nx||map.height!==ny){map.width=nx;map.height=ny;veil.im=map.getContext('2d',{willReadFrequently:true}).createImageData(nx,ny)}
 const ink=map.getContext('2d'),im=veil.im,raw=im.data;
 const dx=(w-X0)/(nx-3),dy=h/(ny-3),inv=1/size;

 for(let j=0,a=0;j<ny;j++){
  const Y=(j-1)*dy,q=(Y-centerY)*inv-travel,yy=Y/size-travel;
  const ay=Math.abs(q),unroll=flow*yy*.32;
  const slack=s(.134,-.03,(floorY-Y)/size+.079*flow+travel);
  const bend=.011*sin(4*yy+.36)+.008*sin(8.2*yy)+.051*flow*sin(yy*6.2-4*t);
  const tug=load*sin(8.5*ay-12.6*t)*.015;
  const A=sin(4*yy+2*t),B=sin(7*yy-2.3*t);
  for(let i=0;i<nx;i++,a++){
   const X=X0+(i-1)*dx,u=(X-centerX)*inv,ex=(X-rest)*inv;
   const radius=sqrt(u*u+q*q+.00005);
   const tensionAt=tension*s(69.75,70.05,t-radius*.54);
   const edge=ex+bend+unroll+tug+.012*sin(7*ex-2.16*yy)+.041*load*sin(8.2*ex-6.3*t+.55*yy);
   const drape=.041*sin(24*edge+.42*A*billow)+.016*sin(49.53*edge+.6*yy)+.008*cos(69*edge-1.4*yy);
   let depthHere=drape;
   if(tensionAt>0){
    const phi=atan2(q,u+.014);
    const a1=phi+.07*sin(4.61*phi+1.6*radius)+.028*sin(8.1*radius+3.5*phi-1.8*t)*load+.078*radius-.038*B*flow;
    const angle=a1*17.2+.82*sin(phi*6.2+.9)+.92*sin(4.28*radius-4*t)*flow;
    let flute=(.076*sin(angle)+.029*sin(1.91*angle+.9)+.009*sin(3*angle-.6))*radius;
    depthHere+=tensionAt*(flute-depthHere);
   }
   if(slack>0){
    const hem=yy-.136*ex+.038*sin(8*ex+1.2)+.032*sin(12*ex+.52)+.012*sin(7.1*yy+19*ex+flow*6);
    depthHere=lerp(depthHere,.024*sin(52*hem)+.013*cos(88*hem-1.4)+.009*sin(131*hem),slack*.86*s(.025,.19,u));
   }
   depth[a]=depthHere+billow*(.16*sin(5.7*yy+2.31*ex-8.6*t)+.061*sin(8.34*ex-7.6*yy-4.1*t)+.045*cos(13.8*yy+4*ex-12*t));
  }
 }
 const iz=.5*size/dx,jz=.5*size/dy;
 for(let j=1;j<ny-1;j++){
  let iy=j*nx+1,side=edgeAt(p,(j-1)*dy);
  for(let i=1;i<nx-1;i++,iy++){
   let a=(depth[iy-1]-depth[iy+1])*iz,b=(depth[iy-nx]-depth[iy+nx])*jz;
   let l=1/sqrt(1+a*a+b*b),f=max(0,(-.67*a-.64*b+.374)*l),gloss=max(0,(-.49*a-.50*b+.714)*l);
   gloss*=gloss;gloss*=gloss;gloss*=gloss;
   let v=10+5*l+18*f*f+gloss*gloss*27+depth[iy]*35;
   const ed=(X0+(i-1)*dx-side);
   v+=(ed<5?max(0,1-abs(ed-1)*.32)*18:0);
   const index=iy*4;raw[index]=v*.987;raw[index+1]=v;raw[index+2]=v*1.017;raw[index+3]=255
  }
 }
 ink.putImageData(im,0,0);pixels=[map,1,1,nx-3,ny-3];
 }
 c.save();
 path2.moveTo(edgeAt(p,-2),-2);
 for(let i=0;i<=250;i++){const y=h*i/250;path2.lineTo(edgeAt(p,y),y)}
 path2.lineTo(w+2,h+2);path2.lineTo(w+2,-2);path2.closePath();c.clip(path2);
 c.beginPath();c.moveTo(-1,-1);for(let i=0;i<=120;i++){let cx=w*i/120;c.lineTo(cx,hemAt(p,cx))}
 c.lineTo(w+1,-1);c.closePath();c.clip();
 if(fall>0){
  c.beginPath();c.moveTo(-1,h+2);for(let i=0;i<=150;i++){let cx=w*i/150;c.lineTo(cx,upperEdge(p,cx))}c.lineTo(w+1,h+2);c.closePath();c.clip()
 }
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';c.drawImage(...pixels,X0,0,w-X0,h);
 if(render3.weak)tooth(c,w,h,.15);c.restore()
}
function stageBase(c,p,still){
 boards(c,p);
 ground(c,p.rest+.22*p.size,p.floorY+.036*p.size,.56*p.size,.05*p.size,.42);
 ground(c,p.rest+.088*p.size,p.floorY+.024*p.size,.32*p.size,.025*p.size,.5);
 if(still)velvet(c,p,true);
}
function readySet(c,w,h){
 const key=w+'x'+h;
 if(veil.key!==key){
  const b=veil.plate;b.width=w;b.height=h;
  const white=veil.wall??=document.createElement('canvas');
  white.width=w;white.height=h;let p=pull(64,w,h);
  stageBase(white.getContext('2d'),p,false);
  let bc=b.getContext('2d');bc.drawImage(white,0,0,w,h);velvet(bc,p,true);veil.key=key
 }
 c.drawImage(veil.plate,0,0,w,h)
}


// Static backing for the last fold of the biology scene. Its centre follows the crop, including portrait.
function beneath(visible=true){
 const d=gateView;
 let cx=640-118*d.compact;
 const key='behind'+d.w+'/'+d.h;
 if(veil.key!==key){
  const b=veil.plate;b.width=1280;b.height=720;
  let p=pull(64,1280,720),c=b.getContext('2d');
  p.rest=p.x=cx+.028*d.w;
  p.floorY=d.top+d.h*(.911-.055*s(1.35,.48,d.aspect));
  p.size=frontRow(d.w,d.h);p.y=p.floorY-.153*p.size;
  stageBase(c,p,true);veil.key=key
 }
 if(visible)g.drawImage(veil.plate,0,0)
}
const letters=[65.92,66.12,66.31,66.58,66.79,67.02,67.48,67.79,68.1,68.49];
function signature(c,p){
 const {w,h,t,portrait}=p;
 if(t<65.71)return;
 const n=letters.filter(v=>v<=t).length;
 const fs=min(w*(.044+portrait*.068),h*.095),x=w*(.072-portrait*.019),y=h*(.426-.045*portrait);
 c.save();c.fillStyle='#111112';c.textBaseline='alphabetic';c.textAlign='left';
 c.font='700 '+fs+'px Arial, sans-serif';c.letterSpacing=(-.037*fs)+'px';
 const latin='Liezus'.slice(0,n),zh='课影工坊'.slice(0,max(0,n-6));
 c.fillText(latin,x,y);
 let caret=x+c.measureText(latin).width+.052*fs;
 let y0=y,hh=fs*.74;
 if(n>=6&&t>=67.24){
  c.font='500 '+fs*.58+'px "Microsoft YaHei","PingFang SC",sans-serif';
  c.letterSpacing=fs*.055+'px';y0=y+.705*fs;c.fillText(zh,x+fs*.016,y0);
  caret=x+c.measureText(zh).width+.052*fs;hh=fs*.55
 }
 if(t<68.7&&(t<68.47||cos(16*t)>0))c.fillRect(caret,y0-hh,max(1,fs*.018),hh*1.05);
 c.restore()
}
function stageActor(c,p){
 const {w,h,t,size,floorY,force,release,hold,rest,portrait}=p;
 const u=sat((t-64.42)/.75),bounce=beat(65.17,65.53,t,.16);
 const pop=beat(65.55,65.76,t,.091),fall=u*u;
 const k=lerp(.543*w/gateView.w,size*.001044,s(64.38,65.07,t));
 const typing=beat(65.74,68.89,t,.22);
 const pc=beat(59.92,64.35,t,.41)+typing;
 const quit=s(68.65,69.03,t),run=beat(68.82,69.78,t,.193);
 const contact=s(69.48,69.8,t)*(1-s(71.54,71.66,t));
 const travel=s(68.87,69.75,t);
 const landing=w*(.219+.012*portrait);
 const fromX=(483-gateView.left)*w/gateView.w,fromY=(276-gateView.top)*h/gateView.h;
 const walkTo=rest-92*k;
 const brace=force*hold,slack=beat(70.02,70.57,t,.244);
 const backFoot=p.x-k*(92-49*min(1,brace)+9*slack);
 const xt=lerp(walkTo,backFoot,hold);
 let x=lerp(fromX,lerp(landing,xt,travel),s(64.4,65.24,t))-release*size*.084;
 let y=lerp(fromY,floorY,fall)-size*(.031*bounce+.008*pop);
 const landingHit=beat(65.09,65.46,t,.15);
 const step=TAU*(.09+travel*(walkTo-landing)/(233*k));
 let lean=.47*pc+.43*landingHit+.11*run-.17*beat(68.56,68.92,t,.165)+.31*s(69.42,69.72,t)-1.24*brace;
 let knee=.75*landingHit+.22*pop+.62*typing+.15*beat(68.6,69.12,t,.25)+hold*(.15+.45*brace+.23*slack);
 let look=.91*pc+1.31*beat(64.03,64.55,t,.13)-1.27*beat(64.32,64.98,t,.18)-.44*quit-.42*brace;
 const shock=beat(64.03,65.88,t,.13)+beat(71.59,71.87,t,.13);
 const eyeUp=beat(68.35,69.27,t,.26);
 const opts={clear:true,bare:1,velvet:true,squash:-.107*sin(u*PI)+.118*landingHit,pc,lean,knee,look,air:beat(64.35,65.18,t,.17),
  spin:-.31*sin(u*PI),shock,grin:!shock,run,step,aimX:13-14*eyeUp,aimY:5*pc-9*eyeUp+1,grasp:contact,
  gripX:(p.x-x)/k,gripY:(p.y-y)/k,brace,slide:slack,hop:release*.04*size};
 let a=s(64.48,65.19,t);
 ground(c,x-62*k,floorY+2*k,254*k,15*k,.37*a);
 ground(c,x,floorY+2*k,88*k,5.4*k,.53*a);
 carryHero(c,t,x,y,k,opts)
}
function finale(c,t,w,h){
 const p=pull(t,w,h);
 const sweep=t>=71.53,covered=t>=72.63;
 if(t<69.55)readySet(c,w,h);
 else if(!covered){
  if(veil.key!==w+'x'+h)readySet(c,w,h);
  c.drawImage(veil.wall,0,0,w,h)
 }
 if(!covered)signature(c,p);
 if(t>=69.55&&!sweep)velvet(c,p);
 if(t<72.28)stageActor(c,p);
 if(sweep)velvet(c,p)
}







;
'use strict';
// The biological set becomes the map on a double-sided sheet. Its motion is a function of story time,
// so walking the timeline backwards releases exactly the same folds from the hinge.
const foldCam=new T.OrthographicCamera(0,W,H,0,.5,2100),clothSet=new T.Scene();
foldCam.position.z=900;
const broad=new T.PlaneGeometry(W,H,154,92);
const strip=document.createElement('canvas');strip.width=W;strip.height=H;
const sn=strip.getContext('2d',{alpha:false});
const weave=new T.CanvasTexture(strip);weave.colorSpace=T.SRGBColorSpace;weave.anisotropy=4;
// Fold and light the two sides of the sheet on the GPU.
const tFold={value:0};
const clothPaint=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{u:tFold,sheet:{value:weave}},
 vertexShader:`
 uniform float u;varying vec2 st;varying vec3 xyz;
 void main(){
  st=uv;vec2 p=vec2(position.x+640.,360.-position.y),sink=vec2(519.,211.),v=p-sink;
  float r=length(v),a=atan(v.y,v.x),turn=sin(3.141593*u);
  float pin=1.-smoothstep(20.,128.,length((p-vec2(476.,276.))*vec2(.69,1.)));
  float lag=.295*(1.-p.x/1280.)+.102*p.y/720.+.055*sin(a*2.+.7)+.039*cos(5.*a)+pin*.407;
  float q=smoothstep(lag*.55,.70+lag*.47,u*1.066);
  float pull=mix(q,smoothstep(.931,1.,u),pin);
  float ruffle=sin(a*8.1+r*.006+u*3.72)+.41*cos(a*15.+r*.009-5.*u)+.2*sin(a*29.+r*.016+6.*u);
  float sag=sin(3.141593*pull);
  float amp=(.58*sag+.42*turn*smoothstep(.04,.57,u))*smoothstep(2.,119.,r)*(1.-pin)*(1.-smoothstep(.916,1.,u));
  float radius=r*pow(max(0.,1.-pull),1.2)+amp*(36.*ruffle+32.*sin(3.*a+u*6.));
  float rot=a+amp*(.19*ruffle+.42*sin(2.*a-u*4.))+pull*.48*(1.-pin);
  vec2 d=radius*vec2(cos(rot),sin(rot))+amp*vec2(38.*cos(6.*u+a),56.*sin(a*2.+u*4.)+.24*max(v.y,0.));
  vec2 xy=sink+d*(1.-smoothstep(.9,1.,u));
  xyz=vec3(xy.x,720.-xy.y,amp*(116.*ruffle+58.*sin(a*3.+4.*u))+.3*sag*r);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(xyz,1.);
 }`,
 fragmentShader:`uniform sampler2D sheet;varying vec2 st;varying vec3 xyz;
 void main(){
  vec3 n=normalize(cross(dFdx(xyz),dFdy(xyz)));
  float value=.2+.8*max(0.,dot(n,vec3(-.55,.26,1.)));
  vec3 col=texture2D(sheet,st).rgb*value*(gl_FrontFacing?vec3(1.):vec3(.62,.62,.742));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`,extensions:{derivatives:true}});
const drape=add(clothSet,new T.Mesh(broad,clothPaint));drape.frustumCulled=false;
const sinkX=519,sinkY=211;
function cloth(t){
 let u=sat((t-60.96)/3.03);if(u>=1)return;
 tFold.value=u;
 let turn=sin(PI*u);
 render3.render(clothSet,foldCam);g.save();g.shadowBlur=9*turn;g.shadowOffsetY=13*turn;g.shadowColor='#0f162434';g.drawImage(render3.domElement,0,0,1280,720);end();
 if(u>.04&&u<.956){g.save();g.globalAlpha=turn;halo(sinkX,sinkY,64,'#ffffff',.92);
 for(let j=0;j<26;j++){let a=rnd(j)*TAU,r=128*(1-((u*4+rnd(j+32))%1))**2;line([sinkX+cos(a)*r,sinkY+sin(a)*r,sinkX+cos(a)*(r+7),sinkY+sin(a)*(r+7)],j%3?'#81cf93':'#ffee99',2)}end()}
}
let frozenRatio=0;
function lastWorld(){
 if(frozenRatio===gateView.aspect)return;
 let tmp=g;g=sn;
 try{
  flightSet(13.6,true);sn.drawImage(render3.domElement,0,0,W,H);optics(13.6,false);
  weave.needsUpdate=true;frozenRatio=gateView.aspect
 }finally{g=tmp}
}
function farewell(t){
 if(t<64){
 lastWorld();
 g.save();beneath();cloth(t);end();
 }
 if(t<61.84){
   let a=s(60.28,60.57,t),b=s(60.96,61.85,t);
   g.save();g.globalCompositeOperation='lighter';
   halo(sinkX,sinkY,143*(1-b),'#86ffbf',.93*(1-b));
   for(let i=0;i<57;i++){
    let q=s(60.31+rnd(5+i)*.43,61.22+rnd(8+i)*.54,t);
    let x=lerp(573+490*rnd(i+9),sinkX,q),y=lerp(104+497*rnd(i+37),sinkY,q)+41*sin(PI*q+i*.91)*sin(PI*q);
    let dx=(sinkX-x)*.104*q,dy=(sinkY-y)*.104*q;
    g.globalAlpha=(1-q)*a;line([x,y,x+dx,y+dy],i%4?'#fff598':'#b0fff3',1+3*rnd(7*i));halo(x,y,22,'#ffe7aa',.73)
   }
   end()
 }
 if(t<64)carryHero(g,t,483,276,.543)
}




;
'use strict';
// Cold WebGL program creation and the first texture uploads must happen before the wipe.
// On a software renderer the SAME camera pass is decoded instead of emulating WebGL on the CPU.
if(render3.weak){
 cv=document.createElement('canvas');cv.width=W;cv.height=H;
 g=cv.getContext('2d',{alpha:true,willReadFrequently:true})
}
const paced={
 weak:!!render3.weak,failed:false,video:null,cacheTall:false,last:-1,free:false,seeking:0,wet:false,measure:[],cool:0,resized:false,started:0,
 copy:null,ctx:null,ready:false,armed:false,fast:false,playPending:false,phase:0
};
function stillPort(){return books.port??=loadImg('port','data:image/webp;base64,UklGRmxYAABXRUJQVlA4IGBYAACQWgGdASrgAQ4BPkkgjUSioiETqWZsKASEoIkYxWLHTiFi/VPyE+X/kPSV5J8CPpGl9/e7Sflf+N5kPuH9T/2/uw+XH/L9Z/6s9h/9jv2C9xXqL/uvo+/rP/Q9W//x+xD+sepT/auqe9Cny8fah/t3/a/dj2wNPBlb80P6Xh757PpG2h+35f/j/8/zT+479f1i/3ngD8u9RT2v/xfRw/K74XW/+f6C/vN+G9AH7z9nPXb94/03sBfm15anjHetewX/Vv8x6wv+9/9vRR+zeo/00TH4opEQJHZdVj+KlEQZXgwqL/gP1gzCChqLzmBSZQgtpuw0ePM9EQA0U9iA9vjdMvFCWje8RIz4FcQWNZeTX79jhDeHEMpAHb8hNI9X//Nn3S/EeIX7Z67aoGZxF4vqoTMAcoVBUWOeCpy+8j/nqi6BVkNRRa4yXTzYSYc3MNq5mje3/TIV2HD7oOak8+Cnbc3OhUt3mt2x7Khhv9uLYG6oEwkXaRDUJN0jr4WHEcBSTEJcBwoOVbFGTyE3AvxrEtDSPsPgwqHD0y7xfBjcpD10al1T2QHJpOayNcxn3kp/QR9Lxz+phevZUsz5kGjwBh6ilkhzkfU5sy3vvBFSneGtoIqAvZ5wF/7Mu19zqDbUfODuinL774EljHomfkcJTJkspMcJjfpLQ4xdbl6iDKZqqzp+OL+cEcNzCr/XzKLcx+BzZG9B/fT2zUbZKej14zN5Uys1/hCC7MzSOR8oHQf83V/zYTiFzKKUjRM90s9A02vMAM0D5nxYZPpIds6O9/E20hTArmUyQ+STsJk5MY6zeTiA9dzrL08YmHEgBVG6k6tPg9l1FtZx3kjkTU/ZmaGa9f0hY/3OPPHojC+kxeE7ZtjyqqNrHdn7i1TwImh9+xB69K1OPOnrzDkXXhLbGTSRD26veLLQRy7x1VNNavAaKTbRh4YRbP6AfApwMe88IdJbx0+FInOk9U+Q6fNZIV3tq2OZl19yGlvcfWhniZQXiB96TrheXaxf+ApBHwrWmTSqoclZbmsJ1/lRXIEcR7hC6c1tAec9YzmxkkYlUf/uETZqPOH9imfvbNr/2nvIFIH/2vksy26Sofj4N/GlGQBlg9yOtKGfnCA38JfcsQCkCfsrGwNcxhmldfxtRF2kEC1os3cRxVER3oMhZLjH/wUjfqOAeKQReJy+3DXlcNbaASCz5CS/bIxH++p+DxM0pp+SPGqkkcgH74QauqqqrYi3kQLaGeG9/12Hs4QRYf56YDrlhbJHgVfG9jwg7Qk+kwSwsREz/n1pUPUKAtw9N5Yc90yFY/48gAj575hYSmp1zb+bWvoKPmktrfn9sRrJ9f7GQcYaBdLk8SYWuc5CWbrq0v1Y6Hd8KGAUo8gg2RgNh9NsnJG8O9FzM45UVsMuO+6hULUbHQiuIG8dIOxufNGZyNqzkaT5yDOACWgdJ4h2A/80EOFtNTNCLggeUqog6t7r5zGVf7uqz7S6uu1l+bcWfZepcsn9/sekHzsWfSD3kLTpQDkwM0HrBGxiT0UHocUv0hsm9cvXXYZMPVQcGK36osbq+LDw2LsbQqzSmvX4V24L4shvHeSPCoV54+rdLJcVAL/tVPF5GnFFDG4GlUrPlAKuS2Gni9KYcOqVsq9dPn3vTAsTiQpNBOGs2mhkAc+7JGHUi0Qipo9yYEs22oPMFUhvY61PEK8bCXCpvSDauQgezqsDjgLeO/ohOu2Xt3uRO83p05xRDewUTWJz9aEcgumoZIx2vweQ6xRU44VAsWDDmljtguOy3lTHGxppvrnoctcyU6Kwxau736NU5uqKvPNH/wchJs5ODUjWtg7PUy6DbaVrntfVwXt93adoFJKL3TG54Pnd44zNKIBDlmYXIUVc0iziN4d1/6Za6VTomJVl9eUUAhzC9tTC8bMdswXa+DtMblADvcAam1TCENxPSBu2x8fahBzBFtQLhS26zubGJMU4uhPXDdZ2wW+D19sTALz0mK2fr82H9L246SqbbkZp5LoXyHPOBiehLdg3zqfn3otP0rQuxnTum5FaTrK2TzLz5+917Y+jR0oC+nVyalg+Ob17Jtq4GMHs49kztg2LOIZ3m6Tf+5DMqDXGxfYrwkCyxRTCsYzm5/sCxuFd9dA2CuAdId+WcyXIkfgPoI4v185D9LbgLvPZTMW6fsBcvhIi2RcOHzvjGdPNllLCjzrUwtQytUlMeneU8Ly+XLemGiGcfqhl3jDIbN/HxM6karfmsCLxpu0apBXJGptS5LVUqo5OY0Fa9Dl1EeFew4HiAT+W5E2ksYdc/sGTD5wQAM//kL1xPekKrOejtej0Iq6kCDNuioYZ1VFlIXIhB7ZOIWozCuBleYQUiplppuB0j6lCcs/x0iSowquVIKCWIbex6goDZ9kW+wQH7VFnMGict+cxr4SvvRhKcYQx/nCntAWkszsfHn7vBCi9gYFmoXcrmIVEk36HQXnSi4hO88bee73n0g/ISTitCSznnoJa0yZcVFDNpiejzCBW5HdjbdE/1RIkRUE+4T0Zv9Tb0sshWjuBvgjsK629QbEUUdHlCaO2hO3Zgz0DTqss47BOWOxD8w/GqOb2As/NWO67MSEmsW7Iq5k8VqNSxqgcoA7BdiOILaf6Z/Zlxz+LLrxeW6QQ8HpR3YB5Vkp7NP2y7NlltBlyTTt3KGMgP1FR1qsOQqCAKh3k0bgGvFkDIrM6i8QYB89fNP/TYr7/BuapJRMC73PTTIqAnO88C/1m/QZh0MSY6Ll4+HTHnfx/e5NY2OzDStRJ7qcFpNU3qqvtLU/Am69pKdNc8qkFfF7zTFVwxg2RcMqfaxbA1MEoOuY7jGJcjh3/35EgtPRHML2qbPpWmIMWxeP81WU6xKAc6j+7qnn/jXQcCd6uodSYzGqMQuxoLZH5dP12GwncBbRXlxxeG3L/y+kOhxKhxysZvr/bfZ+XbfX1mV8yC0N6951APPToQL3uRoXwOBE+Cs94QrTDpLw65DY0mlSKg1eWPujHfHGoZzfgEb89glZQnd0D4bLE5LYrUNh4dYOY0LK/uDjhCWqptCspo1jWwgWAZTVzJyaI6KOQeHhZLgUxoEFXxCEvZ817O7HrOdD3Y/5gwFVVlABfhkDAWQPinOq9tdmtulLXwDOwmZHn5/WVgkt+b/n9eb2vktQLjrnEkiBzSSDJY9wWTBw63DXCaIXK13hBX5ttpistjgviWAmIZibiByw9iyUm/oic+M/kR71K+fXv5VpDXbLw+Hyd2up5E+O+4+mwDH6fn8kyLXjan7VJVEtH4P8tNfqMvC1XSYEVmYeVmaWt7KDGX233BjKzUwthDRbUJsLMLgcmYmAllEf6NByEDWAqsfCBo6S9Bt10mJHOjuatrVY/00gopJPqIHNk6+fovV/6XQCy1ie8mSd095qv/++qsdiE0mGyPm50cp2bB6KwChvGe+BuDf+PY/FjGUIjGnDYRYEP8Un8PSj5SnMukh4n0YUaOP6U0bokm6gxqYiBjv0/Pj5jxrG4ihewAHVz0tXG+j17i5jnSUVXFsfWmEag+Kje5ZXg3oRbi0/4k9UfXcNg75WhicSRambvHh6zzw9qAV2avldWvejClxNFnpcbPb00NapYF1+ddmeK/iUIJ5tubO+BcP0XkQRH++CCJjSbeC4OkYxxgdUwVMRAufdpMaO/i9PD29AIWJFvP6Wh/9oTDjgA/iBtamkGltlD/kV8EMTlK0qF3o/lp7aEoug79Qi5Rhp0WOdRF2vvgBjMZY1HikN0NhrA5T6SgGgI9sq+gZABryY2sACtB8d4NItFiY+nAGZM1YtjrUOeU0Jg2REfd9ZkrA26OfPt5YzE+ACnD2D8s75rfUt/QDtO2CRaZiTmEsd8R6z4rKkqXFbjXoqsi+S5ZVUrkdC74gwTSIzBAaABj5UaTfJWaGjZkV6WeLBr076eBqFYOnbYkJ6cmuiJdy2bBEEux/jPNKw8GGMVfRpI86kfRdz5GqIqQcerEgWes95tTWAZIM3vqbXkQeRnGULGM9N9HkrARW5YGTGw8hVohqFgUEbTgtl6CN3/o3UC5zljUQCtYcH8zayHvSupP9GwHEDmP0mdnFv4SUKZOKWKj5e/EkFZn5UhTJu6pybrWKnQyMlv4bRUwp9cXrOUTC5QogwypZNfgAtS+VBMnX3wK874WDKOK5HlWYvrNpoF0+m9NX7dr+AKxVyQM4D3ngaegb8BJZg2IeWw/oGyyM7UG2+qKuE1NnwfmpxIt7bfF8VrOUYT7BbPa8SXTQhYNYV7aCJvhhpaLFBGgGYaga1Lz57SUSX/nvdoXXodf1nqq3grvS4CEB26KuSUx7rhRB6FPas1Kqp4e7EQTfQAnM1oAYu4u5kdJOERVjPo5qcvfwG7f/nT7+dQvnX457NGhYUDoTqHGBX8AgROgkUHKWm6MzdN+WE4/cmWhmXZJbE++MLyOFUt1JK9KK/lR75cIsu21ft6mlFXeQI5Q3KxCEMIBjJDU6zOSHZJ0q+jr7zi4aaIZc4BGPPzBm+REwlk3QlOkApJ4JRBB6kejmWqA/c3oFBrNnzbJ5wX4dnwKH5PUXpG9QLuZdkI5BK/CUEKztvfUdUpCYZdpuRuoFObAVtwVWf0iO5SZB1vOtnBHV0zG8yScDqY0T3tHUEjAT11b1zLybB+ssexvL8hH7NGn+iiK9Wwz2HZuYsILh9ekoeWeNhVCAny2qs00GB6o7r+Rdv24o2ruZWmUUdFU9cy6C9Vt+nR7JyQcsrcgbyD9QFgSgu4S96Nnr4IODET4KtZd7e45NwoA37jTlg1XUaLiTWLUxS4TbLu3+XqPHqkhZyXwunuOfz4+p41SQitYCB72wivrjghNrKyEG3ARZ/1xkko3cwLaAoBaTf5JkgQoj2y466AK254P3Z2WucFrsRqg+QdhgVyHJXZokcUXrYurjD+EdKfx7AlaTDiW4nrUXR6Z+H1IU1bdVoMNa39E7g9tcs7RWjKAKMTmUp6F0krAjfaogmk5Q+gzANCgF8ea0uYK+oWRwPyHBMgNa6iObMxssz54kI4FWtjLlVb8M80meSBGc8mQfrrus3GBgj06hJxVt7fmoZQs+RDWjwOzqfV5ZlJxUVTBw84IuZBw0Lttbk7uMT0jmJCEcg7ULG8drmaumKfoJKUev2etcDlqGri+Nyxa89dZmodChh/+F6cVxekubTYGbhZRripAGR/m0R1/vSwJaLtR8VOKeIBnXUWxTA0vF0n7/HFUFb9ORKdlr7+S70BZkay6xR/Nv6FC41yPmYGaxHfA7E1DF+3zoDVbrj8yAZlY1vA1Noa51dK9r5g1qQ74VmjldjKUpI6zQuCD/Um8rkaN/ewwj/bzJWWHAD0YzjXsVuhzrtUuM9HjJmJuBjE9DZTwf3WXKXnJDeDvbWdyqEasa1o/ItWHHnpErH0I/KaZ8YHoysUG+4i+w9aXyt5h5nR+kZrWi7x3SykjMtRv9QDmJrnV/YAGl1ayBnlY1ydFuSktLsjg+Hft0R3pp0AGiDE4P5FqI7mNYbUDZLcMbQPl3/9TQUGlS3fhthJYTikiulftM+iDgMkEeXmtdM+hv+UV3l3URcMwRHrKV8RM1TpDsfS5g6qVbWVnu01Gb7/uN0QW2vZ8Gc7Pu8h75LB4jZ8diPQ3GYRKQ5VcUUUBKnGbeP7Ayb9QE+8KoiYEQu2Ne0pDeo5CpR8TnJwRgVhQHKNFSzG/gEOqnRgshJCu0CG9nx868b5fbnsU82AM1eVOtL3JZfYAL0W5bdQiPdwOIILLGYoBpaZrspEyMMAe7cT9edYq3BLWH0paAnKDkSSoXuXbPKAu66meIxHnei07fH8RIqAhrvicOMxyNaEpNDBzKkxeNAJWKGWhjKlvqnbeYBirRzWPOE4JXXCbswfPqE0k5lremimfxFoJfdAFw1xKqBpaH2pBtfNGWiKU9pZvzCdEB39H6fwJogjPtSYXQQezvauQTESex1XSAUUGG+gBgPwe75vEaQIEEcujmYsnT/EkS95n5HEHGqKj0B1EcJC6d50h2wqKNuTd70XX/oRi9MSvi/gOUBavPnYRy8BNJmJwNG+uQqEA0ZPPJD87p2TQCT9fysQS3zFQs5EvWznBM/gApIokXTG0+HAJzBiSZxYPWq5hvqhCS9Tzsuy4ziuJ9pfEKqlmE/8GSdlFDs/r4uFO12nnYdCma3EBR+uyRcRIAHXMjV4QC6lrLAiRGK+FESElr8Hhn+sFiDX9t8TSiN7AGReGNpOp/JSVSfTcempCWUTC6NHu80ruqUMe/qsS5LNgt6SLa6lPk2E8oURMmg131hGph411A/DklgeFe7a/E5cza/O1CkKDmjJG9y3NzpcxVQM5Frt9MUqbyXrZLA2aqqzDB/NpNBA67xjUaVsJ0agsIeqR4of2BQ0g7WAx1CPrEFSYPFO2tMtuG5rYb2GCmRU4oKfIWVpkk+qbVsO7ZDB9CUDjl59birjksC+54WpOBs+OG0ZXsr8MRL9OM5neH0V9oLKqBoyVN+3tE4X1qBQhQWDTdkAJK3DE4i6fsOaeJw/0xUmiyBpCJ1AAnYp4wXchtqVLC3CLZvkE5rdmz4nqZy9c958knnhw6SGSs2uk5XyyS3kxY/7pP5frrFSFKAnLuq78K8v3Rqn6S+/D8Cpc9fI5aNeTxaZ/IjGq+gwwyjr4nuB+VYnwRYdduvCIaf+HZOSgnmkpH7aKf4mpQlp6bH9lI7++VUjaK4K37dIFIbtuem5fQbIOvyOR7FwArfh/Wt/zCK1/3Zo0/t52vsNMgPx5hZzZMfSO6pve+T+ZGQUe+v1wTPIvpYrhBV070f7xXxK1J5kKWdCBIzg5JtZ96+QffOmC55dmJQk90eCbCnrPEtXXTIU+jCuUr6fkRWo29TXwZiidhLNx5iB0lls/8UppSHFK6oUinOOPfKnrCLH+nx5roo39bhlziFiZ5wQ8/8NK1TWueYC9me45OQE7I974yIWmi2IujpRIYDb5tDDI8Fzwp/BSHWH2JbAhFdpND7VSranFj7yu/mjGXByZis8fmbyf0bn+7DZm1SlqNx9/aWY7Dj4elE8dWnp7W2/gNUfSyGlIKfgBt+wFuSEr96RxSEXJmCIg21/B9LV9nM79etcZ6hYjXZZxKsJ7uuEPSH4TzfEea7iMwYhYNEXvgqDLShzJ0UK45soE5csvk7eHr3YgHyoqC09w7XO6s757kSnaI/vIvLEt9MFrQTEx7rQ7OB+LFSofHyg6KS+at0B0oPDn/sOl9hz9lVMupD075zZNaJy934BbhYk3jC8HE23Ixj4aJ3FhktRPgQbfFLBITbQk4lxYYMUoQ63wghZ0N828ilm/p6MBk4uLL9DUh/+FC/l1Jb24c1WOEaZVNw5rfuOn6QJWO4tp7/C4zzeFNrJ0uLDTDc0R7rcHLiwRvfX5Lj+u3HpY+mxCE70M+HXPbw6SATVEdPGUlVB7JcbGEsEwKq6YE12wOVZXXO2tOUDbasVxKB0GRCZHZSnHOWvLsUibh5DXabYyAJj8J51PQBzaKXR/qGPIz7+7c2DhzgdXZsqs5+7WN5KCZZoyJOC1UXyI6ODfy6pe4Q5g2XwbuVNX0K/qp6b3jFSrFcSnc96Rtwy5ZWp+4txeqk3LObLKz/0lBEBCoSfUGsyWWfQyul4XethND/Jd2GiQoPDCwcg0yN3shGdpd1qSQdzavXo0zSdjD0UNqXRXr1nfDRnGWczjXoTTTT2Xx52brMvjcyh8ku7vDLRQZNXkGNPLvEgzkxd1Y/p0SZLH7/lwSmeOYKXij3VTVOZP6t8L1kXv1C73N9/h8YTUR4fDzwXJFXkwrAluvvnn37emigd8bCkMt8QEpQDP6BEApUiSByzMWqM9OxIhDE94C0le6DVqVjgm98KadEwqFhFA2Tv+8KkA2Vlih/LQW/ySEiDrOOX/zu1zlCe7ELNpENOA1E6/dbYsaKzWqkBcfBfYoVRRUEnTw7Vupn+DRA5xncJh3BKb/kLcXGtP177dGzoQJ3jnrC7vNofVeuWXPfZLpH3PI9Xh1GqowgN3qyR3S+SUe+COqwRI0Y6Ivj4cjBO+N65qYIpWDE4AUao3r1q1kMvodBmTQRaFtK90tqOfEVBGn5b+CMlluN+thMWqTdXtrWWg455paOfptoSe1HvQwL//kfBmGvyifZMnKLB0sG/Di5FSVTRS6jDZ2Zh4jSNTe/icamCR2YIakzsZ/W7L942CxZl2U+z4kv/95EhjaY/dypuRiX2+Ol9n4E0/XztEEQd8mKlMrW+zQHAofaNvqF7A7tOFVJod7BBPUev4H53RKFzFN6BmZCUBQ117O8BtxkupnpZ3khKM1+/Uu9CZEx/+zzv3y0Ups6nqPBv+yOX2niOzcNcaLa/wt0gimxETuHXIstIaAYbl0k7Wt4QrazQV3h03ymNe1l6oEdE6CWF6S4ZOSZ53TjU5RlVfgnM/O5X1bv3fV79oF2bvs7vEqjLjZf82Y0PKA6zWl4SyVLLnNe2NbZX8eZ6qx4PzKcmejSG+n1HFD3qBBBuxNlQ/VM12F6zMRABRoxFPlfEduOABBwT3gynhnG3DxJuA8qvPzWmh5UoG/OQJaNVUlNaOwV9yUHcx5AkpvAbdcsO/1sOwdZfYutIcFs87wIunhH0AiWBEd7Sy+SGZ7PlaPra/ZuN5MfVTzszZ8t4yCYw5nC+yDp7TrkzRXf6qtm5Lm5EF9Z5wOaX4MZkojBsHobfDFa6f2vpoPTpOLFqXXngaMYH9+/HaHeO+CFrzGm97eziSksTNolAxQ/uxaDCqPBXxo4X9HO2S/v6QbWmSRI4LPSjJK3Wp/fds4oA+rnB0YaklXEZLMbkUcS/HoVNIuM2SBoT4U/djfOPv/UzeG+vqgl0ewRkm7ul3q0kyx5kS/eqsOAMW/ZIJZ38taM4osqf+xOusGNeWX+9zD1XgfCkUukN9/IDOg1PzoARZP4mrobs+mv/hiL0G5ypam69MtMQHnUTa81I4+PvZqjInyxsKJLE1rsZDArcIdujcHBQUhLX03I8x9I/n/hSF+2uSNtifR/5SFouLisvaeNOOawPJrtosWsX+0fkKOFa1+rP61pwKb9qE0UfX/o64SbWQ4Ty1ovtLHw3lWYrx+5fe5Ec5Rgtdc9uL9Mf++XNXlaO+hfwH/rwtRwSiLq5shfUDTE7ub2+6GLNcxxoNnVYQh35tJF7auPEhZzfUnv7Lq3k0t2vFksH8LyIuKykbfDkHyunmEhEubvxQyEEoCJm/viUPhlg0Nmb93+P7J0GyUTbO/cLnWy0ahu5P6xMIfiAoRwdKheMepIM8MITTvsZC3rrs/jrYSKyx2Mtk98Gpf1P+Pi//P/EbwrrRDXu8r3WvmF51nwYM9auQk5p1wuJz6jl0LwDgwIlGowJ9COPanrxzOwzuV5deRuYiv/iFCHOyy8QJyHgUhvsSH437gI8H5BoLjZe/nW9eVZtt0Iqcwz1Hrk4PQk0dKYpHUPXRY3KJ0Jlsm9Kf2ffwZu+fCYQ9byPQqCIE8K5+uaXUiySMqxfuqIyvvfc381LvT+jqkyy6OgcLeSaZclPhl0ABsE3UsNg7l9XnYPh5/OWpiLif2oCAKGgR98/kgF3zmKddRJzfqsmP7cYkGiFY5rHVDsQfKBm6ANhWkHas+kOXmMKrnzCRQwc+JPXA5rKArM0365IVv2KI5QA49N0q3kePKXDePvXy/+zJK9p6OPpQc/seHWBon8NHYpBfIyY8LO+DuAtufE0S+voXav93EB10H0V2p3cIeGEx3DiQ7kkJ1QaBhdJeGZCm/on6VrwNsvTNXVxT3udPuWe97EmlIBqJuBwhguRPGpSH2c4Edule3RkZnZ/Ts1mAJkybuEhejOCXbwAr9aSqAjh9apT4/liqA/cFNLCi0WFQS76SAGCT8dubUA1cXJ4J/+pfv6MeWkvWZDMWIQmPr+bQZyYk2ro1W98kPAInZk1x102tnSZ9gYPi0tf9vz4moMmbGiSFBAo7YIKKxrIaRnbDitYyxjbvrYjqGMUg7yRR6wiMwqaWcuPPBKD1gU+ECzNPOl2fuh/nCTX+i09LuV2NtJYQFe+h3t6mezC7z5a5GXor6r+N3BXVLhNMbfVbGxV2a3cmUsxNSYr+haCn5sam7gt4/dLknXV11SSnURX6iXTVacyPSAvoUDN4xGs6er7wbJ2IKeCaNGMgj2DU2r+ke/V4OaRCmUY1CpSDXxYE0Y+8YGwT/rgFWgULZXOO7wS8vWPrtBPgcOdZKX0oCp5VfmIQUNQUw8mPOSiURZkev7TAY7oyE8AuxOXYpQBSaRu+K0L7bpjTYf3NOZHyK11JGhTMVZRoD6KYEZ8LXUaebKpPcRYeqAU6FXJH0qrsy8fMUiq1U74PjwUniTI6FeUs7Wbq5T5YMrPSOgWJ94R53X7JrDebO+4JJbvF8yoHdL1urO9d4Zwk9qoP1MMJP1FV2fFHLdFeor8l4whTmAzhvMhaSBdDBgflq9IIIVatghAlVqWp6uaAq/oktoNDC1cEnXYJQD+wH2xHsAF7iENjfxQZi8YWAXOivTZe38rX6+NnEGCKO3YQK37JVXgWhF2jj/CAQVz4D6lkeAhC6o3c8LLcMGBkSxSeauY6B9eG3j2eNJT8crjFy4iBbk7Z0EhMQcaPUXuhZNKEoj046cRug0Mh4WA4Qdfqi9UpEoYcJ3jJcGiFnPheMo8nBYr7juFOugLC4SDR5Cbcx/bzIg4zlishZTCuEiVUc/XWj8tugInPwM5/Idnsy5fEpFb8GDPHE3Bd3tzAsZfSvArHoAmZCkIHpXGPLQYhschXlaZYF04NR4BGSIDbTo5BPlLtfZRKrwZf5crNm4VA416ore0Xo0blDmd/8jqUqyHbn6NJsO25oFobXbkzuzrXeMevIFK/4Av5Ivr3xD7OqRx109AeyBj+nguL28Pkq29/JkyAzpbhn9zsW1Km0K9DYSv4L7QGqUWqjIZQraCU4u9Yl4QFdxgW28/R5mPaK8tw+WE/utFhOWeJJVqdToO/3o3pKtYPPYJgOf0lENMV/Sz418WMb62H2whqUpBH+LLonTFZCcSXksUxc7YWGD9p22LkW0JDDUTlMRYosVONh9lHAUOwWF+7HvLcgyaOuUSl4BX+LoMAH+OQkGaM8SmhZLWVe+r4GLYSB2NPeTmgnUgvgDRuPF/F1tedwLN1NhMI5/Vq7kbDQUrx1FdkTFn5vVK3ZB5kZWbvgD15pXeIkPOSacRsVDkgZ7he6VtCXsYATt5HdkrDVlWaJQ3xMHj/2gWAK1P0xU8pCBdWNKvM9Fm1m/9OHUwrOcoWiGbDZFkmjyeXfqBFi6vTe7ZQ3FDplQ0BmcaPDaiCDMSbgNh4Dez49+h4lOMMWDKhHYWh+5DGe0ToeRTK7ov1/gBYeXSCZ2fPuCtlpEfBrxayQcGB6HfD6EpvK5QNc8s7HPgNLX8e2LbX8Fx+G5TA4kpxU0KWyLyD4Ry8n7HuPIm8HbzklZ5U1x+vygVSfWjSNYBBmPRo6SV2jDi4s0LZIIA2tJ2GFnueNKQOClffYVG3wpZQd4kD/5WHuSdvsvaAPP61P3hglP9PEmcl492zfIxq177P4YQPSSG/f6x5Un9HD9oFNyuUkceITNd2jce8nNgMM4/6FHQeEUJt4NWHEpq5j7sJZtXJfG/rdfx3VnEva5wNmMH5KlIR9D389lkAgyF0kZVsRvHpuaUuMbT+PaePfUwxNrE9XncztSuzwvHeOek7GPX1y7ZfViY8mmkst3+eY+QpOIRf5kj8sccEGjm+Iu9moWZCXevdKvgPqLq30844tcuZcYSlv5I6rXDSowR7nEPGJde0M0Fz95nxUfZb0w8Pp16nGmErV36HEIXYqtt2wqPzLS7oojOOspYRgJHo2VCpsF9EGeH008VKC+UEiFBYCRWh6bq0aZPDP9G+AbQ6A89Gi9R/L3jAcutz0/WXRxG88o5IaE5H/uPGPWd1OLHxhcEx2Mc3hAX34GsT8SDR2shUx6Ku1YZkZaUn+yV250qUNB17/NdNlasuO+rgivn3iG5PkSmwHXlTMepqDswGF9n6QYQaCwSfX9XQtW8+n+7H8+ocvDb3JAEr24vfcJKP4teOFjcTaO3iSlbjwGl6bkyjUdjET6j74UFgbRW3OHfbGpJlzFXe7Z+waBAVQHyM2ZDvJYlYtRjuTZaMPAj2ZyqgC4kUPb7cXXl2wYd0oGdppMLeG0Ba53htdPIeZ6iw0otpIfEnQVJ4flnzQlxlZWJJELo6F97I3oZJn1+XtWXzNglYJhZrSK+zu5Fo3emll9RC7HkmvBLW980WQLHvBrp/FrB6oKPgreTUlFyDzvY/VSEykV0P40UDlVngbRqG7fWYqYyN8PY9M/xoQ+JSyfDx/2Lqc0pbuuc7EH5otafP1+tYHK+xXjNmBUQNoLnYVOSmvXiFQNg5EnN2X3sXYopryCXWX+OR3rK0IqE+d0SLOIHBx6n+R3q7R8xila2ByPl4irFtN/vRbtr8qGMv1xfw9GxIhAOI7+vk0y0HLtq2BB7nQlViqnpOggxv7mT/KXVMM1eOYs+9vNx5r1TaJG5rOIADFQ8xGowbOyl2Zoer3wf5dLT4016csK8460thDIfC9jVFaCegrsst+uyM2BZSBSwarpZ69OzzLgsh4GoJ38AHK0kyVJ4Cotrgf0ddcPGPvS7lUYUN7VCxfNZys55o8zKYHwDbhJBYiQRU37twyqK4APpIuyuDZ7wpo0YXZ2+zd4qhzNgMLpJ1tKuQYbEhzSYEUIce+NmuhOWJ54WO8iNGB1zUTabEQSKo7z6yYa3E5YbGyUIUgGlD4j08VJhkUd7iKK0dGNVByH8CmzZUODcNfsj9jj6oLfcMlJTdRRstWeFRa2IL0nK7U69qAyMenT0s5/PszdZgPiFJP3o3r6X5Jm4zm+Wj8V6koNnONVruTXPZ2SX/WnWIGpPIutYFA99ZRWpCW25M0Hc5rL31UdfKdD7n5kd1T/GrARiKtEU0xFgnZIsyC08oK3n835XNdlc17s3tmSk6vbUgmixW4DihLH+fFfUL0WjfjEBfXGJRZicDtI6njG1IlIbkxzIM5eF2JyjS4DsjrywTXJOamJDkJRl8G4c1oFgYQg+ev6FNK82zg5YjnLK5Mu3YYG/TcZimmZrd3CQbZlQbsoe6xjZ5WYDetWme0BKCfPfUQ+XuMUTMr8rnKKZlHFnVQn454nFVrcOk+qqJgPYnKnh1gu8SgHRXVHpF8DcMDCeQTO3z474AANpiIX/Z/gOW7U34DzjpGZQ7yTw2EvtPAPKsKKOJgZV92y9jSdGxhyBuWRo4hotWnvbBhkFCjPekVHlRm6QhSbjVwHn28IHPIpN5pOfkpet4pQ0nScu6cw6Qi87jW6es2t049ZKVVakcZOsTRTpyYcpifehb30Jf/muH728qDjPl61zyyVWyFCB909/v5KI99F9n7QAtoxD5D2IkJrWt3Y2dc7sQvcxLkMeJ0WhUafKG5tEQI7C2p01ZAIZtlnj1Mnu88inmeK5IImMCVuuuhtQnZVjdhZ7rLYFKmiyQqjmSOs87LwhRQhptDIvaze8iGS3HrfHL7YJ/K8h+xPy3Sci80LXdHtwV4ZM+DySUelX7N/EEN4d82JzpsnUGvUDwTBrM1aWI4k9+phDtmQmBJkxH6eHiKqcrSvAB79WojxQFbwt7Q4dohqCT+LrP4IfwvNXtR2TT6p0Lfs2NOvcu89GNVib5hwlmCDg2zgyVVxlRvF917byMDZIc87oqzxZthVV7+VEh5c409ojQxeF57bep5S7mW9haTDCOBuO68yzKEI7qbpoP/AOxStGH9nagSzWsy3Y65eBbB6ebOyUNdZeS5YA5Hsjm8NJ5IXB6ynsQd5J1MGUJqc0YCXuhU5P//Dg0hqlr0NLpatb81Itkr4MnTzQSvPRaHwRSVNzbZEq12fEkvhKYKqukBgbYSac5Fo+j069NPUn+t4hmExeUuY+x1ihGmg6dbeoHQDnMhCcjOtlOGeBIieN1LTKoXBjbH/BcoliKYEfO5+W0iZ3iYhY5KS7oWKdqcCqrBZtZRXMsrZfUE622m6RMeJ4qZ+jjLyRSL5iYv+lXJZkcwXWjbm0t6PlP+q159uxZfV2EHloKyWM4+0D2CeKHmwW6sb0hlamC6JOBWg0+vmPmYwVC7ThHXGokl5D8ce8OeSxnjA2gr25ud6gp3MpBaMtLeFFVnWOoKXAa+5f5PVbk8scZYjTi27pSptWPyZWkOu/Kg46JhKIGf+0OrDwlhgOZnUfR1bnD5mxGKO+2bB82towNALo0GU/J6HQfkNZiVsFtuF28exRwAkFN8Vxd8UUth77zXp1WqoIrC8hSVvTfQZTslYNACxIXlbsfIkEd2gHFbiHI7Vf868W1bdVy3OSNL1P9NV2hKFGxejmcaqkSPUBJ91aNSOqXC8vgEXyczkurKV6QnAtoIUPpKY9OySKOEueFiXWrTyQuU76kDgBGDyOUy1KWnXBGwNAu5EigTnsXlD12YaJvL3okf4dj9EI/Wfh/n5FbKNPpLkHgpPStI4T8G62ifCMhDmLZysfj6nG9N9RBXtJQTkuIIXIBLs97bDVAz3pB5bOdqeuL3xh9EAzW76jg3AZzijRllpgWt6KQFK84vOqU0V2aoqHMXP2sOYsuaL0EU2dnzhYEFJgLovftnJj3Z6cUwcnIm/C3kY25Uaqc2ClkCIAPNH0gAHpzTZgM0s8BF0TVwTnSekoevgPy7jKkcuwZXBLjJ/agU8eUWsdSW/mufkdlLbMjr7JKcQwvTUrFEaWF53eboXrFhMxJYdhzH2kh/8GESGM4pe1MjEC2bw0XhJXC8oo54aPUYpB/sRLQjvvfjlaTYKnxA3NPVg458EZkMWRjcb855u+wnq/u6QA8YFVR28iI+xG2QbB7zt05V8JskxGAsysa1rH8TAYmfI+srejD6xOyRF99R3LXhCj/McIYmJnv7X22r91MVec3hiwD8Wv6lRbwRBZnj0nphTdCdHzXqZtMsMK34I72xGC4Um373zPC5tHAXF2q/DRsqVO55/1Xev+L2i9vz4LvGrG8AfKq5eVa7abN+fm9tp1EybG0vcGGm35I/YV9ZenOBiUjEfH1j0dPO1gB9kw0pOFYOlZ3VanSF9gxxTphf/SC5/LIfNTccxpXO9a4/aVo/cq3TLdC2Sh7pKYb0QgMlx9nad6ptJIPxqOH/vk+iUTm2C0buIGu9vb1u3QQer2cbqc5YI0U+o6/sr99+xDx79LvmjXHxv9Nh+Cv5lKti5cuao/pGte/T75l9Sn4E/hL81nTgMyurF51XV6mg62Rdwe+gf+e5beETFdsm8ANmBaSiwjse8icdOm+mCl/l9NXq0mFnjIzSvmKtLn3WM1fxu6su7GZ2igDxl83zvv8BIFTn3RdcdQ9j0TxgGfZuh+3Z2tAHHJt/BBBUMV+CKtptknPbzCfkn2JVw/ecLujAP6Ir8/vvrave1WONjGoX3uVGsf8Qc5tTvhGUDu55C0mAnKh4mlc7xvSPknrObSwirEAX1iesUoC30UWgVa0uXGJ87JPEKOZ3d2seFnhMwunAQhzhlHnqq8D+RFD4ATejHSLvzcH30OlELg0wQJKleFe8edNIvnSwUZovDI6EXmB1Bim5g8GlW1x51UM19JfyDU4IpjWuooRoYCe35/9hLnxHpxSq5oQhKBBSU6lZkqWa6irJAYaRp7kxl7YCMfPTnFJdY3HUes47xKar/L9kZRRLwlRF/VYxpY9Aa0p+II0cQt4gWDo1MFcDhhI78El0EReM80yn1nb+adVGSSKUDrNdoqIbwHVqRXky9OV4r9+EZTvXX9bqWwgsnTSzMnOG8MJ+rQfP0+4Ac65E/Q8YnGpIGBFBMOFe8hQnR2mOz7Ap6p+T3sKOa4t+DF7VdiPFv32VX08loPtkQtDvjXwZbF0a/b+rxDd3XMTeV7pxxam9R47U1/v9enemcTcI+T2mE/cDhIccDyvPN+2YFfyD4oCf/V1AHbOZVezfz3QsSQxCezwd3lYHTnTyeuTpl0xxPcqWlYcMn20Rh7edU+tfdyfJwu/2n4iJSm5YmbDfVl8xGyYR+fBVwe6gVNIF1WnoAADcIRER2L2o96wAanSkD/ptMiOkwu1oKLPw7009GTPGirKf+Lv9CabeOYCGjzf46GABtRRzCCOCL1aSIQrzVN5KXrm+QBK9r+l993ReFNrtJk3qzhP4+54jBWOrwGO3DJ2EOVXgm8B1DQUmsSWKC5Sgtl3Sq9VPXGV2Xe1R/kyOzWHYZwTHgqhOcJCfQLhznDwR8jhFDkZFD0TixGyyQq+CGJuEWEj6OY20zR88scJ2b4MvmjqriFMIgsvimmeUylrGeHcB6qikOP9+gRytzebrAbfmZaL3M3tz7eRQzc1hK1NxPGNxHTPm3Rz26DsPwkwXMcv7e+2JEoKMgg7UllJlRDEZORc9zIbrhV9nG6uP/YZorvfrIpT1SJUyse+QhZNkTbCkndihw7I16COwNR5CdltxV98V6VQJK5hWv1C66njVAh1n4Wj6Smuna211hJiVqDjlYzd9vJR6S04IHi1QYvrIl3iwflkbhDSi7DkuWpkSnfUIwXO8wGjxnU5YbNfzCv8AYwUcsYA9HtZkkJhwca9lW8uE+0mhtrmofEiNbAJXqZyszEfT5xU2zX4wpFV3NVmUL4KhWWMVWM43m4PNFz8CjlgJT1XsVuQ/10/fXT/e2EeXR5INwG9qh0TjhReLBsYO4U8QsqSMDw2vL2IJiaOCOn33aZb0IDceHArbgp+c2nYGSlPJLm4HcVTVuoM7kWDkU0+lF7s9hHaF2U2fI8oMh85M+bkoRp9wSm3834927FCm37rWk/+2wAZlrR6oM9n+roQyqb09izW8bMI9r8WEhyuXIRNaXhI1ITNqVvLCgab5kjSkvJYLo/GhE5EFxFLvDUL+MoDDTOihyCkmjSbpw2VoZz/ZCPBqCwZVb/1/0jLhC/kGSpMt/zguZSI5IFRz9wB707yGzZ6Fj6CHpPK9vl0PstHfjCZPwA6yFBPN2pIhA68kU07Ds8ajzCzqSYQUXy5B1tRDbkS07Ndah/fH4A5sMLqIY5pmK+73FqyoJiJ4iwDYepWnYNvWj4JalO5tNxYJv/VMPgo+c7rA2apaxHGUi0umum99/m9Kl/e9eAzoaTy0aLoOGQmhxgtl8DdIyfRj9F7LI3KADId66pSiw0UpI18hWYyvxg/0A8l8OJONaH+e8u/lHtdIDQm6zMF6oifGY95FMFwSq7GS27yLAk0TqwvHJw/F3t8O/T/Tfr+OJNcuJ8JR/ny7P5GUDKJVDLM+t0QcVTQYZer19aB/UEmdLjVu2b0CLYmMQT1XI2zB6EgW9BxNibT64mFO0by44GaLbua8hLuFJKhYnseEuYVsMI6ecwiHs9HJ1U+1MNXRLRZJfs6tk03u79MdxSJ+oKwsWzq1yTUVnecI2lgOm5IUXGLDUh42xKDO4GideDqwWBhadb1rpyp84TJT0wCBixdK0ab+zMPw40Q9qx6ORKTmNjew2jrWTGloM5bgTsY4/4OmfzyfA5WzzYEtkphoqlTI5mMixBotFXO66OzuN8QTAouQViHUDd5efPWSNzPlE7oPoJTLbougrAJACJzTzoVL4Dj5jwD06fuAkyuIVs4PBL/67ziD1D1idJWwVrwPFM4czBFLC9kfw6cSB/nvxfB6RwNrwhwXkqJ4DsVYKTb/M97sCqAbm/lPQNUUMyypDH9zGQUc1K+rrRFEtILsfvGX8Z1jFRW/RcIkMcv3MUww3obqqwR6jG9Nu/QIS2ZR3v3GCNKmiosGOeACL/GN//Sisvq2HOROmf8jCwkGWafmhDhwxbHw8pqxvRdh2v3A/kSeiyeg2OMUVBa0K3yMI27uNMP3BIIiUWICFkzpRRVUr8N1AST8u/TtSd+k0811x3Tmvl3XJu4ragZS42QBZ+aqdChgCi5xO0tstFS1gDaZAo6knnhm1UZA2b8UOexjwa+u/i/jlljDxfNvtRFIBs7eNkGSqC4YbIKdHiXA/PWmmIOsa5rTJLV0D4u9VvzmcdNjQreutntaEnzqskS5ZRe8LrzsKXyH6udpqWq6vxdO9dcMWiVEPSYruZMvJ7Zkp5cOU/h5aENcJzNKlQyzqWebKfEmaM57LNFfrrrWKhe0dY3e7n2Ocoxek7wrwB1zwpqUwEePCvtYT8V6D4pubH8R0sQKZ6qG4HfLqtZ9fis3BGJdysPl3puR0vcQrRL/n0Hs+hYRYYBlIkId8717GcBXBDNV/osRbwWlIstG1r7i1Um8yEpSUu59v2t30L+Z1XQ75RWTJBh5vMw9RZ1aasQUkMjB/BUVVDvLqj413GLlDwBywf13/0keMwgAikVDmNKCirZlb2LDNGxhU/a+Onw7Gal4GLLnoGjtMD/mCOZfryRybvsnpLeC35A6nLdl48xx3RLOGnV0tiOmLXnW4nOv6fpSkJ7lDd4qvtVeMUbF9GnINrTZjsn6VZ1JBCKuOhIoZQWDK+CoYjveI9cJo7JA+zi1f4MtfuxQf8lgBSRS8fUjFQ7ryW8HLYT87VYJWBD4nnhVIOK2EdZC3XtnetDToEEzMYHasNzwTd5y3PPyKstGEGwzpL0fEzjbD4rMI7BmTBhYZQtZ7JwgMddz3yXN+bJDDKcGa3KH759kK4hV1uPMHh0kgk0RWy7+86kMPxgQ/K27E/XFMhKdrKooZejEBUQcB1bdJwSrcwm3zcIQcqbFMt702btXsvW1IEnenjsw/8ZRe99poWmTeY9Teh+4kErHqzuCmFqI5fEnSZ8yrHVhL1T9P6Z85kn+AmSqgfUp2h15ot9ktkQaihAFTFQrRrg8zK8Pgqtbha/IGmIHkk/hpBBsPT0Y7aGm0kG5a+VQMlWrAX4yv0Y/dueITmziA7Fx9v9raVF9kcS6fWAwsnBXYsMBVAxXWPI1cbDWEzTudzcstA2GW5WIa2CC8Hex+OTOQSmQFlaFHclqcYXnpvngwbE8z6bm+rY3kil6/cmk7wVKN6OeWSfg+E/uXeO6Z+f+csRoXQHQ74aSUqqzISSuldJqVPju9xhM/ToZyeVCpB7rxe4H1tOOddEUzy6+K/bMcF/lHrXprrY2QnT/yvAGcNX34w1pmNttCZWYjrq9a14gHZo3dSY7DOJXmJhQ1J5xWSNetBzXFJsGLXNCUh9EqFTsZ8JTRuKy/knCLzLv2Hsd97WtDVf1z3liwX45CLJi+87keZ5IA866WwvnTMirc/s/yCXr+/3kAoBBme5RQrPUmHOSy2kiRgH4AuzUG+Ajz5ipzghU7A6xrxRXVcst40UfKs9EET6LrCGr5kYjp/F8G5Dag5lysXCn7nszg6r0roBegxr4srrFiZfhupS/CYrfXVb3QjT3ryory5rEDeu3Cin+909wo/WhkLwKC6RISm+EnEFZSZUNT0JbI0iqIO2yjPQcg/Z7lhewXdDcGZEg9yGX8RVDtome8R+REhbUHvUTx0m1Qlbq3xxT7PvhUMQDqETlFF/mYnhMIK+qUToBEPc2UelBsrSmwSKapIh2+orPqOV3+1BjkADG64Ay9brXgHjsp6jjjwoqz4e0cpIc78AmD1MdL841BckojC2YTlwIAUJ+AQRVzlnz+6W49LMS6I+v8zTt/Gvarsuw3Cy5giqEco3NHMIne7sNEPS1MUOKkxX0UdbUwNvHBS2xuXE1EmM0QZZymZffAXb1Pa8Sw/jmfUuSS5pmSV1HJkKJPmp9NP4YLVnx+182LEWGxy2crMzjnMjLoPmZilJ3tVtVWieOEnWbccXuR1vhORx9CfQokf2JFThRolfcEij0Rl8O4BRpV94uvLb39gmxyn/A/Q5URm6Nr0GyBYRgcXGV+FQZITDzY8teNKFpykt6Oa+y0Q22adep/nbh8p/Jpfvfo9s4MR9Hc2isbBTxqF7Lg3NjRl0iu0Nhj2Klx+UeiDeCUWLpHMjn0eQyXjr8Z2dKLumiguG/rWs7+1avgC2GyLL2V3U+kX6Xv/gaFi7OXwAA+IlR5OeNsmhxoBo8H+XYl9takTwYjPKIJk6POiZFKPZV3aEVIKc9+tYt9LbmiBkX5AR8NJfpzvJ9HgVXSD0ligcwP+J21rKaBetbWGhrkU7lfcetsVV1WiGfTE+XJLmQd+zaYwc5cLXdS9d75E0uFj5bm1OmVAUxCYfkh3Lu8XNM/s1ktpKxSO+7uZYZFbm/wK4aydcHYjQKr259tbVuPcexdhGQKJRGv2FwmMgmhEHNUhQa45bL/RGZFcsmqbCADImfuRyVIATUyjlEYUHIfkWomPV4U60FBQyngQ0J9uRBLAgQ8NFtAnkKPlGDVgeBji4hPGAE3tv8bdDcwaUMDNKDPwStd8dngVz2S55iGPFHnZbmeJQc6kCPr3hEwhdtwFhltBvsKR/RMOVhZGtTeTX8qxOEYbAJq6tWIKGYsa61yG+JZF2D+R5g5fKOgPaKwYPX4zn3adr9lyOXSSsu3BZioqwnB0ZajKF0mSzxwEa86TE1Fk3EzNdLYziqHMsgDXvpXDpJ+yqYwjtgxTkAwNt5NHrNLrgU8jOOZtP32xP5/PYHdsf8k7vawUTsA3XvdymM/s+KrMEmO34NIxoaY2v0lPc2H7Of2fgSI2q/Pu3aItF8g8XMna13Fnh7O271s30OEI2oZoOtungl9FmCrUFsg0MLwjnlIL9O7a7nXagD/JZ3yqxRW4BztvYqaIro2fhiT+CWr/ihUirnKtj13NtQNBbhyhJZFXv0IMl9I3jKzvFLIkPvgwd5lT5un2jVko91g4bb90xoJvv05HSj7DUBR3A3KVpH/ODrZKvPyrbeoyMwePQaYEf4LgHvM8dHa+8ATSvq5GYyl4PCDCBjDK6hH7aBMKRbOesNoowqykGhLY3EkKw2zCPRuu6WgM7zETfQfiUKPj1bVlX2JGwDSax64wdRzLrBpezmaryR+6ObdxULiEiQA6YLYlefekdguAByNn76o70tGcs52wzWshlC88moVbim5yMu1SJr0bPzqQdBKI4Z9tYreqhdl5FyUAqpUA1JGxlUZpIcHecaB8z+8lVKczvuEvpPd8UNzlJWPmUzdcJiJn9m3xonRPp/wiipO5FoWWxcPeQnVYd0CXEteHCAfIyYOs7wj4Y441m8lLJb50xQYp2aPP5SghZz6oLr4gWkmz0teMKzN+8xQq6OaGK70LkRw0BfMF516IcAvT+1ulJ+c6mU8iDYnXc2hVpHed4dZvpJK/xe7/YGsj1NB0dWSKSmTanWpY0ckt7xh+AcVzdYAWfZtWxjYbmL0ntQM9l4p4lCochjGt5ym+UwVeYgA3s781WlXZbu4yCp7BU11E1YrKr1Zm+2v3hgO26wmULE0Ls+Eu25rG6mheXasQO0TX7o+1CP4T5SF33I0VtK1bkTYXctcGM4DY7hBuB6YPbqaXObLcCXh7dojFOuYfbEclA5h/x9oKjjPMsENUzVO6db2n4GvVQiB6HOL/1MK3z1vndW5Remak4mZRKW+a/9y9pYRlF5hnz76WCyQTkqJYr2mSYdrO52G1Mb9O2qvrW4eAC/YLlcoXmj0YDVkoqm9DWEN6hWf08FmsZ73j829ek4mo2rGvPdrPb+L4aXJTAtvWhIgacEALGDFTKAYgy4T38575f/m+KpzlM6xhRwAnQqf3vqAzGzcLRW+6lrEAeS80zpoNeusbDK1fXb/xAGK0uW0Qmp4avb8lfdG5B3hf5Pgl/HhHRi0nPiCekRN4RRZRFDVk58FNfzvHB6WH3g5EHj4sAXpsqaEU7cAOg0AalSZ+3Bdr7CGbVe7Hpxvgqv+qryK7oyepu3FXBNusD14Oa7gb9j42YuW2RN+1f5+JrtjTyPe/IBkNHyx9hu4SPAFUs0H0Vaoz6eblMV+OqAqrmlaJ2mMxYajMONr4SkH8t6MX/s+25a+IS7sL2opWzuRnQTq7zyA7EoBdA29zcrwyk+nfUwIGBjqQPRJNLcvvczhA0UrW4KHaJjkGLQQHfeRHzMOmoeYGfuftCEnu9jQAD4s8Y/fgVmLopIOb37bg/A8r2MPr09OnmmXnB1p1K1ulMYYutJ4gPx2xcXZhYnVfJ2y+86blJE8aysUG0H1UkjlKLjPr9kkOLhB3AuUb6RwkXv8AJb5UDdze2e7eqpt94NIBexgQ0ZwVH+py+14Ac946SXnwVl6+ahQgoIPT84F+vETq2xy6RBB3Qw9T8GTytKVpdUKB+Aaw9bsnBWj13P3knURLR+FxALrt/ibDUrg9kq8cLx1JzdxcpeKbdmwJ5rYixIssp5CNS3pwVPffSqi4Yi4z1GykhwcUQ/npFQ0+wruirLDFmkS6gdmQuqSy2wBm5hogk5gwDJkh1jr1EJ8YeAmzb839sGOkUVha7n9iHsxHUYIDb5U8CfBOQGYGoTOVMxA+oTVSYog0QZEymm7wMwUg23i+JKYtNGUg+lkCAnwy74L2af2tBQugSmzZsChxR4fiZ7p25WmhvH0gmCLnLvXEw+RElhu9J2fkJV/lNXXwMOLNy9i5S8x+n17x7rsBJZ91unNo08pHHYTsJUm7UvilmlbXa5AuTXht/7Q9Jhxi7vr/kvulrxe89EcSpWtssxcyYnwUGxBELa0sN3iqaV/7DQuS5V0cw1/rEl6oHxam6Ktk0khxFRYxoQ/FrylA5ADj8yEhzDox/4Pt8BWSjX9nUad014EHLsO4QeOV0pHRBPA5iDQB8XEbLCj3VOIe+4x51h21v3H4D6r//2DFl0azmiE+Zm0kiyWQfMW7CHopLLyS91q3Afnw7qa5nTCo9HQuYPgbzcBZLU4DOIOqIGu7sJZ1hjQ4CMeCDfC3KckttN1asxxIGzHdS5B1SJ6SEXfM/na7W3cuxaJIbywbUoRrT6wLPCWtunHy70IByXJ1JfXM4bXeWLXLI3VgwUDGM8e3bSw/28X7r4uc0FtkcJ0Pvev84u/zj+caqTSnSqcL8ikbomm3BKHtkhpS21UnPphaaNVhDLdtTovYt1aOq0dt/AfCqVuikfTDd4K9BDt9m69fmNihXBPhpF7chiL44Use7f71evk8CvSQh7Xc3lS4UF9oi3fApue5y+rzLLzEkJJPrlCunbuUXSIQuDrbntovCC7KQ7oc9SINOg3uWdnv3V30J8EeoK+D97zogIox54XDUemVufbPog+Ly7/x31ZU71ZaIWPZM3UwmwK6R4gYHcidRFcVQV3Lk3xydZruhh2oMqNW5EYWJaKiX/GAW//40Ce1zkPy428PCgR8C/ULUl29XOpn6vDIqw7s9nhlTP3DHQVC4w80w7WoiwBEFplUoVBgVYWzwquLYsaXafnR2DIyUEVodPHjRQICrIAGLoZWsR7ItlnKcUlE8ME+MTai5nexpMqxmNV8RXnVoXrOMRrIxSNbQ4Jpc6TiKC2BoQrnffQZb4TnapcZsHB0nDZXbXHt84UessRUmgOi6TMjfGOnCuRDQJ8qN75tCbx93KnKK9kjJppfyv2rcETJ4imIqlkZ6f6HRutd14uVxdNFpXOKb0LY2agB0ZCQhQjKyLO6VKiWPpWrw4IHjy5ldz5OAIxiovGZLwxvCF/2nc001NaIMdWigt3WtZ2LCjGwtLaLR6nQZ6zNBTeNwDsmVriddSrSYzGQ7EJ+n7xgA0cE01jGMbMcpfKEbQ24BUjO6lj3GHIKVJ4Pgx3owxQ0mBxTQ/mPne56mMFZEXnudG3E5WXo8GM8jHtmMWy3YjGBx1dXT8CZjhN1c+fe3PsFx+qAFdke3hdNVXPWMMjgC2aE+w7KL5cRyxa3OItDBKOuMZga3jXXnnKSNIzdoKjZvw/KkCyqAEs+/ln3FVvcqzT3ACpJumv2xQZvmODcff2Io+f+80aRCzJ3Lha4zbeGGF1J1NCxAn4wA+JzwKnwJIPTxP0CZsRO+jIAvLY7L4yMojP+wVf2Xswg8s/zbbTYxhTI8qh14p1N21WmKjnbTdx6YWwxoo3D/d88lhd4MCYIWUMJgijUj+qZI8sYs82X/i4jSmvOq18I8ctFHCsWVvJ1OnSpbje07HRjUR5eRhLUG/TZywhtm0I1/SS/JRMl4CIxTlyLYJU/j3LZPdLoB2MDeYWp98ZiHNZl51s6uyzdDK3sUfzuSepuWEX9SpMHwUWCR90WPrmT6Ao/T/nRJ7NbwKpSNdl5FJJu7PihuVWC2rDxxwLGqZLh5iQyrHX+JUUIWqqwg0/Fgz5GtJvGMTeMxT08tPodCTTClJRDBDM+6KM6WIwAG5c+OpwH1X9g0EmYFCIyNVj5BgWzO9v+mkDB6cnnf9taKZuNi35Hh3XWygxYeS8KfcWUaiWzWlwBiFhRTgVeNfSYnL1N7DmzPxCsyzte7g2uXW/Mw0zMoOHmakvSyIeAyLxZHcqCthDfibhvp5kHRZPd+MWYLkZBdHUhpfnqU9DaVgIiSKwXIohM9hIZP6JlESVN1kA3XrQb8LMK/O+eq6zdYgRXf09AFKecRPw1Trqf8zdl8bim6AzOZ3dtiXhfejLk7i1QLzJAZSmD+ZWgVQY2xvrwW9Z/gD0zIIAx6kncFHYZwygfHW3X6LJoDM6qS4XIfa3oNL59t+PI3DAHisdfnnUn1t0DVbcr8Pin6jLda0qBvUqDXSAiQfaHmNS5bpNQynhG2hwRlJiz7yrBsHFqsR2upSbdn5PZEXBr0MlqF7IYcgBY7AeFj5MmpHufFpp1qiJ9sTXAPheyA8DlwarZ/v5F4fyAIEbIg1Z5c0ixrMjNeV+UJhcnU46sm3Lv+PaOdyCEm5lYHxrDaT9IFTo6hjrJf+jULX7PwBD8mesMX2nQas3fhU49OWAKFDsAkBKa5z9gQPENPosz4LVTrjjUoQzs5coMbtbHrxhFnDaWaJvFqcVFxVxQYyS/vmEOHUBqBp5HIep0VtgBtBkM0+1mhYZ92v9V1Q0B9YWHzu9nzfDQqTgUN9kXHaz0OFlGES3mos9EwTS768+E5vqhsSAdPbx6PFIcB//J9TiVzH/MuKT65JTssOHyGYeUMAcBYUsWxU+glHnf6jBRu0YaZ8viieLuzDvEa8PWI5A/gSfKLNiQK+sWETF85v6hTQHt5yzYyFew2MSYvjrC67qfD/7AlpoYoRZca4jjMa0KFsXbGtPQBA4j36y8+qR0xVCC66tjjaj0K9eNB7x3l8nFcK3uEUVedSCwJLSmC7tZbL8E0g1WbNd7J8RmciYo/ydG94hfB5fLn8yErBdPiO2H8JLh/sQsGPcWKaw1HDzqr5tFSt2IPysG/+PGBnup+0WifjFq233EyooUvfzjcRo9ndR+TtnNrWMp3RN9vQ0MC6tFiJ2KKxZX8oSfFo0Fv246RzrxE28nM4W6aWpKbbp+EddwHRaT2sf8TsAQEiRfWbmSx+OqF/ped44nqQnhuFBgx9EMoQplhid97rBWYciPU2zPd0et+6QdsG3Gmrd03GfPdl1y/XsSFpg342vFFPZLcplYhUeKgorKhTLaPiDGvCpEexGetsF9hyoDFeHtd4rBVkAnQQmV4uVLhEvmn03rN2/JJ3OtXDBPKfdton52GOHEjAES8aJOEr5sZOKux58NBJvv9AAFyCQ67jig4aVFlHcu5/flfGbzSOI9D+Efzk8Dbq9TDFU/yTUjWYbcjWUVdalL9gJvT9YYSbTxzCWEYQqwvGrEibHpx+g8VaooNfqHEP/M3FEGaavvNhJL8Q48tukVqqu8nAbThDHYzc1+CxpzXeWFcmGylruqzm0UVotpbAObC3t4xOii+/0tGIVQMRVf8jSH0Invkf+giNaWc7foB1t76pT2iNGdlxseAVL0XCSiwWRadQ898xzKzJzcEpOUSaNEaydfygXNuKAnyPALWKv19cKq5XlBQj/C24QTDnH0tTYdKAXeWkAoCkqdP3aYcrc/GPUVxcxmeukOOVUow8l/nCC+5/ygYaUiYLYpK6LDaq6YcQbRi3powQpB70nTkPecNOOmPaP6wWB5gbUVH9A21WFkNSlndaih+1N77Jq+duSxNV2ChPkk95KFnw6qdIx3wIA4BycrF3++OyPXYKXOWB1lK3i7H8OkwKCCR1dORhugvbtsRz9vaFSB2S8zK7qAQOxM8ZDKkT5ijSzt44ypgl4dDjAGPJ01AmQsl1iWkMAk/DY5iBfKFga3WFIKpxKzu/Dk1iUdyrv4MBjSwKpclYY7Id8m6FharZxlRIOB/rwXL0UDMuO8KAA1FYQGL4Cd2TA+mGeP2qjmShCZorjxZJo4yGQ8Ypx//F25sFZX/+w674YT8TAJAZdxZF577XakGaDJc6cueYMrOAl5TItN3l9NBskFwRHgXDV63c77Wl54BTQIZD/ZrwAyaGZ0jEDpRJizX3z3h7gukai4ztgpUBqEx7EqxIl13sotn0mHiXw8n0loa4YdYOBVsU2dYgTPxg+dnHE30LzaM5F9BLUBenj9cDLvi173jLi7EJu+GOCEtfeF8ossInGXMm7FzAuWJy6XdQlagD9yUe/DkF5Cs7Eh9Tc9ZsLwlqAGLbxpjbvNXSKBV7zwz0gCvoB5EUQRpuivoGcKGER9g+5Fen0dpr16HWuVIFjXHJzOK6n1S78FJ8Wf+eWr1JLwNuy0FUYDbcEHg8Q3rioWHNKnv0ClenrNibT6sX5Mp2RbN5F9ICXzLiuqC7ylCdn1wrp1YIF8sTSaBJoVs6OZVnXk3c9J/kSNiDon1YWCiKt5sRutcCGWpYgUsPI3+s1eQ6Rmt2AKNVCyaaep9ei7PtxUbr+IxoBPQGvejG0FrpWWieXUIc1VOhZlmZHUUl9KZgujWFUldXb9q4UDYWykqHHQiudJl+KvnzsnBBWYHX72TZ7yPF7Vd7q0MJYO7LLAknZ1/8Bd8M425uqdZfgk/vPYBk6YTnkK52YrerxJJ+irqSo+AFbMfzbzTzlJFwmwmqcMDBr1d9DZsDM44qFCZSyUT/dSRz7dzPEeaSLNOSX7oY3ypV5WhCnsmYiGw38Ow5SrxjSUy17/6YtLxciHlBO+UC331ixXxVEt4X12uZZWSYt3g43fYCsJxkib+C+wFZoviWV5gtftJkO8bk3JLmItaljqZUsQ/VNTDWcWviRVQOjO4QtaWlz6Hx28WJpKPi29ROD1sVycnq1zl1KuoIwqjI8Lwk1w9OCGAFqCvY2fTEvcEHHV+mM1dUO4bY3Ab3rNp8L5my4ahXlsw0MfLt+xyA1s9ZidUWbqr1fGrb9b66NGuajjSRz7zlchUBdzP0GtCruF0RkTWExnVg7VNY+hDF+A5gZSn2rhMM8kzDjr2gNiyYYHHyoTzLonAYRRtPW371jv+j12IwH6tzjmnQOCq+J9iauvlrXwwoat8YEGOqnIf6IcZDN6HtBpC60s4OVe5HtewtH/QI6gxpyC6duoxQ53Lix+4qw4fHVSTJDHCBw+qAIlG9i7ho+BJr4GzfRhQXca7tsN/Alipsfby9pKNihBWtlfK8b9ZmP8qGT90y5fYpd/5oNwaObpkQUGUjwf7ty/eJ9swADBFUMAEjBCBMNRiWgXrvqAHWYErG9VaqbTLPWl9nYOkXklE5ElVGfh79Wg6gXLrfnCIAd2xQeurWTINW8flyd8eDv401CSVY29nDCPmx4ilpiTezf7wIzGtRfAH8MavK6+WFxiXFEGwGM7NyNHkewHg27SJQ42PsMaqfR1wA39CCEoHAAevOZRoavUdgd6nVwxA9dp54eBxzhb8uZ9+jFVIvZYRhnbCsyEDvdfCFbmOFbY4OzoprCQObufg0E9jc2DDHbC3zztMGL33z5Lqnt9+EKAg8T3DDaF0vBlQEARa8c13fWZ5Mc6DjuZWJgGQ+tT1HJN2bmSjpVtZA/whcd+lIsvqCBw9ywhsj6hoxqwms7M63WUi+ZFR2ttqOQCcBE2A1FFabUtOQobasB2/Yfhd321nu9RXwYfD3DL1acW5ERI2gwJPWBgnbUhx3+10adrXg1pNdZizIo+xSe/MEeWljhyFAICUHkPoTM7GQhnwqwJ8amxbTkqeqxiM74Wur6t9MS2g6vQ68hCpgzzZso8Vy/IabjmFxaGaNhVWknX6PO9bcOc9g3kMLePU1baev2tk3thLTogSbNDqJ69qdqdNKTSKv3IgNrDuAZoA8QPayvolVLclF2OwNA33EmMDD2odlm+LIMIrV+SvemU3djBUI5NBRqt1DT6lSQMvg8+Hh3ZodsTojp8FsfGppeGSeIHbhPJ9pxJlDQLTOVOneiS4VW/DQWHiZuYWsDDg0YYAb+FC5PRjkkjYy5kVytYiFYpq7qm33gK7fTuA59Ra5LAKCf4y9VZM2jlPhSM3vzTcLdo83c6kZur/xon+QJ51pz0EQqh37cC2XHV9UhpMrgWAsWEHKCfZgkbToRFraURm6hhO3hSPf53C/0owtPXi/R2bYqXKcsnM06wEreEAWrw1NsbQBxJQvrE7lskPfA7fyaW4fqATXzUmhXIO1MIcPxHFY939hKH7lJsx47lBtyiuNc17UHldJ60htqutfntTphNr2tiZ9/xCC0cInrP6UIvf47VIfaOFUYkE+KVxWrdu0gXmrKW/KquujXztaDJaykgDX19Uz9jFpi9VtfJ8u2gJ4OSbo1CO9y5OIel0xK+vpsf6W/A8+a30IHpYlMOv5P5Y8pojd87UAW/sM5USQVUrCeeIFhSZ6aUKn67FWOowZSPkVhE4aq4wU2VIeC702YapOWrqErUYcPEZ00kRUw5HcrmUTpqiHIreyXJBzl/Ote1EKeg1NV6dLa5/aFysoaINMGwQ8TMSeRuy3Cm13kKF+MEMdNGDDO4yPRQ1bXTPDzz4F4eC0haWmrr1l+0q1OWhvQyQhyP/9dH2ANdXCSspu2q6qIXDU9Tp/BMG8OYj3VfnbSpDMraxqic6ozCTuDFwugSeM6c7xrXXLfRFOUf0USFqXdAVRJT17OfcKKNOoj8BHixWmQdfcXczH0Z5eRHLrTxORcP8TukHR6zQm+bzWvuogPWtbb0qezpjhkDLq7lJS2RKubiLIS0dzvnEYX+mX9NSw2uZaE5D+MVqMXwCOmzyVlrlVqQLJvCwEJNlSI+/ob1qF2XVUo6jvJwAb20Jp1ae8FFVwBHk+TVPC1Wmc9F1mVuTPBc8MsQ9D9S/9WitUXLohLnYgbjzmJpsbtwue96xlkaPYpAnK6XyGBFiF5lERI0sxWRQ/HCSyggWf3PaIoCE3hM0Rp72p8iAplr2yOXH/xPq1g/WrArCRVJ40K3YriZyctaL/t45D2EGpJNE4aXbvvwFYxsV90kJFbqlvIbdGVSc4wVBJjqE0hvAMXzvGCvYPRhZeKT1lD9lJhWPCj1zRXcPcxpzve2mj5kmUod3thm0aJ54XJHqmj6OWRYFpehG1uXbeXozOe98hP5LAcBS5tQYt2AQKzPqxcflrWeZNGkkZSO7bqaEcQZzZTPlvxG7xUmewimd3j09mldNOnCVSRgMYTM+wQXsMAIduPIBXTo3F+zQcG7keuEdciR9hmgamwDHqc9qUjjzWGSr4ofYc2HLx/ngoq/SLXH/IXjKABTJ/H7e1g+9gZePoe3G/hi5oycDG+sUeU15qPP7EJUSI/FOcbZKcD83QkWTBD8HEKR56ZIzEEqbSqfMCX9Sw+hkqEU333RsBQwCUeD/WIvqEF+DocU8uCul+k9JtqMFj84RRo/0QZ+EWrWZipj+hne56tphq2eQNifiX1iCyNHSW+JSPwCpTR1DN3SsGIA62HK5WeqIApPH9qH/UZFoD0i1bLa4tlx/Er7i2oXJYXxjedRdfDvL1cdSV+pPoBI+1bYr7vIouO2SSI19JB3fj/Dv8tESl1PA/dCHsjJ7o7vJ19StihylHXSyXSjdsZTs3COf6GbKk7+uz5IT61w+kLjOWDI+N7QOhkjT9hhtV60ddftgv9gKh2/Ix6P9cvW5gvgOsIzFU3Agv4EqBs2Uxb0/69DJEEdvAYH9AgkbhtzG/bScLtqdzWTdjpvmeRpzT/IoytAxi41rTjVbZ0eXUyVnJZgtX3F6/w/KthIjuIahdCN8bHfc4mh55APCS3VBDksdbVDQAAA')}
function stopDecode(){let v=paced.video;if(v&&!v.paused)v.pause();paced.free=false}
function ensureMovie(){
 let q=paced,tall=gateView.aspect<1.13;
 if(q.failed||!q.weak||(q.video&&q.cacheTall===tall))return;
 if(q.video){stopDecode();q.video.remove();q.video.removeAttribute('src');q.video.load()}
 q.last=-1;q.wet=false;q.cacheTall=tall;
 let v=q.video=document.createElement('video');
 v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload='auto';v.disablePictureInPicture=true;
 v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');
 v.style.cssText='position:absolute;pointer-events:none;opacity:0;object-fit:fill;top:0;left:0';
 film.before(v);v.onloadeddata=()=>{q.ready=true};
 v.onerror=()=>{v.remove();if(q.video!==v)return;q.weak=false;q.failed=true;q.wet=false;q.video=null};
 v.src=graphicRoot+(tall?'vertical':'landscape')+'.mp4';v.load()
}
function decodeFor(t){
 const q=paced;let v=q.video;
 if(!q.weak||!v)return false;
 if(t<23.1||t>=64){stopDecode();return false}
 let target=max(0,t-24.5),travel=target-q.last;
 if(v.readyState===0){q.last=target;return true}
 let drift=target-v.currentTime;
 const cruise=target>0&&travel>.0001&&travel<.149&& !document.hidden;
 if(cruise&&!v.seeking){
  const rate=drift>.046?1.055:drift<-.036?.953:1;
  if(v.playbackRate!==rate)v.playbackRate=rate;
 }
 if(!cruise||abs(drift)>.127){
  if(!v.paused)v.pause();
  if(!v.seeking&&abs(drift)>(cruise?.08:.016)){v.currentTime=min(39.475,target+(cruise?.046:0));q.seeking=performance.now()}
 }else if(v.paused&&!v.seeking&&!q.playPending){
  q.playPending=true;
  v.play().catch(()=>{}).finally(()=>q.playPending=false)
 }
 q.last=target;
 if(v.readyState>=2&&!v.seeking)q.wet=true;

 return true
}
// Keep decoding on the browser compositor instead of reading video pixels back into a CPU canvas.
function directPass(t){
 const q=paced,v=q.video,show=q.fast&&q.wet&&t>=23.1&&t<64&&v;
 if(!show){
  if(q.direct){if(v)v.style.opacity='0';q.direct=false;q.cleared=false;film.hidden=false;
   let c=document.getElementById('drop');c?.getContext('2d').clearRect(0,0,c.width,c.height)}
  return false
 }
 const d=gateView,base=q.cacheTall?1100:1280;
 if(!q.direct||v.style.opacity!=='1'){v.style.opacity='1';film.hidden=true;q.direct=true}
 const f=100/d.w,h=100/d.h;
 v.style.width=base*f+'%';v.style.height=720*h+'%';
 v.style.left=((1280-base)*.5-d.left)*f+'%';v.style.top=-d.top*h+'%';
 if(t<25.78){film.hidden=false;return false}
 film.hidden=true;
 const c=document.getElementById('drop'),ink=c.getContext('2d'),prev=g;
 let key='';
 if(t>=34.4&&t<53.1){
  let r=t<(frameBase)?t-17.31:t-18.055;
  let ix=speechLines.findIndex(m=>r>=m[0]&&r<m[1]);
  if(ix>=0){
   const [a,b,cmd]=speechLines[ix];
   key=ix+'/'+(r<a+.08||r>b-.08||cmd&&r<a+.5?Math.floor(30*r):cmd?Math.floor(18*r/PI):0)
  }
 }
 if(t>=44.52&&t<=46.32||t>=59.3&&t<61.41)key='k'+Math.floor(t*30);
 key+='/'+c.width+'/'+c.height;
 if(q.cleared&&q.text===key)return true;q.text=key;
 if(q.hadText||!q.cleared){ink.clearRect(0,0,c.width,c.height);q.cleared=true}
 q.hadText=(t>=34.4&&t<=53.1)||(t>59.3&&t<61.41);
 if(q.hadText){
  g=ink;g.save();g.scale(c.width/d.w,c.height/d.h);g.translate(-d.left,-d.top);
  try{cinemaTitles(t)}finally{g.restore();g=prev}
 }
 return true
}
function performanceSample(ms,t,clean){
 const q=paced;
 if(q.weak||q.failed||!clean||t<23.65||t>60.15||!render3.setSize)return;
 if(ms<1)return;
 if(q.cool>0){q.cool--;return}
 q.measure.push(ms);
 if(q.measure.length<14)return;
 let avg=q.measure.reduce((a,b)=>a+b,0)/q.measure.length;
 q.measure.length=0;
 if(avg>24&&!q.resized){
  const w=render3.domElement.width;
  render3.setSize(w>=1100?960:768,w>=1100?540:432);q.resized=true;q.cool=10
 }else if(avg>37&&q.resized){
  q.weak=true;cv=document.createElement('canvas');cv.width=W;cv.height=H;g=cv.getContext('2d',{alpha:true,willReadFrequently:true});ensureMovie()
 }
}
function warmDrape(current){
 const active=g;
 // Keep the offscreen transition ready without touching the visible stage or advancing time.
 try{
  compose(60.45);lastWorld();
  render3.render(clothSet,foldCam);
  beneath(false)
 }finally{g=active;compose(current)}
}
function rehearse(t){
 const q=paced;
 if(q.weak){if(t>7.4&&t<64)ensureMovie();return}
 if(!render3.render||q.armed||document.hidden||t<0||t>21.5)return;
 if(!render3.compileAsync)return;
 q.armed=true;
 const next=()=>new Promise(r=>requestAnimationFrame(r));
 (async()=>{
  // Each compile starts between story frames. No draw below is copied into the visible film.
  lens(2.3);wind(2.3);crossBird(2.3);updateFlock(2.3);
  await render3.compileAsync(plaza,camera);await next();
  if(q.phase>20)return;
  await render3.compileAsync(actors,camera);await next();
  if(q.phase>20)return;
  await render3.compileAsync(field,camera);await next();
  if(q.phase>20)return;
  await render3.compileAsync(clothSet,foldCam);await next();
  if(q.phase>20)return;
  lens(2.35);mirrorPort(2.35);render3.render(plaza,camera);
  await next();if(q.phase>20)return;
  pose(lez,20.1,{show:1});pose(hero,21.24,{});render3.render(actors,camera);
  await next();if(q.phase>20)return;
  previewLeaf();await next();if(q.phase>20)return;
  flightSet(6.42);await next();if(q.phase>20)return;
  render3.render(clothSet,foldCam);await next();if(q.phase>20)return;
  warmDrape(q.phase)
 })().catch(()=>{ /* Dependencies are also compiled lazily by the renderer. */ })
}










;
'use strict';
const frameBase=46.68,finish=73.77;
async function prep(t){
 if(t<14.4)await firstLight;
 // The second painting is first visible at 13.44s. Do not block the first scene on its download.
 if(t>3&&t<13.44&&!books.sea)graphic('sea').catch(()=>{});
 if(t>=13.44&&t<25.79)await graphic('sea');
 if(t>=11&&t<25.79||paced.weak&&t>=23.1&&t<64)await stillPort();
 if(!paced.weak&&t>=44.9&&t<frameBase)previewLeaf()
}
function leafGate(t){
 let p=s(27.9,28.45,t),q=s(28.61,29.39,t);if(!p)return;
 wrap(lerp(615,640,q),lerp(345,360,q),-.54*(1-q),p*(1+6.95*q));
 g.shadowColor='#faff77';g.shadowBlur=29;
 let m=new Path2D('M 0 -176 Q 236 -33 0 176 Q -223 8 0 -176 Z');g.fillStyle='#dcfe94';g.fill(m);g.shadowBlur=0;g.save();g.clip(m);g.drawImage(journeyStart,-340,-191,680,382);end();g.strokeStyle='#ddf999';g.lineWidth=3;g.stroke(m);end();
}
async function paint(t){
 compose(t);paced.phase=t;if(document.querySelector('main'))rehearse(t);await prep(t);paced.fast=decodeFor(t);if(directPass(t))return;g.lineCap=g.lineJoin='round';g.resetTransform();g.globalAlpha=1;
 if(t<14.4){box(0,0,1280,720,'#200e0b');roman(t)}
 if(t>=13.44&&t<25.78){g.save();g.globalAlpha=s(13.44,14.37,t);woodprint(t-14.32);g.restore()}
 if(t>=25.78&&t<64&&paced.fast){g.drawImage(imgs.port,0,0,W,H)}else{
 if(t>=25.78&&t<frameBase){town(t-24.5);
 if(t>46.18){g.save();g.globalAlpha=s(46.18,46.57,t);life(0);end()}
 }
 if(t>=frameBase&&t<60.28){life(t-frameBase)}
 if(t>=60.28)farewell(t);
 }
 if(t>=23.1&&t<25.78)birdWipe(t);
 cinemaTitles(t);present();
}









;
(()=>{
'use strict';
const $=q=>document.querySelector(q),main=$('main'),sound=$('#track'),vol=$('#volume'),drop=$('#drop'),speed=$('#speed'),ctx=drop.getContext('2d',{willReadFrequently:!!render3.weak});
let density=1;
function size(){
 density=Math.min(devicePixelRatio||1,2,2200/innerWidth,1760/innerHeight);
 drop.width=Math.round(innerWidth*density);drop.height=Math.round(innerHeight*density);
 projectorSize();ctx.lineJoin=ctx.lineCap='round';
}
size();
const chapters={'#town':20.35,'#leaf':43.21,'#save':57.13,'#rush':50.97,'#curtain':60.06,'#stage':64.07,'':0};
let time=chapters[location.hash]||0,anchor=0,last=performance.now(),lastInput=-9000,wheelDelta=0,held=false,didMove=false,dragY=0,dragX=0,paused=false,muted=false,canSound=false,painting=false,override=false,finished=false,frame=0,scheduled=false,first=true,idle=0,preScrub=0;
function visualSound(enabled){
 canSound=enabled;
 vol.classList.toggle('live',enabled);vol.setAttribute('aria-label',enabled?'静音':'打开声音');
}
let starting=false;
function enable(){
 if(muted||finished||time>=finish||starting)return;
 sound.muted=false;
 // Only an explicit seek or a resume after silent playback moves the audio cursor.
 if(Math.abs(sound.currentTime-time)>.045)sound.currentTime=Math.min(time,finish-.01);
 let r=sound.play();
 if(r){
  starting=true;
  r.then(()=>visualSound(true)).catch(e=>{if(e.name!=='AbortError')visualSound(false)}).finally(()=>{starting=false})
 }
}
function sync(t){
 let smoothPlaying=!held&&!paused&&!document.hidden&&performance.now()-lastInput>155&&Math.abs(wheelDelta)<=.001&&t<finish;
 if(held||paused||finished)stopDecode();
 if(!smoothPlaying||muted){if(!sound.paused)sound.pause();return}
 if(canSound&&sound.paused&&(!sound.ended||t<finish-.05))enable();
}
function cue(){if(!scheduled&&!document.hidden){scheduled=true;frame=requestAnimationFrame(advance)}}
const hall=$('#hall');
let ready=false,asked=false,ending=false,entered=false;
function mountGallery(){
 if(asked)return;
 asked=true;
 hall.addEventListener('load',()=>{ready=true;cue()},{once:true});
 hall.src=$('#skip').href
}
async function show(t){
 if(t>=65.66)mountGallery();
 main.classList.toggle('paper',t>=59.99);
 main.classList.toggle('proscenium',t>=64);
 if(render3.weak&&t>=55&&t<64)graphic(heroSheet()).catch(()=>{});
 if(t>=64){
  if(render3.weak)await graphic(heroSheet());
  if(!ending){stopDecode();ending=true}
  ctx.clearRect(0,0,drop.width,drop.height);
  compose(t);ctx.save();ctx.scale(drop.width/innerWidth,drop.height/innerHeight);
  try{finale(ctx,t,innerWidth,innerHeight)}finally{ctx.restore()}
 }else{
  if(ending){ctx.clearRect(0,0,drop.width,drop.height);ending=false;paced.cleared=false}
  await paint(t)
 }
 if(finished&&ready&&!entered){
  main.hidden=true;hall.inert=false;hall.removeAttribute('aria-hidden');hall.focus({preventScroll:true});entered=true;
  // The curtain reveals the live gallery. Reloading after it opens skips the show.
  history.replaceState(null,'','#gallery')
 }else if(!finished&&entered){
  main.hidden=false;hall.inert=true;hall.setAttribute('aria-hidden','true');entered=false;main.focus({preventScroll:true})
 }
}
async function advance(now){
 scheduled=false;if(painting||document.hidden)return;
 const dt=Math.min(.18,Math.max(wheelDelta?.012:0,(now-last)/1000));last=now;
 performanceSample(dt*1000,time,!held&&!paused&&now-lastInput>640);
 if(Math.abs(wheelDelta)>.001){
  let q=wheelDelta*(1-Math.exp(-dt*14));time=Math.max(0,Math.min(finish,time+q));wheelDelta-=q;
  if((time===0&&wheelDelta<0)||(time===finish&&wheelDelta>0)||Math.abs(wheelDelta)<.018)wheelDelta=0
 }else if(!paused&&!held&&now-lastInput>155){
  // While audible, render the position already played. A missed frame never rewinds the soundtrack.
  if(canSound&&!muted&&!sound.paused&&!sound.seeking)time=Math.min(finish,sound.currentTime);
  else if(canSound&&!muted&&sound.ended&&time>finish-.6)time=finish;
  else if(!starting&&(!canSound||muted))time=Math.min(finish,time+dt)
 }
 time=Math.min(finish,Math.max(time,0));
 // Use the pause between the landing and the first keystroke for the catalogue DOM.
 if(time>=65.66&&!asked)mountGallery();
 if(time>72.62&&!ready)time=72.62;
 if(ready&&canSound&&!muted&&sound.ended&&time>=72.62&&now-lastInput>155)time=finish;
 finished=time>=finish;
 if(finished&&!sound.paused)sound.pause();
 if(now-lastInput<440&&Math.abs(preScrub)>.16&&time<60){
  speed.textContent=(preScrub>0?'››  ':'‹‹  ')+Math.floor(time/60)+':'+('0'+Math.floor(time%60)).slice(-2);speed.classList.add('visible')
 }else if(time>1.07&&time<3.15&&lastInput<0){speed.textContent='↓ 加速　↑ 回看';speed.classList.add('visible')}
 else speed.classList.remove('visible');
 sync(time);
 if(first||override||Math.abs(time-anchor)>=(time>22.9&&time<60.29?1/96:1/66)||finished){
  if(first){first=false;enable()}
  override=false;painting=true;anchor=time;
  try{await show(time)}catch(e){console.error(e);$('#failure').hidden=false;sound.pause();return}
  finally{painting=false}
 }
 if(!finished)cue();
}
function scrollByTime(v){
 if(!Number.isFinite(v)||v===0)return;
 if(finished&&v>0)return;
 if(v<0&&wheelDelta>0||v>0&&wheelDelta<0)wheelDelta=0;
 lastInput=performance.now();if(finished)last=lastInput-16;
 preScrub=v;wheelDelta=Math.max(-40,Math.min(40,wheelDelta+v));paused=false;finished=false;override=true;cue()
}
function unlock(){if(!muted&&!canSound&&!finished)enable()}
vol.addEventListener('click',e=>{
 e.stopPropagation();
 if(canSound&&!muted){sound.pause();muted=true;visualSound(false)}else{muted=false;enable()}
});
main.addEventListener('click',e=>{
 if(didMove&&e.detail){e.preventDefault();didMove=false;return}
 unlock()
});
main.addEventListener('pointermove',e=>{

 if(held){
  const dy=dragY-e.clientY,dx=e.clientX-dragX;
  if(Math.hypot(dx,dy)>2||didMove){didMove=true;scrollByTime(Math.abs(dy)>Math.abs(dx)?dy*.027:dx*.024);dragY=e.clientY;dragX=e.clientX}
 }
 if(!held){main.classList.add('controls');clearTimeout(idle);idle=setTimeout(()=>main.classList.remove('controls'),1700)}
});
main.addEventListener('pointerdown',e=>{
 if(e.button!==0||vol.contains(e.target))return;

 didMove=false;held=true;dragY=e.clientY;dragX=e.clientX;
 main.setPointerCapture(e.pointerId);
});
function release(e){
 if(!held)return;held=false;last=performance.now();if(didMove){unlock();lastInput=last}
 cue()
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
main.addEventListener('wheel',e=>{
 if(e.ctrlKey)return;e.preventDefault();let v=(Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX);
 v*=e.deltaMode===1?28:e.deltaMode===2?640:1;
 scrollByTime(Math.sign(v)*Math.min(7.4,Math.abs(v)*.0195))
},{passive:false});
function jumpTo(t){
 time=t;wheelDelta=preScrub=0;override=true;paused=finished=false;last=lastInput=performance.now();
 if(t>0&&t<64&&paced.weak)ensureMovie();
 cue()
}
window.addEventListener('hashchange',()=>{if(location.hash in chapters)jumpTo(chapters[location.hash])});
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','End','Home','PageDown','PageUp'].includes(e.key)){
 e.preventDefault();
 let sign=['ArrowLeft','ArrowUp','PageUp'].includes(e.key)?-1:1;
 if(e.key==='Home'||e.key==='End')jumpTo(e.key==='Home'?0:finish)
 else scrollByTime(sign*(e.key.startsWith('Page')?9:2.9));
 return}
 if(e.key.toLowerCase()==='f'&&!e.repeat){
  if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  else document.documentElement.requestFullscreen?.().catch(()=>{});
  return
 }
 if(e.key.toLowerCase()==='m'){vol.click();return}
 if(e.code==='Space'&&!finished&&e.target!==vol&&e.target!==$('#skip')){e.preventDefault();paused=!paused;last=performance.now();if(!paused)unlock();cue()}
});
window.addEventListener('resize',()=>{size();override=true;cue()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){sound.pause();stopDecode();cancelAnimationFrame(frame);scheduled=false}else{last=performance.now();override=true;cue()}});
window.addEventListener('pagehide',()=>{sound.pause();stopDecode()});
window.addEventListener('pageshow',e=>{if(e.persisted){last=performance.now();override=true;cue()}});
firstLight.then(async()=>{
 // A chapter link skips the opening in which WebGL usually warms up.
 if(time>0&&time<64&&paced.weak)ensureMovie();
 if(time>0)await show(time);else await paint(0);
 if(time>=43&&time<64&&!paced.weak){
  await new Promise(resolve=>requestAnimationFrame(resolve));
  if(time<58)flightSet(6.42);
  await new Promise(resolve=>requestAnimationFrame(resolve));
  warmDrape(time);
 }
 if(!paced.weak&&render3.compileAsync){
  await new Promise(resolve=>requestAnimationFrame(resolve));
  await new Promise(resolve=>requestAnimationFrame(resolve));
 }
 last=performance.now();cue()
}).catch(e=>{console.error(e);$('#failure').hidden=false})
})();













}catch(e){console.error(e);document.getElementById('failure').hidden=false}})()

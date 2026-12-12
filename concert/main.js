import * as T from './three.js';
import {seats,groups,label,risk} from './seats.js';
import {build,check} from './hall.js';
import {party} from './cast.js';
import {journal} from './journal.js';
import {client,logout} from './access.js';
import {software} from './software.js';
const $=id=>document.getElementById(id);
const paths={
 book:'M3 4a2 2 0 0 1 2-2h14a1 1 0 0 1 1 1v18H5a2 2 0 0 1-2-2zM3 19a2 2 0 0 1 2-2h15M8 7h7M8 11h5',
 camera:'M4 6h3l2-3h6l2 3h3q2 0 2 2v11q0 2-2 2H4q-2 0-2-2V8q0-2 2-2M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 map:'M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .45-1 2.2m0 3v.1',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.1',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 fit:'M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4M7 8h10v8H7z',
 layers:'m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',reset:'M3 4v6h6M3.5 10a9 9 0 1 1 2 8',
 eye:'M2 12q10-15 20 0-10 15-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 sight:'M2 12q10-14 20 0-10 14-20 0zM9 12l2 2 4-4',
 height:'M6 21V3m-3 3 3-3 3 3M3 18l3 3 3-3M20 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 21v-5a5 5 0 0 1 10 0v5',
 seat:'M5 11V6q0-3 3-3h8q3 0 3 3v5M7 14v-1a2.5 2.5 0 0 0-5 0v3q0 3 3 3h14q3 0 3-3v-3a2.5 2.5 0 0 0-5 0v1zM5 19v2m14-2v2',
 x:'M6 6l12 12M6 18 18 6'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const canvas=$('view'),scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.085,240),V=T.Vector3;
scene.background=new T.Color(0x201c21);
let render,renderer;
try{
 if(canvas.getContext('webgl2',{antialias:true,alpha:false})){
 renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 render=(scene,cam)=>renderer.render(scene,cam)
 }
}catch{}
if(!render)render=software(canvas);
const {roof,chairs,top:balcony}=build(scene);
const {min,max,cos,sin,PI,atan2,hypot,abs}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(x,y,t)=>x+(y-x)*t;
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
let W,H,aspect,sel=seats.find(s=>s.key==='1-C-2-14'),eye=1.2,analysis,showZones=true;
const start=.32;
let zoom=start,goal=start,yaw=0,pitch=0,targetYaw=0,targetPitch=0,frame=0,now=0,lastMode=null,points=[],inSeat=false;
let toastTimer;
function say(str){$('toast').textContent=str;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',1900)}
function refresh(){
 analysis=check(sel,eye);
 let hit=analysis.list.length>0;
 $('result').textContent=(hit?analysis.list[0]+' 가림 예상':risk(sel)?'안전바 주의':'난간 가림 낮음')+' · 기둥 미확인';
 $('status').classList.toggle('warn',hit||risk(sel));
 $('eyeText').textContent='눈높이 '+Math.round(eye*100)+'cm';
}
function options(id,items,v,post){
 $(id).replaceChildren(...items.map(x=>new Option(typeof x==='string'&&x.startsWith('휠')?x:x+post,x)));
 $(id).value=v
}
let photo=false,first=true;
const cast=party(scene,sel,update,say);
let records;
function choose(s,mode='move'){
 const i=cast.find(sel),j=cast.find(s);
 if(j<0){
  if(mode==='append'||mode==='pick'&&!first)cast.add(s);
  else cast.list[i].seat=s
 }
 first=false;select(s)
}
function showPeople(){
 const bar=$('members');bar.replaceChildren();
 cast.list.forEach((p,i)=>{
  const chip=document.createElement('div'),button=document.createElement('button');
  chip.className='member'+(p.seat===sel?' chosen':'');
  button.textContent=p.name+' '+(p.seat.w?p.seat.n:p.seat.n+'번');
  button.title=p.name+' · '+label(p.seat);
  button.setAttribute('aria-pressed',p.seat===sel);
  button.onclick=()=>{first=false; select(p.seat);targetYaw=targetPitch=0;if(!photo&&goal<.9) setZoom(p.seat.z>14||abs(p.seat.x)>9?0:start,true)};
  chip.append(button);
  if(cast.list.length>1){
   const remove=document.createElement('button');
   remove.className='remove';remove.innerHTML=icon('x');remove.setAttribute('aria-label',p.name+' 좌석 빼기');
   remove.onclick=()=>{cast.remove(i);select(p.seat===sel?cast.list[Math.max(0,i-1)].seat:sel)};
   chip.append(remove)
  }
  bar.append(chip)
 });
 const chip=bar.querySelector('.chosen');if(chip)bar.scrollLeft=chip.offsetLeft-bar.offsetLeft-(bar.clientWidth-chip.offsetWidth)/2;
 $('add').title='가까운 빈 좌석에 일행 추가';
}
$('add').onclick=()=>{
 let next=seats.filter(p=>cast.find(p)<0&&p.f===sel.f&&p.g===sel.g&&p.w===sel.w).sort((a,b)=>{
   let score=p=>abs(p.r-sel.r)*50+hypot(p.x-sel.x,p.z-sel.z)+(p.n<sel.n?.04:0);
   return score(a)-score(b)
 })[0]||seats.find(p=>cast.find(p)<0);
 if(!next)return say('더 추가할 좌석이 없습니다.');
 choose(next,'append');if(!photo&&goal<.9&&sel.z>14)setZoom(0,true);
};
function cameraMode(enabled){
 photo=enabled;targetYaw=yaw=targetPitch=pitch=0;
 $('photo').setAttribute('aria-pressed',photo);
 $('photo').innerHTML=icon(photo?'fit':'camera')+(photo?'돌아가기':'모아보기');
 update()
}
$('photo').onclick=()=>cameraMode(!photo);
function select(s){
 sel=s;
 options('floor',[1,2],s.f,'층');
 options('zone',['A','B','C','D','E','L','R','LP','P','RP'].filter(g=>groups[s.f+g]),s.g,'구역');
 options('row',Object.keys(groups[s.f+s.g]),s.r,'열');
 options('num',groups[s.f+s.g][s.r].map(p=>p.n),s.n,'번');
 $('tag').querySelector('strong').textContent=cast.list[cast.find(s)].name+' · '+label(s);
 showPeople();records?.badge();
 refresh();update()
}
for(let id of ['floor','zone','row','num'])$(id).onchange=()=>{
 let f=+$('floor').value,g=$('zone').value;
 if(!groups[f+g])g='C';
 let rows=groups[f+g],line=rows[$('row').value]||Object.values(rows)[0];
 let s=line.find(p=>p.n==$('num').value)||line[Math.floor(line.length/2)];
 choose(s);targetYaw=targetPitch=0;
 if(goal<.8&&(s.z>14||W/H<.95&&abs(s.x)>8))goal=0;
 else if(goal<.8&&(s.g==='L'||s.g==='R'))goal=.19;
 else if(goal<.8&&s.z<17)goal=start
};
function setZoom(z,center=false){if(photo)cameraMode(false);goal=clamp(z);if(center||goal===0){targetYaw=targetPitch=0}update()}
$('go').onclick=()=>setZoom(!photo&&goal>.91?start:1,true);
$('far').onclick=()=>setZoom(0,true);
$('plus').onclick=()=>setZoom(goal+.115);
$('minus').onclick=()=>setZoom(goal-.115);
$('reset').onclick=()=>setZoom(start,true);
$('areas').onclick=()=>{showZones=!showZones;$('areas').setAttribute('aria-pressed',showZones);update()};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say('이 브라우저에서는 전체 화면을 지원하지 않습니다.')}};
const tags=[];
for(let k in groups){
 let pool=Object.values(groups[k]).flat(),s=pool[Math.floor(pool.length*.5)],g=s.g;
 let center=groups[k][({ '1LP':5,'1RP':5,'1P':4,'1C':11,'1B':5,'1D':5,'1A':7,'1E':7,'1L':4,'1R':4,'2L':1,'2R':1 })[k]||3];
 s=center[Math.floor(center.length/2)];
 if(k==='2L'||k==='2R')s=center.find(p=>p.n===(k==='2L'?5:30));
 let el=document.createElement('button');el.className='zone';el.textContent=g;el.title=s.f+'층 '+g+'구역';el.setAttribute('aria-label',el.title);
 el.onclick=()=>{choose(s);setZoom(.59,true)};
 $('markers').append(el);tags.push({el,s})
}
const v=new V();
function screen(s,h){
 v.set(s.x,s.y+h,s.z).project(cam);
 return [(v.x+1)*W*.5,(1-v.y)*H*.5,v.z]
}
function position(el,x,y,show){
 el.style.display=show?'flex':'none';
 if(show){el.style.left=x+'px';el.style.top=y+'px'}
}
function draw(active){
 const small=aspect<.88;
 const k=smooth(zoom/start),t=clamp((zoom-start)/(1-start)),q=smooth(t),u=smooth((t-.13)/.78);
 let focus=atan2(sel.x,sel.z-1.45);
 let startHeight=small?29.45:22.9, startDepth=small?34:36.8;
 const pad=document.querySelector('.dock').offsetHeight+(W<=690?20:35);
 let farDist=max(63/max(.48,1-pad/H),55/aspect);
 let pos=new V(0,mix(farDist*.937,startHeight,k),mix(13+farDist*.346,startDepth,k));
 let aim=new V(0,mix(11,small?5.2:4.95,k),mix(13,small?5:5.4,k));
 let seat=new V(sel.x,sel.y+eye,sel.z);
 let yawSeat=focus*smooth(t*1.47);
 if(t>0){
  let m=1-(1-t)**1.68;
  let rad=startDepth*(1-m),lift=(startHeight-seat.y)*(1-m);
  let angle=yawSeat*(1-(1-t)**3);
  pos.set(sel.x*m+sin(angle)*rad,seat.y+lift,sel.z*m+cos(angle)*rad);
  pos.x=clamp(pos.x,-21.8,21.8);
  if(sel.g==='P'){
    let w=smooth(t/.71);
    pos.set(mix(0,sel.x,m)+sin(w*PI)*(sel.x<0?-1:1)*10,seat.y+lift+3.4*sin(PI*w),mix(startDepth,sel.z,w)-sin(w*PI)*2.2);
  }
  if(sel.g==='LP'||sel.g==='RP'){
   let dir=sel.x<0?-1:1;
   pos.x=dir*mix(0,abs(sel.x)+2.5*(1-t),smooth(t/.55));
   pos.z=mix(startDepth,sel.z,smooth(t/.71));
   pos.y+=3.75*sin(PI*t)
  }
  pos.z=clamp(pos.z,-16.15,35.24+1.56*(1-smooth(t*8)));
  if(sel.f===1&&sel.z>23&&sel.y<6&&t>.33&&t<.98){
   let n=smooth((t-.33)/.27);
   pos.z=mix(pos.z,sel.z+.46*(1-t),n);
  }
  let mid=sin(t*PI)**2;
  aim.set(mix(0,sel.x,mid*.61),mix(small?5.2:4.95,1.22,q)+sel.y*mid*.41,mix(small?5:5.4,1.45,q)+sel.z*mid*.41);
 }
 let vec=pos.clone().sub(aim),radius=vec.length();
 let a=atan2(vec.x,vec.z),angle=atan2(vec.y,hypot(vec.x,vec.z));
 let orbit=(1-smooth((zoom-.47)/.4));
 a+=yaw*orbit;angle=clamp(angle+pitch*orbit,mix(-1.4,.085,orbit),-.001+PI/2);
 pos.set(sin(a)*cos(angle),sin(angle),cos(a)*cos(angle)).multiplyScalar(radius).add(aim);
 // Keep the camera inside the hall as it descends below the roof.
 const inward=smooth((27-pos.y)/7.1);
 let maxX=pos.z<0?21.65+pos.z*.633:21.78-max(0,pos.z-13)*.195;
 pos.x=mix(pos.x,clamp(pos.x,-maxX,maxX),inward);
 pos.z=mix(pos.z,clamp(pos.z,-14.86,35.17),inward);
 if(inward>0){let off=pos.clone().sub(aim);a=atan2(off.x,off.z);angle=atan2(off.y,hypot(off.x,off.z))}
 if(zoom===1){
  pos.copy(seat);a=focus;angle=atan2(seat.y-1.22,hypot(seat.x,seat.z-1.45));
 }
 cam.position.copy(pos);
 let hAngle=a+yaw*(1-orbit),vAngle=clamp(angle+pitch*(1-orbit),-1.44,1.52);
 cam.lookAt(pos.x-sin(hAngle)*cos(vAngle),pos.y-sin(vAngle),pos.z-cos(hAngle)*cos(vAngle));
 cam.fov=mix(mix(56,small?65:51,k),small?84:59,q);
 cam.updateProjectionMatrix();cam.projectionMatrix.elements[9]=-mix(clamp(pad/H-.03,.125,.42),small?.115:clamp((670-H)*.00058,0,.28),k)*(1-q)-q*(small?.19:.09);
 if(photo){
  const side=new V(cos(sel.a),0,sin(sel.a)),front=new V(sin(sel.a),0,-cos(sel.a));
  const delta=s=>new V(s.x-sel.x,0,s.z-sel.z);
  let nearby=cast.list.filter(p=>p.seat.f===sel.f&&p.seat.g===sel.g&&p.seat.r===sel.r&&delta(p.seat).length()<3.4);
  const offsets=nearby.map(p=>delta(p.seat).dot(side)),left=min(...offsets),right=max(...offsets);
  let half=(right-left)/2,center=new V(sel.x,sel.y+.916,sel.z).addScaledVector(side,(left+right)/2);
  let dist=max(1.33,(half+.388)/(aspect*.35));
  let elevation=clamp(.31+pitch,.11,1.23),turn=yaw;
  cam.position.copy(center).addScaledVector(front,cos(turn)*cos(elevation)*dist).addScaledVector(side,sin(turn)*cos(elevation)*dist);
  cam.position.y+=sin(elevation)*dist;
  cam.lookAt(center);cam.fov=41;cam.updateProjectionMatrix();cam.projectionMatrix.elements[9]=-(small?.12:.075)
 }
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld();
 roof.visible=cam.position.y<13.85&&(zoom>.53||photo);
 const under=!photo&&sel.f===1&&(sel.z>21||abs(sel.x)>13)&&zoom>.45&&cam.position.y>6.01;
 balcony.visible=!under;chairs.count=under?1538:2036;
 cast.pose(sel,zoom,under,photo,cam);
 render(scene,cam,W,H,active);
 $('scene').classList.toggle('over',zoom<.15);
 let [x,y,d]=screen(sel,1.48),cut=H-document.querySelector('.dock').offsetHeight-(W<=690?12:25);
 let good=!photo&&zoom<.815&&d<1&&d>-1&&y>72&&y<cut&&x>6&&x<W-6;
 $('tag').style.setProperty('--offset',(clamp(x,96,W-96)-x)+'px');
 position($('tag'),x,y,good);if(good)$('tag').style.display='block';
 const occupied=[];
 for(let {el,s} of tags){
 let [X,Y,Z]=screen(s,1.24);
 let show=!photo&&showZones&&zoom<.57&&Z>0&&Z<1&&X>22&&X<W-22&&Y>24&&Y<cut-16&&
 !(s.g===sel.g&&s.f===sel.f)&&!(s.f===2&&zoom>.20)&&!(X<W*.5&&X<167&&Y<78)&&!(X>W-79&&abs(Y-H*.5)<133&&!(W<=690&&zoom<.15))&&
 !(good&&abs(X-x)<113&&abs(Y-y+43)<60)&&!occupied.some(([x,y])=>abs(x-X)<47&&abs(y-Y)<36);
 position(el,X,Y,show);
 if(show){occupied.push([X,Y]);el.textContent=zoom<.2?s.f+'F '+s.g:s.g}
 }
 if(lastMode!==(!photo&&goal>.91)){
 lastMode=!photo&&goal>.91;$('go').innerHTML=lastMode?icon('fit')+'공연장 보기':icon('eye')+'좌석에서 보기'
 }
 $('areas').style.display=photo||zoom>.64?'none':'flex';
 points=[];
 if(photo){for(const {seat:s} of cast.list){let [x,y,z]=screen(s,1);if(z>0&&z<1)points.push([x,y,s,z])}}else if(zoom<.98)for(let s of seats){
 if(under&&s.f===2)continue;
 let [a,b,c]=screen(s,s.w?.1:.8);
 if(a>=0&&a<=W&&b>=0&&b<=H&&c>0&&c<1)points.push([a,b,s,c])
 }
 $('loading').style.display='none'
}
function update(){if(!frame){now=performance.now();frame=requestAnimationFrame(tick)}}
function tick(ts){
 frame=0;
 let dt=clamp((ts-now||16),10,renderer?52:142);now=ts;
 let speed=matchMedia('(prefers-reduced-motion: reduce)').matches?1:1-Math.exp(-dt/155);
 zoom=mix(zoom,goal,speed);yaw=mix(yaw,targetYaw,min(speed*2.8,1));pitch=mix(pitch,targetPitch,min(speed*2.8,1));
 const active=abs(zoom-goal)+abs(yaw-targetYaw)+abs(pitch-targetPitch)>.001;
 if(!active){zoom=goal;yaw=targetYaw;pitch=targetPitch}
 draw(active);if(active)frame=requestAnimationFrame(tick)
}
function size(){
 W=canvas.clientWidth;H=canvas.clientHeight;aspect=cam.aspect=W/H;
 if(renderer)renderer.setSize(W,H,false);update()
}
new ResizeObserver(size).observe(canvas);size();select(sel);
function pick(e){
 let {left,top}=canvas.getBoundingClientRect(),x=e.clientX-left,y=e.clientY-top;
 let best=photo?85:e.pointerType==='touch'?24:12,s=null;
 for(let [u,v,p,z] of points){
  let d=hypot(x-u,y-v);
  if(d<best){best=d;s=p}
 }
 return s
}
const fingers=new Map();
let initial,drag=false,span=0;
function distance(){let [a,b]=[...fingers.values()];return hypot(a.x-b.x,a.y-b.y)}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);$('hover').style.display='none';
 initial={x:e.clientX,y:e.clientY};fingers.set(e.pointerId,initial);drag=e.button===2||fingers.size>1;
 if(fingers.size===2)span=distance()
};
canvas.onpointermove=e=>{
 let old=fingers.get(e.pointerId),x=e.clientX,y=e.clientY;
 if(!old){
  if(e.pointerType!=='mouse')return;
  let s=pick(e);canvas.style.cursor=s?'pointer':'grab';
  let h=$('hover');h.style.display=s?'block':'none';
  if(s){h.textContent=label(s);h.style.left=clamp(x,94,W-94)+'px';h.style.top=max(36,y-canvas.getBoundingClientRect().top-17)+'px'}
  return
 }
 fingers.set(e.pointerId,{x,y});
 if(fingers.size===2){
 let next=distance();setZoom(goal+Math.log(max(1,next)/max(1,span))*.49);span=next;drag=true;return
 }
 if(hypot(x-initial.x,y-initial.y)>4)drag=true;
 if(drag){
  canvas.style.cursor='grabbing';
  targetYaw+=(x-old.x)*(goal>.74?.0042:-.0049);
  targetPitch=clamp(targetPitch+(y-old.y)*(goal>.74?-.0038:.004),goal>.74?-1.17:-.45,goal>.74?1.15:.86);update()
 }
};
canvas.onpointerup=e=>{
 fingers.delete(e.pointerId);canvas.style.cursor='grab';
 if(!drag&&e.button===0){let s=pick(e);if(s){choose(s,'pick');if(!photo&&goal>.6)setZoom(.53,true);else if(!photo&&W/H<.95&&abs(s.x)>8)setZoom(0,true)}}
};
canvas.onpointercancel=e=>{drag=true;fingers.delete(e.pointerId)};
canvas.onpointerleave=()=>$('hover').style.display='none';
canvas.addEventListener('wheel',e=>{e.preventDefault();$('hover').style.display='none';setZoom(goal-clamp(e.deltaY*(e.ctrlKey?.006:e.deltaMode?.025:.00085),-.175,.175))},{passive:false});
canvas.onkeydown=e=>{
 let key=e.key;
 if(key==='+'||key==='=')$('plus').click();
 else if(key==='-')$('minus').click();
 else if(key==='Home')$('reset').click();
 else if(key==='Enter')$('go').click();
 else if(key.startsWith('Arrow')){targetYaw+=(key==='ArrowLeft'?1:key==='ArrowRight'?-1:0)*.09;targetPitch+=(key==='ArrowUp'?-1:key==='ArrowDown'?1:0)*.07;update()}
 else return;e.preventDefault()
};
const modal=$('modal');
function dialog(title,html,type=''){
 $('title').textContent=title;modal.className=type;$('body').innerHTML=html;
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
$('close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal&&e.target.getBoundingClientRect().left>e.clientX||e.target===modal&&e.target.getBoundingClientRect().right<e.clientX||e.target===modal&&(e.clientY<modal.getBoundingClientRect().top||e.clientY>modal.getBoundingClientRect().bottom))modal.close()});
const source='<small>참고 자료 · <a target="_blank" rel="noopener" href="https://www.bucheonphil.or.kr/front/M0000063/content/view.do">부천시립예술단 좌석배치도</a> · <a target="_blank" rel="noopener" href="https://partner.lotteconcerthall.com/Down/Board/202604/202604/2026_%EB%8C%80%EA%B4%80%EA%B7%9C%EC%95%BD_251217_1.pdf#page=30">롯데콘서트홀 대관규약 30~31쪽</a> · <a target="_blank" rel="noopener" href="https://nol.yanolja.com/ticket/products/24011176">공연 예매 시 안전바 안내</a></small>';
$('helpBtn').onclick=()=>dialog('3D 좌석뷰 이용 안내',
 '<p><strong>좌석 선택</strong><br>의자를 클릭하거나 탭하세요. 하단에서 층·구역·열·번호를 차례로 고르거나 좌석 배치도에서 찾을 수도 있습니다.</p>'+
 '<p><strong>일행</strong><br>첫 좌석을 정한 뒤 빈 의자를 더 누르거나 일행 추가로 옆자리를 채우세요. 이름을 누르면 그 자리로 이동합니다. 하단의 좌석번호로 현재 일행의 자리를 옮길 수 있습니다. 모아보기에서는 같은 열의 가까운 일행을 정면에서 봅니다.</p>'+
 '<p><strong>관람 기록</strong><br>기록하기에서 현재 좌석에 날짜, 공연명, 메모를 남기세요. 두 계정이 함께 보는 기록입니다.</p>'+
 '<p><strong>시점 이동</strong><br>마우스 오른쪽 버튼을 누른 채 끌거나 손가락 하나로 드래그하세요. 객석에서는 고개를 돌려 주변을 볼 수 있습니다.</p>'+
 '<p><strong>확대와 축소</strong><br>휠을 위로 돌리거나 두 손가락을 벌리면 선택한 좌석에 가까워집니다. 끝까지 축소하면 1층과 2층이 함께 보입니다.</p>'+
 '<p><strong>시야 확인</strong><br>하단의 가림 안내를 누르면 무대에서 가려질 수 있는 위치가 표시됩니다. 앉은 눈높이도 조절할 수 있습니다.</p>'+
 '<small>공개 자료로 재구성한 비공식 모델입니다. 좌석 간격과 높이, 난간 위치, 시야는 추정값입니다. 배치도에서 식별하기 어려운 일부 번호는 인접 좌석과 대칭 구조를 기준으로 추정했습니다. 휠체어 공간의 번호는 이 페이지에서 구분하기 위한 표기입니다.</small>'+source);
function heightControl(){
 return '<p><strong>앉은 눈높이 <output id="cm">'+Math.round(100*eye)+'cm</output></strong></p><input type="range" id="eye" aria-label="좌석 바닥에서 눈까지 높이" min="95" max="140" step="1" value="'+Math.round(eye*100)+'">'
}
function attachHeight(){
 $('eye').oninput=e=>{
  eye=e.target.value/100;$('cm').textContent=e.target.value+'cm';refresh();update();
  if($('grid'))diagram()
 }
}
$('heightBtn').onclick=()=>{
 dialog('눈높이 조절',heightControl()+'<p>좌석이 놓인 바닥에서 눈까지의 높이입니다. 기본값은 120cm입니다.</p><button id="see" class="primary">이 높이에서 보기</button>');attachHeight();
 $('see').onclick=()=>{modal.close();setZoom(1,true)}
};
function diagram(){
 let points=analysis.points;
 let count=points.filter(p=>p.hit).length;
 $('grid').innerHTML=points.map(p=>'<i class="'+(p.hit?'hit':'')+'" title="'+(p.hit||'통과')+'"></i>').join('');
 $('desc').innerHTML=count?'<strong>'+count+'곳에서 '+analysis.list.join('·')+' 가림 예상</strong>':'표본 44곳에서 난간이나 벽에 걸린 지점이 없습니다.';
}
$('status').onclick=()=>{
 dialog('예상 시야 · '+label(sel),
 '<div class="stageCheck"><div>오르간 쪽</div><div id="grid"></div><div>무대 앞쪽</div></div><p id="desc"></p>'+
 (risk(sel)?'<p><strong>안전바 주의</strong> 이 위치에서는 자세에 따라 안전바가 무대와 겹칠 수 있습니다.</p>':'')+
 heightControl()+
 '<p><strong>기둥 가림은 미확인입니다.</strong> 객석 기둥의 정확한 위치와 굵기를 확인할 수 없어 계산에서 제외했습니다. 난간을 받치는 가는 지주는 포함했습니다.</p>'+
 '<small>배치도와 같은 방향에서 본 무대입니다. 연주자 높이의 표본 44곳 중 난간·지주·일부 벽에 시선이 걸리는 곳을 붉게 표시합니다. 추정 모델이며 앞사람, 임시 장비, 공연별 무대 구성은 반영하지 않습니다.</small>'+source);
 attachHeight();diagram()
};
$('mapBtn').onclick=()=>{
 dialog('좌석 배치도','<div class="tabs"><button id="lower">1층</button><button id="upper">2층</button><button id="mapOut" aria-label="배치도 축소">'+icon('minus')+'</button><button id="mapIn" aria-label="배치도 확대">'+icon('plus')+'</button></div><canvas id="mapCanvas" aria-label="좌석 위치 선택"></canvas><div id="mapCaption"></div><div class="legend">청록색은 관람 기록이 있는 좌석입니다.</div><button class="primary" id="mapChoose">'+icon('seat')+'이 좌석 선택</button>','map');
 let f=sel.f,s=sel,canvas=$('mapCanvas'),ctx=canvas.getContext('2d'),scale=1,ox=0,oy=0,px,py,k,w,h;
 function paint(){
  w=canvas.clientWidth;h=canvas.clientHeight;let dpr=2;
  canvas.width=w*dpr;canvas.height=h*dpr;
  ctx.scale(dpr,dpr);
  k=min(w/704,h/886)*scale;
  ox=clamp(ox,-342*k,342*k);oy=clamp(oy,-416*k,416*k);
  px=w/2-353*k+ox;py=h/2-480*k+oy;
  ctx.translate(px,py);ctx.scale(k,k);
  ctx.fillStyle='#f2e1ce';ctx.beginPath();ctx.moveTo(211,237);ctx.lineTo(495,237);ctx.lineTo(527,440);ctx.quadraticCurveTo(353,495,179,440);ctx.fill();
  ctx.fillStyle='#7c5642';ctx.textAlign='center';ctx.font='bold 24px sans-serif';ctx.fillText('무대',353,354);
  let current=seats.filter(p=>p.f===f);
  for(let p of current){
   ctx.fillStyle=cast.find(p)>=0?'#d02244':records?.has(p)?'#008678':p.w?'#417685':p.g===s.g&&f===s.f?'#9e1e3c':'#ad9688';
   ctx.beginPath();ctx.arc(p.u,p.v,p.w?5.6:3.55,0,2*PI);ctx.fill();
   if(k>=2.25){ctx.fillStyle='#fff';ctx.font='4px sans-serif';ctx.fillText(p.n,p.u,p.v+1.4)}
  }
  ctx.font='bold 18px sans-serif';ctx.fillStyle='#43262d';
  let names=f===1?[['P',353,82],['LP',64,239],['RP',642,239],['L',36,418],['R',670,418],['A',165,521],['B',236,489],['C',353,490],['D',470,489],['E',541,521]]:[['L',75,317],['R',631,317],['A',143,723],['B',222,770],['C',353,770],['D',484,770],['E',563,723]];
  for(let [name,x,y] of names)ctx.fillText(name,x,y);
  if(s.f===f){
   ctx.beginPath();ctx.arc(s.u,s.v,max(5,8/k),0,2*PI);ctx.fillStyle='#ed2544';ctx.fill();ctx.lineWidth=2/k;ctx.strokeStyle='white';ctx.stroke()
  }
  $('lower').className=f===1?'active':'';$('upper').className=f===2?'active':'';
  $('mapCaption').textContent=s.f===f?label(s)+(records?.has(s)?' · 관람 기록 있음':''):'원하는 좌석을 눌러 주세요';
  $('mapChoose').disabled=s.f!==f
 }
 function zoomMap(step,x=w/2,y=h/2){
  let old=scale;scale=clamp(old*step,1,6);
  ox=(ox-x+w/2)*scale/old+x-w/2;oy=(oy-y+h/2)*scale/old+y-h/2;
  if(scale===1)ox=oy=0;paint()
 }
 $('mapIn').onclick=()=>zoomMap(1.6);$('mapOut').onclick=()=>zoomMap(1/1.6);
 $('lower').onclick=$('upper').onclick=e=>{f=e.target.id==='lower'?1:2;scale=1;ox=oy=0;paint()};
 canvas.onwheel=e=>{e.preventDefault();zoomMap(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY)};
 let moves=new Map,travel=0;
 const dst=()=>{let [a,b]=[...moves.values()];return hypot(a.x-b.x,a.y-b.y)};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);moves.set(e.pointerId,{x:e.offsetX,y:e.offsetY});travel=moves.size===1?0:100};
 canvas.onpointermove=e=>{
  let pt=moves.get(e.pointerId);if(!pt)return;
  let x=e.offsetX,y=e.offsetY,dx=x-pt.x,dy=y-pt.y;
  travel+=hypot(dx,dy);
  let prev=moves.size===2?dst():0;pt.x=x;pt.y=y;
  if(prev)zoomMap(dst()/prev,x,y);
  else if(travel>5&&scale>1){ox+=dx;oy+=dy;paint()}
 };
 canvas.onpointercancel=e=>moves.delete(e.pointerId);
 canvas.onpointerup=e=>{
  moves.delete(e.pointerId);if(travel>6)return;
  let d=18;
  for(let p of seats){
   if(p.f!==f)continue;
   let dist=hypot(p.u*k+px-e.offsetX,p.v*k+py-e.offsetY);
   if(dist<d){s=p;d=dist}
  }paint()
 };
 $('mapChoose').onclick=()=>{choose(s,"pick");modal.close();setZoom(s.z>14||W/H<.95&&abs(s.x)>8?0:start,true)};
 let observer=new ResizeObserver(paint);observer.observe(canvas);
 modal.addEventListener('close',()=>observer.disconnect(),{once:true});paint()
}

records=journal({client,logout,dialog,modal,say,current:()=>sel,openSeat:s=>{choose(s);setZoom(s.z>14||abs(s.x)>9?0:start,true)}});
records.badge();

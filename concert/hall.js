import * as T from './three.js';
import {seats,rows,groups,sx,sz,risk} from './seats.js';
const PI=Math.PI,{cos,sin,abs,sqrt}=Math, V=T.Vector3;
let seed=4812;
const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
const cache=new Map;
function color(c,m=1){
 if(typeof c==='object')return c.clone().multiplyScalar(m);
 let key=c*1000+Math.round(m*100);
 if(!cache.has(key))cache.set(key,new T.Color(c).multiplyScalar(m));return cache.get(key)
}
class Batch{
 p=[];c=[];ix=[];
 quad(A,B,C,D,c,m=1){
 let i=this.p.length/3;this.p.push(...A,...B,...C,...D);
 for(let j=0;j<4;j++){const a=Array.isArray(c)?c[j]:c,co=color(a,m);this.c.push(co.r,co.g,co.b)}
 this.ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 geo(){
 let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.ix);return g
 }
}
let b;
function box(x,y,z,w,h,d,c,a=0){
 const u=cos(a)*w/2,v=sin(a)*w/2,l=-sin(a)*d/2,k=cos(a)*d/2;
 let f=y-h/2,t=y+h/2;
 let A=[x-u-l,f,z-v-k],B=[x+u-l,f,z+v-k],C=[x+u+l,f,z+v+k],D=[x-u+l,f,z-v+k],E=[A[0],t,A[2]],F=[B[0],t,B[2]],G=[C[0],t,C[2]],H=[D[0],t,D[2]];
 b.quad(E,F,G,H,c,1.24);b.quad(A,B,C,D,c,.36);
 b.quad(A,E,F,B,c,.78);b.quad(B,F,G,C,c,.56);b.quad(C,G,H,D,c,.94);b.quad(D,H,E,A,c,.66)
}
function beam(x,z,X,Z,y,h,d,c){
 box((x+X)/2,y,(z+Z)/2,Math.hypot(X-x,Z-z)+.006,h,d,c,Math.atan2(Z-z,X-x))
}
function disk(x,y,z,r,t,c,n=24){
 for(let i=0;i<n;i++){
 let a=i*PI*2/n,l=a+PI*2/n;
 let A=[x+cos(a)*r,y,z+sin(a)*t],B=[x+cos(l)*r,y,z+sin(l)*t];
 b.quad([x,y,z],A,B,B,c)
 }
}
function pipe(x,y,z,r,h,c,n=10){
 for(let i=0;i<n;i++){
 let a=i*PI*2/n,l=a+PI*2/n;
 let X=x+cos(a)*r,Z=z+sin(a)*r,X1=x+cos(l)*r,Z1=z+sin(l)*r;
 b.quad([X,y,Z],[X1,y,Z1],[X1,y+h,Z1],[X,y+h,Z],c,[.42,.77,1.32,.7,.33,.44,.6,.75,.8,.53][i%10])
 }
 disk(x,y+h,z,r,r,c,n)
}
function seatModel(){
 disk(0,.015,0,.29,.32,0x492021,10);
 for(const s of [-1,1]){
  box(s*.23,.31,0,.04,.59,.36,0x4b2522);
  box(s*.23,.62,-.015,.06,.05,.43,0x9c5840);
  box(s*.23,.645,-.02,.056,.016,.42,0xf3b77b);
 }
 box(0,.393,0,.438,.117,.438,0x591223);
 box(0,.44,-.03,.427,.093,.42,0xc1243d);
 box(0,.71,.19,.485,.55,.099,0x541421);
 box(0,.724,.215,.448,.477,.078,0x882035);
 box(0,.762,.14,.435,.477,.084,0xb61937);
 box(0,.986,.179,.416,.052,.149,0xdd354b);
 box(0,.916,.256,.077,.039,.006,0xf9c78a)
}
function piano(){
 // Bent rim, soundboard and raised lid
 const shell=[[-1.18,2.45],[-1.18,.8],[-1.1,.16],[-.9,-.24],[-.6,-.41],[-.17,-.42],[.03,-.29],[.33,.15],[.44,.75],[.59,1.02],[.99,1.3],[1.2,1.46],[1.2,2.45]];
 disk(.15,.035,1.23,1.92,1.88,0xbf793f);disk(.05,.04,1.25,1.6,1.65,0x925538);
 const jet=0x211a21;
 for(let [x,z] of [[-1,2.24],[1,2.24],[-.55,-.1]]){
 box(x,.46,z,.125,.77,.13,jet);box(x,.145,z,.135,.06,.14,0xe7ac4f);pipe(x,.025,z,.08,.09,0x29181a)
 }
 const lid=(x,z,h=0)=>[-1.18+(x+1.18)*.85,1.13+(x+1.18)*.54+h,z];
 shell.forEach(([x,z],i)=>{
 let [X,Z]=shell[(i+1)%shell.length];beam(x,z,X,Z,.92,.397,.063,jet);
 beam(x,z,X,Z,1.12,.02,.071,0x775242);
 b.quad([0,.935,1.59],[x,.935,z],[X,.935,Z],[0,.935,1.59],0xe09f48);
 b.quad(lid(0,1.59),lid(x,z),lid(X,Z),lid(0,1.59),0x2e2830);
 b.quad(lid(x,z),lid(X,Z),lid(X,Z,.055),lid(x,z,.055),0x090911)
 });
 for(let i=0;i<22;i++)box(-1+i*.06,.95,1.06,.014,.011,1.96,0xffdc81);
 box(0,.845,2.6,2.44,.183,.35,jet);box(0,.953,2.6,2.17,.05,.32,0xfff5da);
 for(let i=0;i<51;i++){
 box(-1.055+i*.042,.981,2.61,.005,.005,.31,0x5c5149);
 if(![2,6].includes(i%7))box(-1.055+i*.042,1,2.54,.023,.051,.18,jet)
 }
 box(.673,1.71,1.69,.036,1.21,.036,jet);box(0,1.32,2.24,.94,.4,.045,jet);
 box(0,1.36,2.27,.74,.35,.02,0xfff6d9);box(0,1.36,2.29,.012,.35,.01,0x9c7960);
 for(let i of [-1,1])for(let j of [-1,1])box(i*.39,.26,3.32+j*.135,.063,.51,.067,jet);
 box(0,.532,3.32,.94,.146,.432,jet);
 for(let j of [-1,0,1])box(j*.08,.141,2.39,.052,.031,.23,0xffc257)
}
function stage(){
 const front=x=>8.27-1.64*(x/11.75)**2;
 const c=0xf4ba72;
 for(let i=0;i<94;i++){
 let x=-11.75+i*.25,X=x+.25,z=front(x),Z=front(X);
 let plank=color(c,.89+.12*rnd());
 const tint=(x,z)=>color(plank,.72+.68*Math.max(0,1-((z-1)**2+x*x)*.014));
 for(let j=0;j<8;j++){
 let A=-8.55+(z+8.55)*j/8,B=-8.55+(Z+8.55)*j/8;
 let C=A+(z+8.55)/8,D=B+(Z+8.55)/8;
 b.quad([x,0,A],[X,0,B],[X,0,D],[x,0,C],[tint(x,A),tint(X,B),tint(X,D),tint(x,C)])
 }
 beam(x,z,X,Z,-.54,1.07,.12,0xb96a37);
 beam(x,z,X,Z,-.066,.128,.14,0xffdc8b);
 beam(x,z,X,Z,-.19,.078,.14,0x593228)
 }
 // Curved orchestral risers
 for(let k=0;k<4;k++){
 let r=4.6+1.61*k,h=.18*(k+1);
 for(let i=0;i<52;i++){
 let a=i*PI/52,A=(i+1)*PI/52;
 let pt=(d,a,y)=>[d*cos(a),y,2.65-sin(a)*d*.972];
 b.quad(pt(r,a,h),pt(r,A,h),pt(r+1.62,A,h),pt(r+1.62,a,h),color(0xfad08a,.99-.06*k+.041*rnd()));
 b.quad(pt(r,a,h-.037),pt(r,A,h-.037),pt(r,A,h-.19),pt(r,a,h-.19),0xae602e);
 b.quad(pt(r,a,h),pt(r,A,h),pt(r,A,h-.037),pt(r,a,h-.037),0xffe5aa)
 }
 for(let s of [-1,1])box(s*(r+.81),h/2,2.65,1.62,h,.04,0xce894a)
 }
 // Pool of warm light
 for(let j=0;j<4;j++)disk(.05,.003+j*.005,1.66,4.16-.47*j,3.57-.38*j,[0xffdc94,0xffe29f,0xffe8ac,0xffedba][j],72);
 const start=b.p.length;
 piano();
 for(let i=start;i<b.p.length;i+=3){
  const x=b.p[i],z=b.p[i+2];b.p[i]=1.45-z;b.p[i+2]=1.45+x;
 }
}
function organ(){
 box(0,8,-17.4,22.6,19,.62,0x884020);
 for(let i=-51;i<=51;i++){
  let x=i*.193,top=17.28-8.4*(1-sqrt(Math.max(0,1-(x/10.2)**2)));
  box(x,top/2,-17.02,.178,top,.33,i%2===0?0x894021:0x9f5226);
  if(abs(i)<39)box(x,(top+4.6)/2,-16.83,.198,top-5.22,.21,0x4f2920)
 }
 for(let i=-46;i<=46;i++){
 let x=i*.157,f=abs(i)/46;
 let h=9.5-3.5*f+1.15*Math.cos(f*PI*3)-.18*(i%3);
 let z=-16.37+.22*cos(f*PI*5);
 pipe(x,5.05,z,.074,h,i%5===0?0xf9cc7f:0xaf9689,8)
 }
 for(let i=-21;i<=21;i++){
 let x=i*.327,f=abs(i)/21, k=abs(i)%7;
 let z=-15.77+.38*cos(f*PI*6);
 let h=8.56-f*3+.8*cos(f*PI*6),low=5.42+.13*k;
 pipe(x,5.15,z,.061,low-4.88,0x947465);
 pipe(x,low,z,.146,h,0xd1c4b7);
 pipe(x,low+.38,z,.15,.115,0x705043);
 pipe(x,low+h-.08,z,.151,.09,0xfff5cf)
 }
 box(0,5.5,-15.27,2.24,1.82,.76,0x9a4f24);
 for(let i=0;i<4;i++)box(0,5.49+i*.13,-14.81,1.53,.056,.28,0xffedc9);
 box(0,5.04,-15.47,16,.28,1.52,0xeaa24f)
}
function architecture(){
 for(let j=0;j<54;j++){
  let z=j-17,width=Math.min(22.6,11.4+1.07*(z+18),18.1+(36-z)*.31);
  box(0,-1.3,z,width*2,.48,1.01,0xb77642);
 }
 for(let s of [-1,1]){
  let outline=[[0,-17.35],[10.2,-17.35],[14.75,-14.35],[19.55,-9.25],[22.45,-1],[22.8,10],[21.6,20],[20.4,26],[17.35,35.6],[0,36.2]];
  for(let j=1;j<outline.length;j++){
   let [x,z]=outline[j-1],[X,Z]=outline[j],n=Math.ceil(Math.hypot(X-x,Z-z)/.25);
   for(let i=0;i<n;i++){
    let u=s*(x+(X-x)*i/n),v=z+(Z-z)*i/n,U=u+s*(X-x)/n,W=v+(Z-z)/n;
    let t=j===1?abs(u)/10.2:j<5?abs((v+7.6)/9.8):Math.min(1,abs(v-12)/17);
    let top=j===1?8.4+9*sqrt(Math.max(0,1-t*t)):8.5+8.3*sqrt(Math.max(0,1-t*t));
    let warm= .73+rnd()*.36+.085*cos(i*.87);
    beam(u,v,U,W,(top-1.6)/2,top+1.6,.36,color(0xbe6d36,warm));
    if(i%2===0)beam(u,v,U,W,(top-1.6)/2,top+1.6,.46,color(0x9d4928,warm));
    beam(u,v,U,W,top+.36,.82,.9,0xffe9cb);
    beam(u,v,U,W,(top+20.6)/2,20.5-top,.61+(i%3)*.06,color(0xffeddb,.88+.1*rnd()));
    beam(u,v,U,W,top-.09,.082,.83,0xffe795);
   }
  }
  for(let [x,z,a,y] of [[13.7,-14.7,.59,4.36],[19.5,-8.23,1.22,4.63],[22.08,3.4,1.54,5],[21.62,15.2,1.69,5.2],[18,31,1.95,6.2],[5,35.46,0,5.14],[9,35.45,0,11.2]]){
   const unit=(x,z,w,h,d,y,c)=>box(x*s,y,z,w,h,d,c,a*s);
   unit(x,z,1.87,2.7,.26,y+1.3,0x351823);unit(x,z,1.54,2.45,.33,y+1.2,0x683124);
   unit(x,z,.05,2.45,.36,y+1.2,0xf3b457);
   unit(x,z,.57,.19,.38,y+2.91,0xd7fff1)
  }
 }
}
function ceiling(){
 box(0,20.86,7,46,.54,59,0xffdeb2);
 for(let i=-21;i<=21;i++)box(i,20.49,7,.065,.15,59,0xa05a30);
 for(let j=0;j<3;j++){
 const r=6+j*2.4;
 for(let i=0;i<36;i++){
  const a=i*PI/18,A=(i+1)*PI/18,x=cos(a)*r,z=sin(a)*r,y=14.8+j*.71;
  beam(x,z,r*cos(A),r*sin(A),y,.103,.11,0x261b21);
  if(i%3===0)pipe(x,y,z,.018,20.5-y,0x432221,5);
  if(i%2===0){pipe(x,y-.46,z,.2,.42,0x312832);disk(x,y-.477,z,.165,.165,0xfff3c6)}
  if(j!==2)b.quad([x,y+.12,z],[r*cos(A),y+.12,r*sin(A)],[(r-2.3)*cos(A),y-.3,(r-2.3)*sin(A)],[(r-2.3)*cos(a),y-.3,(r-2.3)*sin(a)],i%2?0xf3b777:0xffd092)
 }
 }
}
export const obstacles=[];
function guard(x,z,X,Z,y,h=.96,wall=.61,count=5){
 const run=Math.hypot(X-x,Z-z),n=Math.ceil(run/count);
 const item=(x,z,X,Z,lo,hi,d,name,c)=>{
 beam(x,z,X,Z,(lo+hi)/2,hi-lo,d,c);
 obstacles.push({x,z,X,Z,lo,hi,d,name})
 };
 item(x,z,X,Z,y-.87,y+wall,.129,'객석 벽',0xbf713e);
 beam(x,z,X,Z,y+wall-.045,.1,.179,0xffce7e);
 beam(x,z,X,Z,y-.63,.165,.17,0x8f3c20);
 item(x,z,X,Z,y+h-.019,y+h+.019,.041,'난간',0x362127);
 for(let j=0;j<=n;j++){
 let u=x+(X-x)*j/n,v=z+(Z-z)*j/n;
 item(u-.016,v,u+.016,v,y+wall,y+h,.033,'난간 지주',0x372229)
 }
}
function terraces(onlyUpper=false){
 for(const line of rows){
 let {f,g,r,y}=line[0],upper=f===2, side=['L','R','LP','RP'].includes(g);
 if(upper!==onlyUpper)continue;
 const wide=g==='C'||g==='B'||g==='D',rear=g==='P';
 let ground=upper?7.55:-1.08;
 for(let i=0;i<line.length;i++){
 let {x,z,w,a}=line[i],prev=line[i-1],next=line[i+1];
 let gap=t=>t?Math.hypot(t.x-x,t.z-z):.97;
 let left=Math.min(.98,gap(prev)*.52+.021),right=Math.min(.98,gap(next)*.52+.021);
 if(w)left=right=.492;
 let l=(right-left)/2,d=side||rear?.595:.54,extra=0;
 if(!upper&&wide&&[8,16].includes(r))extra=.74;
 if(!upper&&['A','E'].includes(g)&&r===8)extra=.67;
 if((g==='LP'||g==='RP')&&r>6)extra=1.3;
 if(rear&&r===3)extra=.38;
 let X=x+l*cos(a)-extra/2*sin(a),Z=z+l*sin(a)+extra/2*cos(a);
 let m=1-.085*(r%2)+rnd()*.06;
 box(X,(y+ground)/2,Z,right+left,Math.max(.14,y-ground),2*d+extra,color(upper?0xa55b34:0xaf673b,m),a);
 box(X,y-.027,Z,right+left,.05,d*2+extra,color(0xc6824d,m),a);
 if(w){box(x,y+.03,z,.84,.03,.89,0x4b666b,a);disk(x,y+.056,z,.235,.235,0xdbeae1)}
 if(i===0||i===line.length-1){
 let shift=i===0?-left-.23:right+.23;
 box(x+shift*cos(a),(y+ground)/2-.09,z+shift*sin(a),.46,y-ground,1.12,0xe8aa67,a);
 box(x+shift*cos(a),y-.076,z+shift*sin(a),.46,.021,.092,0xffde9f,a)
 }
 }
 }
 if(onlyUpper){box(0,8,31.22,23,.7,7.81,0xb87440);return}
 // Tier fascias and cross aisles
 for(let s of [-1,1]){
  box(s*14.7,.24,1.47,6,2.56,18,0xb76734);
  for(let i=0;i<31;i++){
    let t=i/30;
    let x=s*(11.88+4.3*t),z=7.35+7.76*t;
    beam(x,z,x+s*.148,z+.264,1.12,4.26,.175,(i%3)?0x9f4a22:0xb5622b);
  }
  beam(s*11.85,7.29,s*16.25,15,2.73,.66,.36,0xb56837);
  for(let k=0;k<7;k++){
    let u=s*(13.4+k*.13),v=10.54+k*.22;
    beam(u,v,u+s*.13,v+.232,.26,2.48,.32,0x492027)
  }
  beam(s*13.38,10.5,s*14.35,12.18,1.55,.18,.4,0x70321e);
  beam(s*13.69,11.09,s*14.01,11.64,1.8,.18,.34,0xd3fff5);
  // Balcony landings
  for(let i=0;i<45;i++){
   let z=-11.35+i*.551;
   let inner=15.46+Math.max(0,(z+4))*.094+.013*Math.max(z,0)**2;
   let outer=Math.min(22.68,19.31+.634*(z+11.35));
   if(z>10)outer=22.6-.1*(z-10);
   if(outer>inner){
    let w=outer-inner;
    box(s*(inner+w*.5),8.35,z,w,.81,.568,0x954e2a)
   }
  }
  // Balcony wall lights and stair treads
  for(let [x,z,a] of [[16.6,-11.96,.86],[21.45,-3.18,1.34],[22.22,6,1.56],[21.88,14.9,1.69]]){
   box(x*s,10.44,z,1.69,2.98,.27,0x471f19,a*s);
   box(x*s,10.41,z,1.46,2.81,.33,0x763429,a*s);
   box(x*s,10.39,z,.042,2.78,.38,0xe7a051,a*s);
   box(x*s,12.18,z,.56,.157,.36,0xfcf8ce,a*s)
  }
  for(let j=0;j<13;j++){
   let t=j/12,u=s*(12.15+5.67*t),v=-4.27-1.42*t;
   box(u,.705+1.14*t,v,.51,2.91+2.28*t,1.23,0xe1a25d,-.22*s);
   box(u,2.164+2.28*t,v,.508,.021,1.19,0xffcc7a,-.22*s)
  }
  box(s*18.91,.4,11.97,4.05,2.85,9.4,0x98532a);
  box(s*16.7,-.24,22,6.2,1.66,11,0xb4683b);
  box(s*11.95,1.19,29.92,4,4.38,8.12,0x9f6038);
  for(let i=0;i<36;i++){
   let z=9.2+i*.72,x=s*(11.98-.044*i),y= -.74+i*.153;
   box(x,(y-1.13)/2,z,1.07,y+1.13,.725,0xc88a53);
   box(x,y+.013,z-.28,1.035,.024,.074,0xffd88e)
  }
  for(let i=0;i<56;i++){
   let a=i/56,A=(i+1)/56;
   let path=t=>[s*(9.52+2.3*t+.69*sin(t*PI)), -14.1+21.58*t];
   let high=t=>4.89-2.57*sin(PI*(t*.82+.045))+.52*t;
   let [x,z]=path(a),[X,Z]=path(A),y=high(a),Y=high(A);
   for(let k of [0,.24]){
    let u=x+s*k,U=X+s*k;
    b.quad([u,y-.54,z],[U,Y-.54,Z],[U,-1.15,Z],[u,-1.15,z],i%3?0xbc682e:0xb3622b);
    b.quad([u,y-.085,z],[U,Y-.085,Z],[U,Y-.54,Z],[u,y-.54,z],0xea9a50);
    b.quad([u,y,z],[U,Y,Z],[U,Y-.085,Z],[u,y-.085,z],0xffcf78)
   }
   b.quad([x,y,z],[X,Y,Z],[X+s*.24,Y,Z],[x+s*.24,y,z],0xffce80);
   obstacles.push({x:x+s*.12,z,X:X+s*.12,Z,lo:-1,hi:(y+Y)/2,d:.24,name:'측면 벽'})
  }
  let pp=[[139,160],[133,246],[126,334],[117,390],[102,469],[83,559]].map(([u,v])=>[s*(-sx(u)-.44),sz(v)]);
  for(let i=1;i<pp.length;i++){
   let [x,z]=pp[i-1],[X,Z]=pp[i];
   guard(x,z,X,Z,8.45,1.017,.55,2.25);
   beam(x,z,X,Z,7.69,.37,.29,0xf1a655);
   beam(x,z,X,Z,7.89,.085,.36,0xffce7d)
  }
  guard(s*10.66,26.7,s*18.1,21.26,8.32,1.043,.64,2.55);
  guard(s*10.66,26.7,s*10.12,27.22,8.32,1.043,.64);
  guard(s*11.96,7.13,s*16.25,14.97,3.14,.91,.66,2.6);
  guard(s*11.65,8.35,s*10.93,18.38,.27,.91,.54,2.8);
  for(let i=0;i<15;i++){
    let z=-14.69+i*.45;
    box(s*9,2.12-i*.091,z,1.25,4.11-i*.18,.453,0xd68a4c);
    box(s*9,4.18-i*.18,z+.17,1.23,.034,.061,0xffde95)
  }
 }
 box(0,.12,-12.49,19.46,3.11,8.37,0xb66934);
 for(let j=-43;j<=43;j++)box(j*.22,.65,-8.084,.208,1.26,.084,j%3===0?0xb76730:0xcd7b3b);
 box(0,1.37,-8.071,19.48,.16,.15,0xffcf7f);
 box(0,1.55,-8.27,19.49,.32,.22,0xf2b265);
 box(0,.76,-7.994,.76,.27,.14,0xfefedb);
 guard(-9.73,-8.25,9.73,-8.25,1.65,.72,.59);
 guard(-10.12,27.22,10.12,27.22,8.32,1.012,.64,2.48);
 guard(-8.96,17.18,8.96,17.18,.061,.76,.53,3.1);
 guard(-8.4,26,8.4,26,2.45,1.092,.658,2.4);
 box(0,.602,26.43,17,3.641,.83,0xd98141);
 box(0,1.23,34.28,25.4,6,1.73,0xa35f30);

}
export function build(scene){
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const add=(fn)=>{b=new Batch();fn();let obj=new T.Mesh(b.geo(),material);scene.add(obj);return obj};
 const walls=add(architecture),roof=add(ceiling);
 add(terraces);add(stage);add(organ);const top=add(()=>terraces(true));
 b=new Batch();seatModel();
 const chairs=new T.InstancedMesh(b.geo(),material,seats.length);
 const temp=new T.Object3D;
 for(let [i,s] of seats.entries()){
 temp.position.set(s.x,s.y,s.z);temp.rotation.y=-s.a;temp.scale.setScalar(s.w?.0001:1);temp.updateMatrix();chairs.setMatrixAt(i,temp.matrix);
 let amp=.75+.24*rnd()+.11*cos(s.x*.81);
 chairs.setColorAt(i,new T.Color(amp,amp,amp));
 }
 b=new Batch();
 box(0,.28,0,.445,.4,.42,0x611629);
 box(0,.71,.17,.475,.58,.137,0xa42135);
 box(0,.985,.17,.459,.045,.149,0xdb3245);
 chairs.userData.moving={geometry:b.geo()};
 scene.add(chairs);
 b=null;
 return {chairs,walls,roof,top}
}
// Sample sight lines to a grid at performer height above the stage.
export function check(s,eye){
 let blocked=new Map,points=[];
 for(let j=3;j>=0;j--)for(let u=-5;u<=5;u++){
  let x=u*1.56,z=4.95-j*3.52,y=1.16+.18*j;
  let dx=x-s.x,dz=z-s.z,first=1,hit=null;
  for(let o of obstacles){
   let a=o.X-o.x,b=o.Z-o.z,L=Math.hypot(a,b);
   let cos=a/L,sin=b/L,rx=s.x-o.x,rz=s.z-o.z;
   let near=0,far=first;
   function clip(p,d,min,max){
    if(Math.abs(d)<.00001)return p>=min&&p<=max;
    let t=(min-p)/d,k=(max-p)/d;
    near=Math.max(near,Math.min(t,k));far=Math.min(far,Math.max(t,k));return near<=far
   }
   if(clip(rx*cos+rz*sin,dx*cos+dz*sin,0,L)&&clip(-rx*sin+rz*cos,-dx*sin+dz*cos,-o.d/2,o.d/2)&&clip(s.y+eye,y-s.y-eye,o.lo,o.hi)){
    hit=o.name;first=near
   }
  }
  if(hit)blocked.set(hit,(blocked.get(hit)||0)+1);
  points.push({x,y,z,hit});
 }
 return {list:[...blocked.keys()],points}
}

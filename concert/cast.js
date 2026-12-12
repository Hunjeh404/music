import * as T from './three.js';
const names={hoonjay:'훈제',pinkcat:'yelea',kitten:'연어',bear:'곰',cat:'고양이',tiger:'호랑이',dog:'강아지',penguin:'펭귄',rabbit:'토끼',lion:'사자',otter:'해달',eagle:'독수리',dino:'공룡',seagull:'갈매기'};
const ids=Object.keys(names);
const loaded=new Map();
function resource(id){
 if(!loaded.has(id))loaded.set(id,load(id).catch(err=>{loaded.delete(id);throw err}));
 return loaded.get(id)
}
async function load(id){
 const url=new URL('./cast/'+id,import.meta.url);
 const photo=new Image();photo.src=url+'.jpg';
 const [buf]=await Promise.all([fetch(url+'.bin').then(r=>{if(!r.ok)throw Error('model');return r.arrayBuffer()}),photo.decode()]);
 const [n,count]=new Uint32Array(buf,0,2);
 const p=Float32Array.from(new Int16Array(buf,8,n*3),x=>x/17000);
 const uv=Float32Array.from(new Uint16Array(buf,8+n*6,n*2),x=>x/65535);
 const idx=new Uint16Array(buf,8+n*10,count),bright=new Uint8Array(buf,8+n*10+2*count,n);
 const col=new Float32Array(n*3);
 for(let i=0;i<n;i++)col.fill((bright[i]/255)**2.2,i*3,i*3+3);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));
 geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setIndex(new T.BufferAttribute(idx,1));
 geo.computeBoundingBox();
 const tex=new T.Texture(photo);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;
 const material=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,vertexColors:true});
 return {geo,material}
}
export function party(scene,initial,update,say){
 const animals=ids.slice(3);
 const list=[];
 const find=s=>list.findIndex(p=>p.seat===s);
 function add(seat){
  const i=list.length;
  if(find(seat)>=0)return;
  const used=new Set(list.slice(3+Math.floor(Math.max(i-3,0)/animals.length)*animals.length).map(p=>p.id));
  const available=animals.filter(id=>!used.has(id));
  const id=i<3?ids[i]:available[Math.floor(Math.random()*available.length)];
  const p={seat,id,name:names[id]};list.push(p);
  resource(id).then(({geo,material})=>{
   if(!list.includes(p))return;
   p.mesh=new T.Mesh(geo,material);
   p.mesh.userData.passenger=true;
   p.height=geo.boundingBox.max.y;
   scene.add(p.mesh);update()
  }).catch(()=>say(p.name+' 모델을 불러오지 못했습니다. 새로고침해 주세요.'))
 }
 add(initial);
 function remove(i){
  if(i<0||list.length<=1)return;
  const a=list.splice(i,1)[0];if(a.mesh)scene.remove(a.mesh);
  // The first three places always have the same cast. Preserve already assigned animals.
  let seats=list.map(p=>p.seat);
  if(i<3){
   const end=Math.min(3,list.length);
   const later=list.splice(end);
   while(list.length>i){const p=list.pop();if(p.mesh)scene.remove(p.mesh)}
   for(let j=i;j<end;j++)add(seats[j]);
   list.push(...later)
  }
 }
 function pose(selected,zoom,under,portrait,cam){
  for(const p of list){
   const s=p.seat,m=p.mesh;if(!m)continue;
   m.position.set(s.x,s.y,s.z);m.rotation.y=Math.PI-s.a;
   m.visible=!(under&&s.f===2)&&!(s===selected&&!portrait&&zoom>.84);
   m.updateMatrix();
  }
 }
 return {list,find,add,remove,pose}
}

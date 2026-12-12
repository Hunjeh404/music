import * as T from './three.js';
async function loadHoonjay(){
 const url=new URL('./cast/hoonjay',import.meta.url);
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
 const tex=new T.Texture(photo);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;
 const material=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,vertexColors:true});
 return {geo,material}
}
export function createHoonjay(scene,update,say){
 let mesh;
 loadHoonjay().then(({geo,material})=>{
  mesh=new T.Mesh(geo,material);
  mesh.userData.passenger=true;
  mesh.visible=false;
  scene.add(mesh);
  update();
 }).catch(()=>say('훈제 모델을 불러오지 못했습니다. 새로고침해 주세요.'));
 // Read the current selection on each draw, including the first frame after loading.
 return (seat,zoom)=>{
  if(!mesh)return;
  mesh.position.set(seat.x,seat.y,seat.z);
  mesh.rotation.y=Math.PI-seat.a;
  mesh.visible=zoom<=.84;
  mesh.updateMatrix();
 };
}

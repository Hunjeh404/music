// Canvas depth-buffer renderer for devices without WebGL 2.
import * as T from './three.js';
export function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),MV=new T.Matrix4(),M=new T.Matrix4(),local=new T.Matrix4();
 let width,height,depth,rgba,img;
 const solids=new Map(),lut=new Uint8ClampedArray(4096);
 for(let i=0;i<4096;i++){let v=i/4095;lut[i]=255*(v<.0031308?v*12.92:1.055*v**(1/2.4)-.055)}
 const rgb=(c,i,m)=>lut[Math.min(4095,c[i]*m*4095|0)]|(lut[Math.min(4095,c[i+1]*m*4095|0)]<<8)|(lut[Math.min(4095,c[i+2]*m*4095|0)]<<16)|0xff000000;
 function triangle(x1,y1,z1,x2,y2,z2,x3,y3,z3,c){
  if(x1<0&&x2<0&&x3<0||x1>=width&&x2>=width&&x3>=width||y1<0&&y2<0&&y3<0||y1>=height&&y2>=height&&y3>=height)return;
  let t;
  if(y1>y2){t=x1;x1=x2;x2=t;t=y1;y1=y2;y2=t;t=z1;z1=z2;z2=t}
  if(y2>y3){t=x2;x2=x3;x3=t;t=y2;y2=y3;y3=t;t=z2;z2=z3;z3=t}
  if(y1>y2){t=x1;x1=x2;x2=t;t=y1;y1=y2;y2=t;t=z1;z1=z2;z2=t}
  const a=Math.max(0,Math.ceil(y1)),end=Math.min(height,Math.ceil(y3));
  if(a>=end)return;
  let dx=(x3-x1)/(y3-y1), dz=(z3-z1)/(y3-y1),across=(z2-z1-dz*(y2-y1))/(x2-x1-dx*(y2-y1));
  let b=(x2-x1)/(y2-y1),d=(x3-x2)/(y3-y2);
  for(let y=a;y<end;y++){
   let u=x1+dx*(y-y1),v=y<y2?x1+b*(y-y1):x2+d*(y-y2);
   let l=Math.max(0,Math.ceil(Math.min(u,v))),r=Math.min(width,Math.ceil(Math.max(u,v)));
   let z=z1+dz*(y-y1)+across*(l-u);
   for(let k=y*width+l,last=y*width+r;k<last;k++,z+=across)if(z>depth[k]){depth[k]=z;rgba[k]=c}
  }
 }
 function clipped(v,i,j,k,c){
  const pts=[],arr=[i,j,k,i];
  for(let t=0;t<3;t++){
   let a=arr[t],b=arr[t+1],z=v[a+2],w=v[b+2];
   if(z>=.085)pts.push([v[a]/z+width*.5,v[a+1]/z+height*.5,1/z]);
   if((z>=.085)!==(w>=.085)){
    let h=(.085-z)/(w-z);
    pts.push([(v[a]+(v[b]-v[a])*h)/.085+width*.5,(v[a+1]+(v[b+1]-v[a+1])*h)/.085+height*.5,1/.085])
   }
  }
  for(let a=2;a<pts.length;a++)triangle(...pts[0],...pts[a-1],...pts[a],c)
 }
 function draw(obj,m,shade){
  let g=obj.geometry,p=g.attributes.position.array,index=g.index.array,cc=g.attributes.color.array;
  let data=solids.get(g);
  if(!data){
   data={v:new Float32Array(p.length),s:new Float32Array(p.length),color:new Int32Array(index.length/3)};
   for(let i=0;i<index.length;i+=3)data.color[i/3]=rgb(cc,index[i]*3,1);
   solids.set(g,data);
  }
  let {v,s,color}=data;
  for(let i=0;i<p.length;i+=3){
   let x=p[i],y=p[i+1],z=p[i+2],w=m[3]*x+m[7]*y+m[11]*z+m[15];
   v[i]=(m[0]*x+m[4]*y+m[8]*z+m[12])*width*.5;
   v[i+1]=-(m[1]*x+m[5]*y+m[9]*z+m[13])*height*.5;
   v[i+2]=w;
   let inv=1/w;
   s[i]=v[i]*inv+width*.5;s[i+1]=v[i+1]*inv+height*.5;s[i+2]=inv;
  }
  for(let n=0;n<index.length;n+=3){
   let i=index[n]*3,j=index[n+1]*3,k=index[n+2]*3;
   if(v[i+2]<.085&&v[j+2]<.085&&v[k+2]<.085)continue;
   let c=shade===1?color[n/3]:rgb(cc,i,shade);
   if(v[i+2]<.085||v[j+2]<.085||v[k+2]<.085)clipped(v,i,j,k,c);
   else triangle(s[i],s[i+1],s[i+2],s[j],s[j+1],s[j+2],s[k],s[k+1],s[k+2],c);
  }
 }
 function passenger(obj,m){
  const geo=obj.geometry,mat=obj.material;
  const p=geo.attributes.position.array,uv=geo.attributes.uv.array,idx=geo.index.array,col=geo.attributes.color.array;
  let data=solids.get(geo);
  if(!data){
    let cn=document.createElement('canvas'),im=mat.map.image;
    cn.width=im.width;cn.height=im.height;let c=cn.getContext('2d');c.drawImage(im,0,0);
    data={v:new Float32Array(p.length),pixels:c.getImageData(0,0,im.width,im.height).data,w:im.width,h:im.height,light:Float32Array.from(col,v=>v**(1/2.2))};
    solids.set(geo,data)
  }
  const {v,pixels,w,h,light}=data;
  for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2],d=m[3]*x+m[7]*y+m[11]*z+m[15];
   v[i]=((m[0]*x+m[4]*y+m[8]*z+m[12])/d+1)*width*.5;
   v[i+1]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/d)*height*.5;v[i+2]=1/d
  }
  for(let a=0;a<idx.length;a+=3){
   let A=idx[a],B=idx[a+1],C=idx[a+2],i=A*3,j=B*3,k=C*3;
   let x=v[i],y=v[i+1],z=v[i+2],X=v[j],Y=v[j+1],Z=v[j+2],u=v[k],t=v[k+1],q=v[k+2];
   if(Math.min(z,Z,q)<0||Math.max(z,Z,q)>11.76)continue;
   let l=Math.max(0,Math.ceil(Math.min(x,X,u))),r=Math.min(width-1,Math.floor(Math.max(x,X,u)));
   if(l>r)continue;
   let lo=Math.max(0,Math.ceil(Math.min(y,Y,t))),hi=Math.min(height-1,Math.floor(Math.max(y,Y,t)));
   if(lo>hi)continue;
   let det=(X-x)*(t-y)-(u-x)*(Y-y);if(!det)continue;
   for(let py=lo;py<=hi;py++)for(let px=l;px<=r;px++){
    let b=((px-x)*(t-y)-(py-y)*(u-x))/det,c=((py-y)*(X-x)-(px-x)*(Y-y))/det,a=1-b-c;
    if(a<0||b<0||c<0)continue;
    const pos=py*width+px,d=a*z+b*Z+c*q;if(d<=depth[pos])continue;
    a*=z/d;b*=Z/d;c*=q/d;
    let tx=Math.min(w-1,(w*(a*uv[A*2]+b*uv[B*2]+c*uv[C*2]))|0),ty=Math.min(h-1,(h*(a*uv[A*2+1]+b*uv[B*2+1]+c*uv[C*2+1]))|0);
    const off=(ty*w+tx)*4,L=a*light[i]+b*light[j]+c*light[k];
    depth[pos]=d;rgba[pos]=0xff000000|(pixels[off]*L|0)|((pixels[off+1]*L|0)<<8)|((pixels[off+2]*L|0)<<16)
   }
  }
 }
 return function render(scene,cam,W,H,active){
  const scale=active?Math.min(.68,720/W):Math.min(1.65,2100/W,Math.sqrt(3500000/W/H)),w=Math.round(W*scale),h=Math.round(H*scale);
  if(width!==w||height!==h){
   width=canvas.width=w;height=canvas.height=h;
   img=ctx.createImageData(w,h);depth=new Float32Array(w*h);rgba=new Uint32Array(img.data.buffer)
  }
  depth.fill(0);rgba.fill(0xff211c20);
  MV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  for(let obj of scene.children){
   if(!obj.visible)continue;
   if(obj.userData.passenger){M.multiplyMatrices(MV,obj.matrix);passenger(obj,M.elements);continue}
   if(!obj.isInstancedMesh){draw(obj,MV.elements,1);continue}
   for(let i=0;i<obj.count;i++){
    obj.getMatrixAt(i,local);M.multiplyMatrices(MV,local);
    let m=M.elements;
    if(m[15]<-1.5||Math.abs(m[12])>m[15]+2||Math.abs(m[13])>m[15]+4)continue;
    draw(active&&m[15]>10?obj.userData.moving:obj,m,obj.instanceColor.array[i*3]);
   }
  }
  ctx.putImageData(img,0,0)
 }
}

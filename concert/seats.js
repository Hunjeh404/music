export const seats=[], rows=[],groups={};
export const sx=p=>(p-353)*.067,sz=p=>(p-346)*.062;
function row(f,g,r,y,points){
 const line=points.map(([n,u,v,w=false])=>({f,g,r,n,u,v,x:sx(u),y,z:sz(v),w,key:[f,g,r,n].join('-')}));
 for(let i=0;i<line.length;i++){
  let a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
  line[i].a=Math.atan2(b.z-a.z,b.x-a.x);
 }
 (groups[f+g]??={})[r]=line;rows.push(line); seats.push(...line);
 return line
}
export function init(layout){
 if(seats.length||!Array.isArray(layout))throw Error('layout');
 for(const [f,g,r,y,p] of layout){
  const line=row(f,g,r,y/1000,p.map(([n,u,v])=>[n,u/1000,v/1000,typeof n==='string']));
  if(line.length===1)line[0].a=g==='A'?.43:-.43
 }
 if(seats.length!==2036||new Set(seats.map(s=>s.key)).size!==2036)throw Error('seat count')
}
export const risk=s=>s.f===1?s.g==='C'&&s.r===17:s.r===1||['L','R'].includes(s.g);
export const label=s=>s.f+'층 '+s.g+'구역 '+s.r+'열 '+(s.w?'휠체어석 '+s.n.slice(1):s.n+'번');

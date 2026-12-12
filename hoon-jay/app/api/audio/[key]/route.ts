import { env } from 'cloudflare:workers';
import { loadArchive, unsafeRequest } from '../../../../lib/server-archive';
export const dynamic = 'force-dynamic';
function valid(key:string) { return /^[0-9a-f-]{36}$/.test(key); }
export async function GET(req:Request,{params}:{params:Promise<{key:string}>}) {
 const {key}=await params;
 if(!valid(key)||!env.BUCKET) return new Response('Not found',{status:404});
 const head=await env.BUCKET.head(key);
 if(!head) return new Response('Not found',{status:404});
 const headers=new Headers({'Accept-Ranges':'bytes','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});
 head.writeHttpMetadata(headers);
 headers.set('Content-Disposition',`${new URL(req.url).searchParams.has('download')?'attachment':'inline'}; filename*=UTF-8''${encodeURIComponent(head.customMetadata?.name||'audio')}`);
 const range=req.headers.get('range');
 let offset=0,length=head.size,status=200;
 if(range){
 const m=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!m||(!m[1]&&!m[2])) return new Response(null,{status:416,headers:{'Content-Range':`bytes */${head.size}`}});
 if(m[1]){offset=Number(m[1]);length=Math.min(m[2]?Number(m[2]):head.size-1,head.size-1)-offset+1;}
 else {length=Math.min(Number(m[2]),head.size);offset=head.size-length;}
 if(offset>=head.size||length<=0) return new Response(null,{status:416,headers:{'Content-Range':`bytes */${head.size}`}});
 headers.set('Content-Range',`bytes ${offset}-${offset+length-1}/${head.size}`);status=206;
 }
 headers.set('Content-Length',String(length));
 const object=await env.BUCKET.get(key,{range:{offset,length}});
 return new Response(object?.body,{status,headers});
}
export async function DELETE(req:Request,{params}:{params:Promise<{key:string}>}) {
 if(unsafeRequest(req)) return new Response('Forbidden',{status:403});
 const {key}=await params;
 if(!valid(key)||!env.BUCKET) return new Response('Not found',{status:404});
 const archive=await loadArchive();
 if(archive.tracks.some((t:{audio:{key:string}[]})=>t.audio.some(a=>a.key===key))) return Response.json({error:'사용 중인 음원은 곡 편집에서 삭제해 주세요.'},{status:409});
 await env.BUCKET.delete(key);return Response.json({ok:true});
}

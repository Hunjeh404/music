import { env } from 'cloudflare:workers';
import { unsafeRequest } from '../../../lib/server-archive';
export async function POST(req:Request) {
 if(unsafeRequest(req)) return new Response('Forbidden',{status:403});
 if(!env.BUCKET) return Response.json({error:'음원 저장소에 연결되지 않았습니다.'},{status:503});
 const size=Number(req.headers.get('content-length')||req.headers.get('x-file-size')||0);
 if(!size||size>100*1024*1024) return Response.json({error:'음원은 파일당 100MB까지 업로드할 수 있습니다.'},{status:413});
 const type=req.headers.get('content-type')||'application/octet-stream';
 const filename=decodeURIComponent(req.headers.get('x-file-name')||'audio');
 if(!/\.(mp3|wav|flac|m4a|aac|ogg|opus|aiff|aif|webm)$/i.test(filename)) return Response.json({error:'지원하는 음원 파일을 선택해 주세요.'},{status:400});
 const key=crypto.randomUUID();
 try {
 await env.BUCKET.put(key,req.body,{httpMetadata:{contentType:type},customMetadata:{name:filename}});
 return Response.json({key,name:filename,size,type});
 } catch { return Response.json({error:'음원을 업로드하지 못했습니다. 다시 시도해 주세요.'},{status:500}); }
}

import { env } from 'cloudflare:workers';
import { z } from 'zod';
import { loadArchive, unsafeRequest } from '../../../lib/server-archive';
export const dynamic = 'force-dynamic';
const audio = z.object({key:z.string().uuid(),name:z.string().max(512),size:z.number().min(0),type:z.string().max(128)});
const track = z.object({id:z.string().max(100),title:z.string().trim().min(1).max(500),albumType:z.enum(['','EP','LP','SP']),number:z.string().max(100),albumName:z.string().max(500),youtube:z.string().max(2048).refine(v=>!v||/^https?:\/\//i.test(v),'올바른 주소를 입력해 주세요.'),isrc:z.string().max(200),styles:z.array(z.object({id:z.string().max(100),text:z.string().max(100000),label:z.string().max(300)})).max(200),lyrics:z.string().max(200000),lyricsPrompt:z.string().max(100000),audio:z.array(audio).max(100),sections:z.array(z.enum(['audio','youtube','isrc','style','lyrics'])).max(5).refine(v=>new Set(v).size===v.length),latestRank:z.number().finite()});
const schema=z.object({revision:z.number().int().positive(),tracks:z.array(track).max(2000).refine(t=>new Set(t.map(s=>s.id)).size===t.length)});
export async function GET() {
 try { return Response.json(await loadArchive(),{headers:{'Cache-Control':'no-store'}}); }
 catch { return Response.json({error:'작업물을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'},{status:500}); }
}
export async function PUT(req:Request) {
 if(unsafeRequest(req)) return new Response('Forbidden',{status:403});
 try {
 const body=await req.text();
 if(body.length>4000000) return Response.json({error:'저장할 내용이 너무 큽니다.'},{status:413});
 const parsed=schema.safeParse(JSON.parse(body));
 if(!parsed.success) return Response.json({error:'입력 내용을 확인해 주세요. '+parsed.error.issues[0].message},{status:400});
 const {tracks,revision}=parsed.data;
 const before=await loadArchive();
 const result=await env.DB!.prepare('UPDATE music_archive SET payload = ?, revision = revision + 1 WHERE id = ? AND revision = ?').bind(JSON.stringify(tracks),'main',revision).run();
 if(!result.meta.changes) return Response.json({error:'다른 화면에서 작업물이 변경되었습니다. 편집 내용을 복사해 두고 새로고침해 주세요.'},{status:409});
 const retained=new Set(tracks.flatMap(t=>t.audio.map(a=>a.key)));
 const removed=before.tracks.flatMap((t:{audio:{key:string}[]})=>t.audio.map(a=>a.key)).filter((k:string)=>!retained.has(k));
 // Save metadata first; best-effort cleanup cannot turn a successful save into a retry.
 if(removed.length&&env.BUCKET) try { await env.BUCKET.delete(removed); } catch { /* recoverable storage cleanup */ }
 return Response.json({revision:revision+1});
 } catch { return Response.json({error:'저장하지 못했습니다. 편집 내용은 유지됩니다. 다시 시도해 주세요.'},{status:500}); }
}

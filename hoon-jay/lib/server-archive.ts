import { env } from 'cloudflare:workers';
import seed from './seed.json';
export async function loadArchive() {
 if (!env.DB) throw new Error('저장소에 연결되지 않았습니다.');
 await env.DB.prepare('INSERT OR IGNORE INTO music_archive (id, payload, revision) VALUES (?, ?, 1)').bind('main',JSON.stringify(seed)).run();
 const row = await env.DB.prepare('SELECT payload, revision FROM music_archive WHERE id = ?').bind('main').first<{payload:string;revision:number}>();
 if(!row) throw new Error('작업물을 불러오지 못했습니다.');
 return { tracks: JSON.parse(row.payload).map(({ status: _removedStatus, ...track }: {status?:unknown;[key:string]:unknown}) => track), revision: row.revision };
}
export function unsafeRequest(req: Request) { return req.headers.get('sec-fetch-site')==='cross-site'; }

import { createClient } from '@supabase/supabase-js';
import type { ArchiveBackend } from '../lib/archive-backend';
import type { Track } from '../lib/archive';

export const supabase = createClient(
  'https://rxzqlopkrlftbkzxrqmd.supabase.co',
  'sb_publishable_bclbp7IfVuBQpzEFB-yJ5w_LhzyO0yo',
  { auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'kaylastudio-auth-v1',
  } },
);

const audio = supabase.storage.from('hoon-jay-audio');

async function discardAudio(keys: string[]) {
  if (keys.length) await audio.remove(keys);
}

export const pagesArchiveBackend: ArchiveBackend = {
  async load() {
    const { data, error } = await supabase.from('hoon_jay_archive')
      .select('payload, revision').eq('id', 'main').single();
    if (error) throw new Error('곡 목록을 불러올 수 없습니다.');
    return { tracks: data.payload as Track[], revision: data.revision as number };
  },
  async save(tracks, previous) {
    const { data, error } = await supabase.from('hoon_jay_archive')
      .update({ payload: tracks, revision: previous.revision + 1 })
      .eq('id', 'main').eq('revision', previous.revision)
      .select('revision').maybeSingle();
    if (error) throw new Error('편집 내용을 저장하지 못했습니다.');
    if (!data) throw new Error('다른 화면에서 곡 목록이 변경되었습니다. 편집 내용을 복사한 다음 새로고침해 주세요.');

    const retained = new Set(tracks.flatMap(track => track.audio.map(file => file.key)));
    const removed = previous.tracks.flatMap(track => track.audio.map(file => file.key)).filter(key => !retained.has(key));
    void discardAudio(removed);
    return data.revision as number;
  },
  async upload(file) {
    const key = crypto.randomUUID();
    const type = file.type || 'application/octet-stream';
    const { error } = await audio.upload(key, file, { contentType: type, upsert: false });
    if (error) throw new Error('음원을 업로드할 수 없습니다. 파일 크기와 연결 상태를 확인해 주세요.');
    return { key, name: file.name, size: file.size, type };
  },
  discard: discardAudio,
  async audioBlob(key) {
    const { data, error } = await audio.download(key);
    if (error || !data) throw new Error('음원을 불러올 수 없습니다.');
    return data;
  },
};

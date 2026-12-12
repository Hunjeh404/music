import type { AudioFile, Track } from './archive';

export type ArchiveSnapshot = { tracks: Track[]; revision: number };

export interface ArchiveBackend {
  load(): Promise<ArchiveSnapshot>;
  save(tracks: Track[], previous: ArchiveSnapshot): Promise<number>;
  upload(file: File): Promise<AudioFile>;
  discard(keys: string[]): Promise<void>;
  audioHref?(key: string, download?: boolean): string;
  audioBlob?(key: string): Promise<Blob>;
}

async function jsonResponse<T>(response: Response): Promise<T> {
  const body = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(body.error || '작업을 완료하지 못했습니다.');
  return body;
}

export const sitesArchiveBackend: ArchiveBackend = {
  async load() {
    return jsonResponse<ArchiveSnapshot>(await fetch('/api/archive', { cache: 'no-store' }));
  },
  async save(tracks, previous) {
    const result = await jsonResponse<{ revision: number }>(await fetch('/api/archive', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tracks, revision: previous.revision }),
    }));
    return result.revision;
  },
  async upload(file) {
    return jsonResponse<AudioFile>(await fetch('/api/audio', {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
        'X-File-Size': String(file.size),
      },
      body: file,
    }));
  },
  async discard(keys) {
    await Promise.allSettled(keys.map(key => fetch('/api/audio/' + key, { method: 'DELETE' })));
  },
  audioHref(key, download = false) {
    return '/api/audio/' + key + (download ? '?download' : '');
  },
};

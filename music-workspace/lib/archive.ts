export const sectionLabels = { audio: '음원', youtube: '유튜브 주소', isrc: 'ISRC', style: '스타일 프롬프트', lyrics: '가사' } as const;
export type Section = keyof typeof sectionLabels;
export type AudioFile = { key: string; name: string; size: number; type: string };
export type StyleVersion = { id: string; text: string; label: string };
export type Track = {
 id: string; title: string; albumType: ''|'EP'|'LP'|'SP'; number: string; albumName: string;
 youtube: string; isrc: string; styles: StyleVersion[]; lyrics: string; lyricsPrompt: string;
 audio: AudioFile[]; sections: Section[]; latestRank: number;
};
export function plainLyrics(text: string) {
 return text.replace(/\[[^\]]*\]/g, '').split('\n').map(l=>l.trimEnd()).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
export function copyBlock(track: Pick<Track,'title'>, body: string) { return `[${track.title}]\n\n${body.trim()}`.trimEnd(); }
export function lyricsBlock(track: Track, includePrompts = false) {
 return copyBlock(track, includePrompts ? [track.lyricsPrompt,track.lyrics].filter(Boolean).join('\n\n') : plainLyrics(track.lyrics));
}
export function sortedTracks(tracks: Track[], mode: string) { return mode==='latest' ? [...tracks].sort((a,b)=>b.latestRank-a.latestRank) : [...tracks]; }

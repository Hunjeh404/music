import assert from 'node:assert/strict';
import fs from 'node:fs';
import { plainLyrics, lyricsBlock, sortedTracks } from '../lib/archive.ts';

const seed = JSON.parse(fs.readFileSync(new URL('../lib/seed.json', import.meta.url), 'utf8'));
assert.deepEqual(seed, []);

const first = { title: '예시곡 1', latestRank: 1, lyricsPrompt: '가사 작성 지시', lyrics: '[Verse]\n본문' };
const second = { title: '예시곡 2', latestRank: 2, lyricsPrompt: '', lyrics: '둘째 곡 본문' };
assert.deepEqual(sortedTracks([first, second], 'latest'), [second, first]);
assert.deepEqual(sortedTracks([first, second], 'manual'), [first, second]);
assert.equal(plainLyrics('[Verse]\n첫 줄\n\n[Chorus]\n(코러스)\n끝'), '첫 줄\n\n(코러스)\n끝');
assert.equal(lyricsBlock(first), '[예시곡 1]\n\n본문');
assert.equal(lyricsBlock(first, true), '[예시곡 1]\n\n가사 작성 지시\n\n[Verse]\n본문');
console.log('Verified empty seed, song ordering, and lyrics copy formats.');

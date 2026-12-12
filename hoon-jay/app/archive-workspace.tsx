'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { ArchiveBackend, ArchiveSnapshot } from '../lib/archive-backend';
import { ArrowDown, ArrowUp, Check, ChevronDown, Clipboard, Copy, Disc3, Download, FileText, Headphones, History, LoaderCircle, Music2, Pencil, Plus, Search, Trash2, Upload, X, TvMinimalPlay as Youtube } from 'lucide-react';
import type { AudioFile, Section, Track } from '../lib/archive';
import { copyBlock, lyricsBlock, sectionLabels, sortedTracks } from '../lib/archive';

const sections = Object.keys(sectionLabels) as Section[];
const iconFor = {audio:Headphones,youtube:Youtube,isrc:Disc3,style:History,lyrics:FileText};
const albumFilters = [
 { value: 'all', label: '전체' },
 { value: 'EP', label: 'EP' },
 { value: 'LP', label: 'LP' },
 { value: 'SP', label: 'SP' },
 { value: 'empty', label: '미입력' },
] as const;
function SectionIcon({name}:{name:Section}) { const Icon=iconFor[name];return <Icon size={16}/>; }
function AudioPlayer({ file, backend }: { file: AudioFile; backend: ArchiveBackend }) {
 const [blob, setBlob] = useState<Blob|null>(null);
 const [objectUrl, setObjectUrl] = useState('');
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState('');

 useEffect(() => {
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  setObjectUrl(url);
  return () => URL.revokeObjectURL(url);
 }, [blob]);

 const source = backend.audioHref?.(file.key) || objectUrl;
 const download = backend.audioHref?.(file.key, true) || objectUrl;

 async function openAudio() {
  if (!backend.audioBlob || loading) return;
  setLoading(true);
  setError('');
  try {
   setBlob(await backend.audioBlob(file.key));
  } catch {
   setError('음원을 불러올 수 없습니다.');
  } finally {
   setLoading(false);
  }
 }

 return <div className="audio-file">
  <div className="file-line">
   <Music2 size={16}/><span>{file.name}</span><small>{(file.size/1048576).toFixed(1)} MB</small>
   {download&&<a href={download} download={file.name} aria-label={file.name+' 다운로드'}><Download size={16}/></a>}
  </div>
  {source ? <audio controls preload="none" src={source}/> :
   <button className="text-button" disabled={loading} onClick={()=>void openAudio()}>{loading ? '불러오는 중…' : '음원 열기'}</button>}
  {error&&<p className="edit-error" role="alert">{error}</p>}
 </div>;
}

export default function ArchiveWorkspace({ backend, editable = true, accountAction }: {
 backend: ArchiveBackend;
 editable?: boolean;
 accountAction?: ReactNode;
}) {
 const [archive,setArchive]=useState<ArchiveSnapshot|null>(null),[loadError,setLoadError]=useState('');
 const [albumFilter,setAlbumFilter]=useState('all'),[query,setQuery]=useState(''),[sort,setSort]=useState('latest');
 const [expanded,setExpanded]=useState<Set<string>>(new Set()),[draft,setDraft]=useState<Track|null>(null),[isNew,setIsNew]=useState(false);
 const [busy,setBusy]=useState(false),[uploading,setUploading]=useState(false),[toast,setToast]=useState(''),[editError,setEditError]=useState('');
 const [confirm,setConfirm]=useState<{message:string;action:()=>void}|null>(null),[clipboardFallback,setClipboardFallback]=useState<string|null>(null);
 const uploads=useRef<string[]>([]),fileInput=useRef<HTMLInputElement>(null),searchRef=useRef<HTMLInputElement>(null),toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 function notify(message:string){setToast(message);if(toastTimer.current)clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3000);}
 async function load(){setLoadError('');try{setArchive(await backend.load());}catch(e){setLoadError((e as Error).message||'작업물을 불러오지 못했습니다.');}}
 useEffect(()=>{void load();if(location.hash.startsWith('#track-')){try{setExpanded(new Set([decodeURIComponent(location.hash.slice(7))]));}catch{ /* invalid link */ }}try{if(localStorage.getItem('music-archive-sort-v1')==='manual')setSort('manual');}catch{}},[]);
 useEffect(()=>{if(archive)try{localStorage.setItem('music-archive-sort-v1',sort);}catch{}},[sort,archive]);
 useEffect(()=>{
  if(!draft&&!confirm&&clipboardFallback===null)return;
  const previous=document.activeElement as HTMLElement|null;
  const keydown=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();if(confirm)setConfirm(null);else if(clipboardFallback!==null)setClipboardFallback(null);else closeEditor();return;}
   if(e.key!=='Tab')return;
   const dialogs=document.querySelectorAll('[role=dialog],[role=alertdialog]'),root=dialogs[dialogs.length-1];
   const controls=Array.from(root?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([hidden]),textarea,select,a[href]')||[]).filter(el=>el.getClientRects().length);
   const first=controls[0],last=controls[controls.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  };
  document.addEventListener('keydown',keydown);
  return()=>{document.removeEventListener('keydown',keydown);if(previous?.isConnected)previous.focus();};
 },[Boolean(draft),Boolean(confirm),clipboardFallback!==null,busy,uploading]);
 useEffect(()=>{if(!draft&&!confirm&&clipboardFallback===null)return;const prev=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=prev;};},[draft,confirm,clipboardFallback]);
 useEffect(()=>{const handler=(e:BeforeUnloadEvent)=>{if(draft){e.preventDefault();e.returnValue='';}};window.addEventListener('beforeunload',handler);return()=>window.removeEventListener('beforeunload',handler);},[draft]);
 const all=useMemo(()=>sortedTracks(archive?.tracks||[],sort),[archive,sort]);
 const visible=all.filter(t=>(albumFilter==='all'||(albumFilter==='empty'?!t.albumType:t.albumType===albumFilter))&&[t.title,t.albumName,t.lyrics,t.isrc].join(' ').toLowerCase().includes(query.toLowerCase()));
 const trackCount=archive?.tracks.length||0;
 const albumCounts = { all: trackCount, EP: 0, LP: 0, SP: 0, empty: 0 };
 for (const track of all) albumCounts[track.albumType || 'empty']++;
 const hasFilter = Boolean(query) || albumFilter !== 'all';
 function resetFilters() {
  setQuery('');
  setAlbumFilter('all');
 }
 async function copy(text:string){try{await navigator.clipboard.writeText(text);notify('복사했습니다.');}catch{setClipboardFallback(text);}}
 function sectionText(t:Track,s:Section) {
  switch (s) {
   case 'lyrics': return lyricsBlock(t,true);
   case 'audio': {
    const link = new URL(location.href);
    link.hash = 'track-' + encodeURIComponent(t.id);
    return copyBlock(t,t.audio.map(file => {
     const source = backend.audioHref?.(file.key);
     return file.name + '\n' + (source ? new URL(source, location.origin).href : link.href);
    }).join('\n\n'));
   }
   case 'style': return copyBlock(t,t.styles.map((v,i)=>`${v.label||`버전 ${i+1}`}\n${v.text}`).join('\n\n'));
   default: return copyBlock(t,t[s]);
  }
 }
 async function persist(tracks:Track[]) {
  if(!archive||busy||!editable) return false;
  setBusy(true);
  try {
   const revision = await backend.save(tracks, archive);
   setArchive({tracks,revision});
   return true;
  } catch(e) {
   const message = (e as Error).message;
   setEditError(message);
   notify(message);
   return false;
  } finally {
   setBusy(false);
  }
 }
 function toggle(id:string){setExpanded(prev=>{const s=new Set(prev);s.has(id)?s.delete(id):s.add(id);return s;});}
 function startEdit(t:Track,newTrack=false){if(!editable)return;setDraft(structuredClone(t));setIsNew(newTrack);setEditError('');uploads.current=[];}
 function add(){startEdit({id:crypto.randomUUID(),title:'',albumType:'',number:'',albumName:'',youtube:'',isrc:'',styles:[],lyrics:'',lyricsPrompt:'',audio:[],sections:[...sections],latestRank:Math.max(0,...all.map(t=>t.latestRank))+1},true);}
 function cleanupUploads(){void backend.discard(uploads.current);uploads.current=[];}
 function closeEditor(){if(busy||uploading)return;setConfirm({message:'편집을 취소하시겠습니까? 저장하지 않은 내용은 사라집니다.',action:()=>{cleanupUploads();setDraft(null);}});}
 async function save(){if(!draft||!archive)return;if(!draft.title.trim()){setEditError('제목을 입력해 주세요.');return;}if(draft.youtube&&!/^https?:\/\//i.test(draft.youtube)){setEditError('유튜브 주소는 https://로 시작하는 주소를 입력해 주세요.');return;}
 const value={...draft,title:draft.title.trim()};const next=isNew?[value,...archive.tracks]:archive.tracks.map(t=>t.id===draft.id?value:t);
 if(await persist(next)){const used=new Set(value.audio.map(a=>a.key));void backend.discard(uploads.current.filter(key=>!used.has(key)));uploads.current=[];setDraft(null);setExpanded(prev=>new Set([...prev,value.id]));notify('저장했습니다.');}}
 async function removeTrack(t:Track){setConfirm({message:`‘${t.title}’ 곡과 등록된 음원을 삭제하시겠습니까?`,action:()=>{void (async()=>{if(archive&&await persist(archive.tracks.filter(x=>x.id!==t.id)))notify('곡을 삭제했습니다.');})();}});}
 async function moveTrack(id:string,dir:number){if(!archive)return;const next=[...all],i=next.findIndex(t=>t.id===id),j=i+dir;if(j<0||j>=next.length)return;[next[i],next[j]]=[next[j],next[i]];if(await persist(next)){setSort('manual');notify('순서를 저장했습니다.');}}
 function patch(value:Partial<Track>){setDraft(prev=>prev?{...prev,...value}:prev);}
 function moveSection(s:Section,dir:number){if(!draft)return;const next=[...draft.sections],i=next.indexOf(s),j=i+dir;if(j<0||j>=next.length)return;[next[i],next[j]]=[next[j],next[i]];patch({sections:next});}
 function removeSection(s:Section){if(!draft)return;setConfirm({message:`‘${sectionLabels[s]}’ 항목과 입력 내용을 삭제하시겠습니까? 저장할 때 반영됩니다.`,action:()=>{const empty:Partial<Track>=s==='style'?{styles:[]}:s==='audio'?{audio:[]}:s==='lyrics'?{lyrics:'',lyricsPrompt:''}:{[s]:''};patch({...empty,sections:draft.sections.filter(x=>x!==s)});}});}
 async function upload(files:FileList|null){if(!files||!draft)return;setUploading(true);setEditError('');try{for(const file of Array.from(files)){if(file.size>100*1048576)throw Error('음원은 파일당 100MB까지 업로드할 수 있습니다.');const d=await backend.upload(file);uploads.current.push(d.key);setDraft(prev=>prev?{...prev,audio:[...prev.audio,d]}:prev);}}catch(e){setEditError((e as Error).message);}finally{setUploading(false);if(fileInput.current)fileInput.current.value='';}}
 function moveAudio(index:number,dir:number){if(!draft)return;const next=[...draft.audio],j=index+dir;if(j<0||j>=next.length)return;[next[index],next[j]]=[next[j],next[index]];patch({audio:next});}
 function exportBackup(){if(!archive)return;const blob=new Blob([JSON.stringify(archive.tracks,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='music-archive.json';a.click();URL.revokeObjectURL(a.href);notify('작업물 정보를 내보냈습니다. 음원 파일은 각 곡에서 다운로드할 수 있습니다.');}

 return <div className="app-shell">
  <header className="masthead">
   <div className="masthead-inner">
    <div className="wordmark"><Disc3 aria-hidden="true"/>Hoon-jay</div>
    <div className="masthead-tools">
     <span className="save-status" role="status">{busy ? '저장 중…' : loadError ? '연결 오류' : archive ? '저장됨' : '연결 중…'}</span>
     <button className="icon-button" onClick={exportBackup} disabled={!archive} title="작업물 내보내기" aria-label="작업물 정보 내보내기">
      <Download aria-hidden="true"/>
     </button>
     {accountAction}
    </div>
   </div>
  </header>

  <main className="main-content">
   <div className="page-title">
    <h1>음악 작업실</h1>
    <div className="header-actions">
     <button className="button" onClick={()=>void copy(all.map(t=>lyricsBlock(t)).join('\n\n\n'))} disabled={!archive||!all.length}>
      <Copy aria-hidden="true"/>전체 가사 복사
     </button>
     {editable&&<button className="button primary" onClick={add} disabled={!archive||busy}><Plus aria-hidden="true"/>곡 추가</button>}
    </div>
   </div>

   <div className="workbench">
    <nav className="album-index" aria-labelledby="album-index-title">
     <h2 id="album-index-title">앨범 구분</h2>
     <ul className="album-nav">
      {albumFilters.map(({value, label}) =>
       <li key={value}>
        <button type="button" aria-pressed={albumFilter===value} onClick={()=>value==='all' ? resetFilters() : setAlbumFilter(value)}>
         <span>{label}</span>{archive&&<span className="album-count">{albumCounts[value]}</span>}
        </button>
       </li>
      )}
     </ul>
    </nav>

    <div className="track-index">
     <div className="toolbar">
      <div className="search" role="search">
       <Search aria-hidden="true"/>
       <input ref={searchRef} type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="제목, 앨범, 가사 검색" aria-label="작업물 검색"/>
       {query&&<button className="icon-button" onClick={()=>{setQuery('');searchRef.current?.focus();}} aria-label="검색어 지우기"><X aria-hidden="true"/></button>}
      </div>
      <div className="toolbar-right">
       <button className="text-button collapse-all" disabled={!expanded.size} onClick={()=>setExpanded(new Set())}>모두 접기</button>
       <div className="sort-select">
        <select value={sort} onChange={e=>setSort(e.target.value)} aria-label="정렬 방식">
         <option value="latest">최신순</option>
         <option value="manual">직접 정렬</option>
        </select>
        <ChevronDown aria-hidden="true"/>
       </div>
      </div>
     </div>

     {loadError ? <div className="error-state"><p>{loadError}</p><button className="button" onClick={()=>void load()}>다시 불러오기</button></div>
      : !archive ? <div className="loading" role="status"><LoaderCircle className="spin" aria-hidden="true"/>작업물을 불러오는 중입니다.</div>
      : <div className="track-table" role="table" aria-label="음악 작업물 목록">
       <div className="table-head table-grid" role="row">
        <div role="columnheader">구분 · 번호</div>
        <div role="columnheader">곡 제목</div>
        <div role="columnheader" className="album-name">앨범 이름</div>
        <div role="columnheader" className="actions-header">작업</div>
       </div>
       {visible.map(track => {
        const isOpen = expanded.has(track.id);
        const albumName = track.albumName || (track.albumType === 'SP' ? track.title : '');
        const detailId = 'detail-' + track.id;
        return <div className={isOpen ? 'track is-open' : 'track'} key={track.id} role="rowgroup">
         <div className="table-grid track-row" role="row">
          <div className="catalogue-code" role="cell">
           <span>{track.albumType}</span><span>{track.number}</span>
           {!track.albumType&&!track.number&&<span aria-label="미입력">—</span>}
          </div>
          <div role="cell" className="title-cell">
           <button className="track-title" onClick={()=>toggle(track.id)} aria-expanded={isOpen} aria-controls={isOpen ? detailId : undefined}>
            {track.title}
           </button>
           {albumName&&albumName!==track.title&&<span className="track-album-mobile">{albumName}</span>}
          </div>
          <div className="album-name" role="cell" title={albumName}>{albumName}</div>
          <div className="row-actions" role="cell">
           {editable&&<button className="icon-button" title="편집" aria-label={track.title+' 편집'} onClick={()=>startEdit(track)} disabled={busy}><Pencil aria-hidden="true"/></button>}
           <button className="icon-button expand-button" aria-label={track.title+(isOpen ? ' 접기' : ' 펼치기')} onClick={()=>toggle(track.id)} aria-expanded={isOpen} aria-controls={isOpen ? detailId : undefined}><ChevronDown aria-hidden="true"/></button>
          </div>
         </div>
         {isOpen&&<div role="row">
          <div id={detailId} className="track-detail" role="cell" aria-colspan={4}>
           {editable&&<div className="detail-actions" role="group" aria-label={track.title+' 관리'}>
            <button className="text-button" disabled={busy||all[0]?.id===track.id} onClick={()=>void moveTrack(track.id,-1)}><ArrowUp aria-hidden="true"/>위로</button>
            <button className="text-button" disabled={busy||all[all.length-1]?.id===track.id} onClick={()=>void moveTrack(track.id,1)}><ArrowDown aria-hidden="true"/>아래로</button>
            <button className="text-button" disabled={busy} onClick={()=>startEdit(track)}><Pencil aria-hidden="true"/>편집</button>
            <button className="icon-button danger" aria-label={track.title+' 삭제'} disabled={busy} onClick={()=>void removeTrack(track)}><Trash2 aria-hidden="true"/></button>
           </div>}
           <div className="detail-grid">
            {track.sections.map(section=><section className={'section section-'+section} key={section}>
             <div className="section-heading">
              <h3>{sectionLabels[section]}{section==='style'&&track.styles.length>0&&<span className="version-count">{track.styles.length}개 버전</span>}</h3>
              <button className="copy-small" onClick={()=>void copy(sectionText(track,section))} aria-label={track.title+' '+sectionLabels[section]+' 복사'}><Copy aria-hidden="true"/>{section==='lyrics' ? '프롬프트 포함' : '복사'}</button>
             </div>
             {section==='audio' ? (track.audio.length ? track.audio.map(file=><AudioPlayer file={file} backend={backend} key={file.key}/>) : <div className="section-content">{editable ? <button className="text-button" onClick={()=>startEdit(track)}><Plus aria-hidden="true"/>음원 추가</button> : <span className="empty-value">미등록</span>}</div>)
              : section==='youtube' ? (track.youtube ? <a className="external-link section-content" href={track.youtube} target="_blank" rel="noopener noreferrer"><Youtube aria-hidden="true"/>{track.youtube}</a> : <p className="empty-value section-content">미등록</p>)
              : section==='isrc' ? <p className={track.isrc ? 'isrc-value section-content' : 'empty-value section-content'}>{track.isrc||'미등록'}</p>
              : section==='style' ? (track.styles.length ? <div className="style-history">
               {[...track.styles].reverse().map(version=><details key={version.id} open={version.id===track.styles[track.styles.length-1]?.id}>
                <summary>
                 {version.label||'버전 '+(track.styles.indexOf(version)+1)}
                 <button className="copy-small" onClick={e=>{e.preventDefault();void copy(copyBlock(track,version.text));}} aria-label={track.title+' '+(version.label||'스타일 버전')+' 복사'}><Copy aria-hidden="true"/></button>
                </summary>
                <pre>{version.text}</pre>
               </details>)}
              </div> : <p className="empty-value section-content">미등록</p>)
              : <>
               {track.lyricsPrompt&&<details className="lyrics-prompt"><summary>가사 프롬프트</summary><pre>{track.lyricsPrompt}</pre><button className="copy-small" onClick={()=>void copy(copyBlock(track,track.lyricsPrompt))}>프롬프트 복사</button></details>}
               {track.lyrics ? <pre className="lyrics-text">{track.lyrics}</pre> : <p className="empty-value section-content">미등록</p>}
               <div className="lyrics-actions"><button className="copy-lyrics" onClick={()=>void copy(lyricsBlock(track))}><Clipboard aria-hidden="true"/>가사만 복사</button></div>
              </>}
            </section>)}
           </div>
           {editable&&!track.sections.length&&<button className="button" onClick={()=>startEdit(track)}><Plus aria-hidden="true"/>내용 추가</button>}
          </div>
         </div>}
        </div>;
       })}
       {visible.length===0&&<div className="empty-results" role="row">
        <div role="cell" aria-colspan={4}>
         <p>{hasFilter ? '조건에 맞는 곡이 없습니다.' : '등록된 곡이 없습니다.'}</p>
         {hasFilter
          ? <button className="text-button" onClick={resetFilters}>전체 곡 보기</button>
          : editable && <button className="text-button" disabled={busy} onClick={add}><Plus aria-hidden="true"/>첫 곡 추가</button>}
        </div>
       </div>}
      </div>}

     {archive&&<footer className="list-footer" aria-live="polite">{hasFilter ? visible.length+' / '+trackCount : trackCount}곡</footer>}
    </div>
   </div>
  </main>
  {draft&&<div className="modal-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)closeEditor();}}><section className="editor-modal" role="dialog" aria-modal="true" aria-labelledby="editor-title"><header className="modal-header"><h2 id="editor-title">{isNew?'새 곡 추가':'곡 편집'}</h2><button className="icon-button" aria-label="편집 닫기" disabled={busy||uploading} onClick={closeEditor}><X/></button></header><div className="editor-body"><div className="metadata-fields"><label className="title-input">제목<input autoFocus value={draft.title} onChange={e=>patch({title:e.target.value})}/></label><label>앨범 구분<select value={draft.albumType} onChange={e=>patch({albumType:e.target.value as Track['albumType']})}><option value="">미입력</option><option>EP</option><option>LP</option><option>SP</option></select></label><label>번호<input value={draft.number} onChange={e=>patch({number:e.target.value})}/></label><label className="album-input">앨범 이름{draft.albumType==='SP'&&<small>싱글은 비워두면 곡 제목으로 표시됩니다.</small>}<input value={draft.albumName} onChange={e=>patch({albumName:e.target.value})}/></label></div>
   {draft.sections.map((s,i)=><section className="edit-section" key={s}><div className="edit-section-header"><h3><SectionIcon name={s}/>{sectionLabels[s]}</h3><div><button className="icon-button" aria-label={`${sectionLabels[s]} 위로 이동`} disabled={!i||uploading} onClick={()=>moveSection(s,-1)}><ArrowUp size={14}/></button><button className="icon-button" aria-label={`${sectionLabels[s]} 아래로 이동`} disabled={i===draft.sections.length-1||uploading} onClick={()=>moveSection(s,1)}><ArrowDown size={14}/></button><button className="icon-button danger" aria-label={`${sectionLabels[s]} 항목 삭제`} disabled={uploading} onClick={()=>removeSection(s)}><Trash2 size={14}/></button></div></div>
    {s==='audio'?<>{draft.audio.map((f,index)=><div className="edit-audio" key={f.key}><AudioPlayer file={f} backend={backend}/><div className="audio-controls"><button className="icon-button" aria-label={`${f.name} 위로`} disabled={index===0||uploading} onClick={()=>moveAudio(index,-1)}><ArrowUp size={14}/></button><button className="icon-button" aria-label={`${f.name} 아래로`} disabled={index===draft.audio.length-1||uploading} onClick={()=>moveAudio(index,1)}><ArrowDown size={14}/></button><button className="icon-button danger" aria-label={`${f.name} 삭제`} disabled={uploading} onClick={()=>patch({audio:draft.audio.filter(a=>a.key!==f.key)})}><Trash2 size={14}/></button></div></div>)}<button className="upload-area" disabled={uploading||busy} onClick={()=>fileInput.current?.click()}>{uploading?<LoaderCircle size={21} className="spin"/>:<Upload size={21}/>}<span>{uploading?'업로드 중…':'음원 파일 선택'}</span><small>MP3, WAV, FLAC, M4A 등 · 파일당 최대 100MB</small></button><input hidden ref={fileInput} type="file" multiple accept="audio/*,.flac,.m4a,.aiff,.aif" onChange={e=>void upload(e.target.files)}/></>:s==='youtube'?<input aria-label="유튜브 주소 입력" value={draft.youtube} onChange={e=>patch({youtube:e.target.value})} placeholder="https://www.youtube.com/watch?v=…"/>:s==='isrc'?<input aria-label="ISRC 입력" value={draft.isrc} onChange={e=>patch({isrc:e.target.value})}/>:s==='style'?<div className="edit-style">{draft.styles.map((v,index)=><div className="style-version" key={v.id}><div className="version-header"><span className="version-index">{String(index+1).padStart(2,'0')}</span><input aria-label={`스타일 버전 ${index+1} 이름`} value={v.label} placeholder={`버전 ${index+1}`} onChange={e=>patch({styles:draft.styles.map(x=>x.id===v.id?{...x,label:e.target.value}:x)})}/><button className="icon-button" aria-label={`스타일 버전 ${index+1} 위로`} disabled={!index} onClick={()=>{const a=[...draft.styles];[a[index],a[index-1]]=[a[index-1],a[index]];patch({styles:a});}}><ArrowUp size={14}/></button><button className="icon-button" aria-label={`스타일 버전 ${index+1} 아래로`} disabled={index===draft.styles.length-1} onClick={()=>{const a=[...draft.styles];[a[index],a[index+1]]=[a[index+1],a[index]];patch({styles:a});}}><ArrowDown size={14}/></button><button className="icon-button danger" aria-label={`스타일 버전 ${index+1} 삭제`} onClick={()=>setConfirm({message:'이 스타일 프롬프트 버전을 삭제하시겠습니까?',action:()=>patch({styles:draft.styles.filter(x=>x.id!==v.id)})})}><Trash2 size={14}/></button></div><textarea aria-label={`스타일 버전 ${index+1} 내용`} rows={4} value={v.text} onChange={e=>patch({styles:draft.styles.map(x=>x.id===v.id?{...x,text:e.target.value}:x)})}/></div>)}<button className="button" onClick={()=>patch({styles:[...draft.styles,{id:crypto.randomUUID(),label:'',text:''}]})}><Plus size={14}/>{draft.styles.length?'다음 버전 추가':'스타일 프롬프트 추가'}</button><p className="field-hint">가공한 순서대로 버전을 추가하면 이전 프롬프트도 함께 보관됩니다.</p></div>:<div className="lyrics-editor"><label>가사 프롬프트<textarea rows={3} value={draft.lyricsPrompt} onChange={e=>patch({lyricsPrompt:e.target.value})} placeholder="가사 작성 지시나 추가 프롬프트"/></label><label>가사<textarea className="lyrics-textarea" rows={16} value={draft.lyrics} onChange={e=>patch({lyrics:e.target.value})}/></label><p className="field-hint">‘가사만 복사’는 별도 프롬프트와 [Verse], [Chorus] 같은 대괄호 지시문을 제외합니다. 소괄호 가사는 유지됩니다.</p></div>}
   </section>)}{sections.some(s=>!draft.sections.includes(s))&&<div className="add-sections"><span>항목 추가</span>{sections.filter(s=>!draft.sections.includes(s)).map(s=><button className="button" key={s} onClick={()=>patch({sections:[...draft.sections,s]})}><Plus size={14}/>{sectionLabels[s]}</button>)}</div>}
   </div><footer className="modal-footer"><span className="edit-error" role="alert">{editError}</span><div><button className="button" onClick={closeEditor} disabled={busy||uploading}>취소</button><button className="button primary" onClick={()=>void save()} disabled={busy||uploading}>{busy?<LoaderCircle size={15} className="spin"/>:<Check size={15}/>}저장</button></div></footer></section></div>}
  {confirm&&<div className="modal-overlay confirm-overlay"><section className="confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-message"><h3 id="confirm-message">{confirm.message}</h3><div><button className="button" autoFocus onClick={()=>setConfirm(null)}>돌아가기</button><button className="button primary" onClick={()=>{const fn=confirm.action;setConfirm(null);fn();}}>확인</button></div></section></div>}
  {clipboardFallback!==null&&<div className="modal-overlay confirm-overlay"><section className="confirm-modal copy-fallback" role="dialog" aria-modal="true" aria-label="복사할 내용"><h3>아래 내용을 선택해 복사해 주세요.</h3><textarea readOnly autoFocus onFocus={e=>e.target.select()} value={clipboardFallback}/><button className="button" onClick={()=>setClipboardFallback(null)}>닫기</button></section></div>}
  {toast&&<div className="toast" role="status"><Check size={16}/>{toast}</div>}
 </div>;
}

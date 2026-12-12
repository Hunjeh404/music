import {seats,label} from './seats.js';
const $=id=>document.getElementById(id),byKey=new Map(seats.map(s=>[s.key,s]));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
const node=(tag,txt,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=txt;return el};
const button=(title,fn,cls)=>{let el=node('button',title,cls);el.type='button';el.onclick=fn;return el};
export function journal({client,logout,dialog,modal,say,current,openSeat}){
 let visits=[],ready=false,revision=0;
 const query=()=>client.from('concert_visits');
 function badge(){
  const n=visits.filter(v=>v.seat_key===current().key).length;
  $('write').lastChild.textContent=n?'기록 '+n+'건':'기록하기'
 }
 async function reload(){
  let seq=++revision,all=[];
  try{
   for(let start=0;;start+=500){
    const {data,error}=await query().select('*').order('attended_on',{ascending:false}).order('id').range(start,start+499);
    if(error)throw error;
    all.push(...data);if(data.length<500)break
   }
   if(seq===revision){visits=all;ready=true;badge()}
  }catch{if(seq===revision)ready=false}
 }
 function edit(s,v=null){
  dialog(v?'관람 기록 수정':'새 관람 기록','<strong id="place"></strong><form id="visitForm"><label>관람일<input type="date" id="date" required></label><label>공연명<input type="text" id="concert" required maxlength="180" placeholder="공연명을 입력하세요"></label><label>좌석 메모<textarea id="memo" rows="4" maxlength="5000" placeholder="무대 시야, 음향, 난간 위치 등을 적어 보세요."></textarea></label><small>두 계정이 함께 보고 수정할 수 있습니다.</small><p id="failure" role="alert"></p><div class="actions"><button type="button" id="cancel">취소</button><button class="primary" id="save">저장</button></div></form>','journal');
  $('place').textContent=label(s);$('date').value=v?.attended_on||today();$('concert').value=v?.performance||'';$('memo').value=v?.memo||'';
  $('cancel').onclick=()=>list(s);
  $('visitForm').onsubmit=async e=>{
   e.preventDefault();const save=$('save'),err=$('failure');
   const obj={attended_on:$('date').value,performance:$('concert').value.trim(),memo:$('memo').value.trim()};
   if(!obj.performance){err.textContent='공연명을 입력해 주세요.';return}
   save.disabled=true;save.textContent='저장 중…';
   try{
    let req=v?query().update(obj).eq('id',v.id):query().insert({...obj,seat_key:s.key});
    const {data,error}=await req.select().single();if(error||!data)throw error;
    visits=[data,...visits.filter(o=>o.id!==data.id)];badge();if(save.isConnected)list(s)
   }catch{err.textContent='저장하지 못했습니다. 연결과 로그인 상태를 확인해 주세요.';save.disabled=false;save.textContent='다시 저장'}
  }
 }
 async function list(s=null){
  dialog('관람 기록','<div class="logtabs"><button id="here"></button><button id="allLogs">전체 기록</button></div><button class="primary" id="newVisit">＋ 관람 기록 추가</button><div id="entries" aria-live="polite">기록을 불러오는 중입니다.</div><div class="logfoot"><small>두 계정이 함께 쓰는 관람 기록입니다.</small><button id="logout">로그아웃</button></div>','journal');
  const seat=s||current(),entries=$('entries');
  $('here').textContent=label(seat);$(s?'here':'allLogs').className='selected';
  $('here').onclick=()=>list(seat);$('allLogs').onclick=()=>list();
  $('newVisit').onclick=()=>edit(seat);$('logout').onclick=logout;
  await reload();if(!entries.isConnected)return;
  entries.replaceChildren();
  if(!ready){entries.append(button('기록을 불러오지 못했습니다. 다시 시도',()=>list(s)));return}
  let view=visits.filter(v=>!s||v.seat_key===s.key);
  if(!view.length)entries.textContent=s?'이 좌석에 남긴 기록이 없습니다.':'아직 남긴 관람 기록이 없습니다.';
  for(let v of view){
   let place=byKey.get(v.seat_key);if(!place)continue;
   const card=node('article',''),actions=node('div','','rowActions');
   card.append(node('time',v.attended_on.replaceAll('-','. ')),node('h3',v.performance),button(label(place),()=>{modal.close();openSeat(place)},'seatLink'));
   if(v.memo)card.append(node('p',v.memo));
   actions.append(button('수정',()=>edit(place,v)),button('삭제',()=>{
    actions.replaceChildren(node('span','기록을 삭제할까요?'),button('취소',()=>list(s)),button('삭제 확인',async e=>{
     e.currentTarget.disabled=true;
     const {error,data}=await query().delete().eq('id',v.id).select('id');
     if(error||!data?.length){actions.textContent='삭제하지 못했습니다. 목록을 다시 열어 주세요.';return}
     visits=visits.filter(o=>o.id!==v.id);badge();if(actions.isConnected)list(s)
    },'danger'))
   }));card.append(actions);entries.append(card)
  }
 }
 $('logBtn').onclick=()=>list();$('write').onclick=()=>list(current());
 reload();window.addEventListener('focus',()=>{if(!modal.open)reload()});
 return {has:s=>visits.some(v=>v.seat_key===s.key),badge}
}

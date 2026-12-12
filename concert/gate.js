import {client,logout} from './access.js';
import {init} from './seats.js';
const el=id=>document.getElementById(id);
let active=null;
function explain(message,retry=false){
 el('message').textContent=message;el('login').hidden=false;el('retry').hidden=!retry;el('login').disabled=false;
}
el('retry').onclick=()=>location.replace(location.pathname);
el('login').onclick=async()=>{
 el('login').disabled=true;
 try{
 const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});
 if(error)throw error
 }catch{explain('로그인을 시작할 수 없습니다. 연결을 확인해 주세요.',true)}
};
function leave(){document.body.style.visibility='hidden';location.replace(location.pathname)}
async function start(){
 const {data,error}=await client.auth.getSession();
 if(error||!data.session){
  explain(location.search.includes('error')?'로그인을 마치지 못했습니다. 다시 시도해 주세요.':'등록된 두 계정만 이용할 수 있습니다.');return
 }
 const result=await client.from('concert_layout').select('layout').eq('version',1).maybeSingle();
 if(result.error){explain('좌석 정보를 가져오지 못했습니다. 연결을 확인해 주세요.',true);return}
 if(!result.data){explain('이 계정에는 이용 권한이 없습니다. 다른 계정으로 로그인해 주세요.');return}
 init(result.data.layout);
 active=data.session.user.id;
 client.auth.onAuthStateChange((event,s)=>{if(!s||s.user.id!==active)leave()});
 document.addEventListener('visibilitychange',async()=>{
  if(!document.hidden){
   const {data,error}=await client.from('concert_layout').select('version').eq('version',1).maybeSingle();
   if(!error&&!data)leave()
  }
 });
 await import('./main.js?v=solo1');
 el('gate').remove();document.body.classList.remove('locked');
}
start().catch(()=>explain('공연장을 불러오지 못했습니다. 다시 시도해 주세요.',true))

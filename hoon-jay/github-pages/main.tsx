import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Session } from '@supabase/supabase-js';
import { Disc3, LogOut } from 'lucide-react';
import ArchiveWorkspace from '../app/archive-workspace';
import { pagesArchiveBackend, supabase } from './supabase';
import '../app/globals.css';
import './sign-in.css';

type Access = { userId: string; canEdit: boolean } | { userId: string; issue: 'denied' | 'error' };
const studioReturnKey = 'hoon-jay-oauth-return';

function cancelledLogin() {
  const query = new URLSearchParams(window.location.search);
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  return query.has('error') || fragment.has('error') ? '로그인을 완료하지 않았습니다. 다시 시도해 주세요.' : '';
}

function Site() {
  const [session, setSession] = useState<Session|null|undefined>(undefined);
  const [access, setAccess] = useState<Access|null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(cancelledLogin);
  const userId = session?.user.id;

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    void supabase.from('hoon_jay_access').select('can_edit').eq('user_id', userId).maybeSingle()
      .then(({ data, error: problem }) => {
        if (!current) return;
        if (problem) setAccess({ userId, issue: 'error' });
        else if (!data) setAccess({ userId, issue: 'denied' });
        else setAccess({ userId, canEdit: data.can_edit });
      });
    return () => { current = false; };
  }, [userId]);

  async function signOut() {
    const { error: problem } = await supabase.auth.signOut({ scope: 'local' });
    if (problem) {
      setError('로그아웃을 완료하지 못했습니다. 다시 시도해 주세요.');
      return false;
    }
    setAccess(null);
    setSession(null);
    return true;
  }

  async function signIn() {
    setStarting(true);
    setError('');
    try {
      if (session && !await signOut()) return;
      sessionStorage.setItem(studioReturnKey, String(Date.now()));
      const redirectTo = new URL('/', window.location.origin).href;
      const { error: problem } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, queryParams: { prompt: 'select_account' } },
      });
      if (problem) throw problem;
    } catch {
      sessionStorage.removeItem(studioReturnKey);
      setError('Google 로그인을 시작하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
    } finally {
      setStarting(false);
    }
  }

  const currentAccess = userId && access?.userId === userId ? access : null;
  if (currentAccess && 'canEdit' in currentAccess) {
    return <>
      <ArchiveWorkspace key={currentAccess.userId} backend={pagesArchiveBackend} editable={currentAccess.canEdit}
        accountAction={<button className="icon-button" aria-label="로그아웃" title="로그아웃" onClick={()=>void signOut()}><LogOut/></button>}/>
      {error&&<p className="toast" role="alert">{error}</p>}
    </>;
  }

  const loading = session === undefined || Boolean(session && !currentAccess);
  const denied = currentAccess && 'issue' in currentAccess && currentAccess.issue === 'denied';
  const permissionError = currentAccess && 'issue' in currentAccess && currentAccess.issue === 'error';

  return <main className="signin-screen">
    <div className="signin-panel">
      <div className="wordmark"><Disc3 aria-hidden="true"/>Hoon-jay</div>
      <h1>음악 작업실</h1>
      <p role={denied || permissionError ? 'alert' : 'status'}>
        {loading ? '로그인 상태를 확인하고 있습니다.' :
          denied ? '이 계정에는 열람 권한이 없습니다.' :
            permissionError ? '열람 권한을 확인하지 못했습니다. 다시 로그인해 주세요.' :
              '허용된 Google 계정으로 로그인해 주세요.'}
      </p>
      {!loading&&<button className="button primary" onClick={()=>void signIn()} disabled={starting}>
        {session ? '다른 Google 계정으로 로그인' : 'Google로 로그인'}
      </button>}
      {error&&<p className="edit-error" role="alert">{error}</p>}
    </div>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Site/>);

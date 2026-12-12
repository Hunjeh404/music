import {createClient} from './supabase.js';
export const client=createClient('https://rxzqlopkrlftbkzxrqmd.supabase.co','sb_publishable_bclbp7IfVuBQpzEFB-yJ5w_LhzyO0yo',{auth:{
 flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'kaylastudio-auth-v1'
}});
export async function logout(){
 await client.auth.signOut({scope:'local'});location.replace(location.pathname)
}

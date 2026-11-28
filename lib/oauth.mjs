import {createClient} from '@supabase/supabase-js';
import {createHmac,timingSafeEqual} from 'node:crypto';
const base=()=>process.env.SUPABASE_URL||'https://pqlidfgfgfuobsmdmlhp.supabase.co';
const key=()=>process.env.SUPABASE_PUBLISHABLE_KEY;
const secret=()=>process.env.OAUTH_COOKIE_SECRET||'';
const ready=()=>!!(key()&&secret().length>=32&&process.env.PUBLIC_URL?.startsWith('https://'));
export const providers=()=>({google:ready()&&process.env.ENABLE_GOOGLE_LOGIN==='1',apple:ready()&&process.env.ENABLE_APPLE_LOGIN==='1'});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
function sign(data){const encoded=Buffer.from(JSON.stringify(data)).toString('base64url');return encoded+'.'+createHmac('sha256',secret()).update(encoded).digest('base64url')}
function verify(token){if(!ready())return null;try{const [data,mac]=token.split('.');const expected=createHmac('sha256',secret()).update(data).digest();const m=Buffer.from(mac,'base64url');if(m.length!==expected.length||!timingSafeEqual(m,expected))return null;const obj=JSON.parse(Buffer.from(data,'base64url'));return obj.exp>Date.now()?obj:null}catch{return null}}
const cookie=(req,name)=>String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||'';
function put(res,name,data){res.setHeader('Set-Cookie',name+'='+sign(data)+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600')}
function client(initial={}){const memory={...initial};const storage={getItem:k=>memory[k]??null,setItem:(k,v)=>{memory[k]=v},removeItem:k=>{delete memory[k]}};return {memory,supabase:createClient(base(),key(),{auth:{flowType:'pkce',storage,persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}})}}
export async function beginOAuth(req,res,provider){if(!['google','apple'].includes(provider)||!providers()[provider])fail('Connexion externe non configurée.',503);const {memory,supabase}=client();const {data,error}=await supabase.auth.signInWithOAuth({provider,options:{redirectTo:process.env.PUBLIC_URL+'/api/oauth/callback',skipBrowserRedirect:true}});if(error||!data.url)fail('Connexion indisponible.',502);const verifier=Object.fromEntries(Object.entries(memory).filter(([k])=>k.endsWith('-code-verifier')));if(!Object.keys(verifier).length)fail('Impossible de démarrer la connexion.',502);put(res,'cintre_oauth',{provider,verifier,exp:Date.now()+600000});return data.url}
export async function exchangeOAuth(req,res,code){const state=verify(cookie(req,'cintre_oauth'));if(!state||!providers()[state.provider]||!code)fail('Connexion expirée. Réessaie.');const {supabase}=client(state.verifier);const {data,error}=await supabase.auth.exchangeCodeForSession(code);if(error||!data.user?.id||!data.user.email||!data.user.email_confirmed_at)fail('Adresse e-mail non vérifiée ou connexion impossible.',401);const u=data.user;if(!u.identities?.some(i=>i.provider===state.provider)&&u.app_metadata?.provider!==state.provider)fail('Fournisseur de connexion invalide.',401);return {id:u.id,email:u.email.toLowerCase(),provider:state.provider,name:u.user_metadata?.given_name||'',lastName:u.user_metadata?.family_name||''}}
export function pendingOAuth(res,identity){put(res,'cintre_oauth_pending',{identity,exp:Date.now()+600000})}
export function readPending(req){return verify(cookie(req,'cintre_oauth_pending'))?.identity||null}

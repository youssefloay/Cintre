import pg from 'pg';
import {AsyncLocalStorage} from 'node:async_hooks';
const {Pool,types}=pg;
types.setTypeParser(20,Number);
let pool;
const context=new AsyncLocalStorage();
function connection(){if(!process.env.DATABASE_URL)throw Object.assign(new Error('Base de données en cours de configuration.'),{status:503});if(!pool){pool=new Pool({connectionString:process.env.DATABASE_URL,max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:8000});pool.on('error',e=>console.error('Database pool:',e.code||'error'))}return pool}
export function sql(q){
 let i=0;
 q=q.replace(/\buser\b/g,'"user"').replace(/\?/g,()=>'$'+(++i));
 if(/^INSERT OR IGNORE/i.test(q))q=q.replace(/^INSERT OR IGNORE/i,'INSERT')+' ON CONFLICT DO NOTHING';
 if(/^INSERT OR REPLACE INTO verified_users/i.test(q))q=q.replace(/^INSERT OR REPLACE/i,'INSERT')+' ON CONFLICT ("user") DO UPDATE SET verified=EXCLUDED.verified';
 return q;
}
export async function run(q,...a){try{return await (context.getStore()||connection()).query(sql(q),a)}catch(e){if(e.code==='23505')throw Object.assign(new Error('Cette opération a déjà été effectuée ou la pièce n’est plus disponible.'),{status:409});throw e}}
export async function get(q,...a){return (await run(q,...a)).rows[0]}
export async function all(q,...a){return (await run(q,...a)).rows}
export async function tx(fn){if(context.getStore())return fn();const client=await connection().connect();try{await client.query('BEGIN');const v=await context.run(client,fn);await client.query('COMMIT');return v}catch(e){await client.query('ROLLBACK').catch(()=>{});throw e}finally{client.release()}}
export async function uploadPhoto(filename,bytes,ext){const base=process.env.SUPABASE_URL||'https://pqlidfgfgfuobsmdmlhp.supabase.co',key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!key)throw Object.assign(new Error('Stockage photo non configuré.'),{status:503});const r=await fetch(base+'/storage/v1/object/cintre-photos/'+filename,{method:'POST',headers:{Authorization:'Bearer '+key,apikey:key,'Content-Type':ext==='jpg'?'image/jpeg':'image/'+ext,'x-upsert':'false'},body:bytes});if(!r.ok)throw Object.assign(new Error('Envoi de photo impossible.'),{status:502});return base+'/storage/v1/object/public/cintre-photos/'+filename}

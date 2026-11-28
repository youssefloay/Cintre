import pg from 'pg';
import {AsyncLocalStorage} from 'node:async_hooks';
const {Pool,types}=pg;
// Official Supabase Root 2021 CA, downloaded from the project dashboard.
const supabaseCA="-----BEGIN CERTIFICATE-----\nMIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL\nBQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l\ndyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh\nc2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow\nazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD\nYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug\nUm9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW\nQyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q\nDmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2\nGtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi\ncvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4\nO4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt\nNaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX\nuXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt\naUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU\ntVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b\nVW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6\njB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx\nCea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2\nCMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P\no/bKiIz+Fq8=\n-----END CERTIFICATE-----";
types.setTypeParser(20,Number);
let pool;
const context=new AsyncLocalStorage();
function connection(){if(!process.env.DATABASE_URL)throw Object.assign(new Error('Base de données en cours de configuration.'),{status:503});if(!pool){const url=new URL(process.env.DATABASE_URL);for(const param of ['sslmode','sslrootcert','sslcert','sslkey','ssl'])url.searchParams.delete(param);pool=new Pool({connectionString:url.toString(),ssl:{ca:supabaseCA,rejectUnauthorized:true},max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:8000});pool.on('error',e=>console.error('Database pool:',e.code||'error'))}return pool}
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
export async function uploadPhoto(filename,bytes,ext){const base=process.env.SUPABASE_URL||'https://pqlidfgfgfuobsmdmlhp.supabase.co',key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!key)throw Object.assign(new Error('Stockage photo non configuré.'),{status:503});const r=await fetch(base+'/storage/v1/object/cintre-photos/'+filename,{method:'POST',headers:{...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key}),apikey:key,'Content-Type':ext==='jpg'?'image/jpeg':'image/'+ext,'x-upsert':'false'},body:bytes});if(!r.ok)throw Object.assign(new Error('Envoi de photo impossible.'),{status:502});return base+'/storage/v1/object/public/cintre-photos/'+filename}

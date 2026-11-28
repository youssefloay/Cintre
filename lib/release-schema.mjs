// Temporary, fixed additive release migration. No request-controlled SQL.
import {get,run,tx} from './postgres.mjs';
const ddl="ALTER TABLE public.shops ADD COLUMN IF NOT EXISTS delivery_enabled INTEGER NOT NULL DEFAULT 0;\nALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS fulfillment TEXT NOT NULL DEFAULT 'pickup';\nALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS delivery_fee INTEGER NOT NULL DEFAULT 0;\nALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS delivery_details TEXT NOT NULL DEFAULT '';\nALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS delivery_group TEXT NOT NULL DEFAULT '';\nALTER TABLE public.reservations ADD COLUMN IF NOT EXISTS delivery_status TEXT NOT NULL DEFAULT '';\nCREATE INDEX IF NOT EXISTS reservation_delivery_group ON public.reservations(delivery_group) WHERE delivery_group<>'';\n\nCREATE TABLE IF NOT EXISTS delivery_jobs(group_id TEXT PRIMARY KEY,courier TEXT REFERENCES users(id),proof TEXT DEFAULT '',dispatched_at BIGINT NOT NULL DEFAULT 0,delivered_at BIGINT NOT NULL DEFAULT 0);\nCREATE TABLE IF NOT EXISTS support_cases(id TEXT PRIMARY KEY,customer TEXT REFERENCES users(id),reservation TEXT REFERENCES reservations(id),kind TEXT NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',note TEXT DEFAULT '',created BIGINT NOT NULL,updated BIGINT NOT NULL DEFAULT 0);\nCREATE TABLE IF NOT EXISTS operations_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);\nINSERT INTO delivery_jobs(group_id,proof,dispatched_at)\nSELECT group_id,upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),(extract(epoch from now())*1000)::bigint\nFROM (SELECT DISTINCT delivery_group AS group_id FROM reservations WHERE fulfillment='delivery' AND delivery_status='dispatched' AND status='active') g\nON CONFLICT(group_id) DO NOTHING;\nALTER TABLE delivery_jobs ENABLE ROW LEVEL SECURITY;\nALTER TABLE support_cases ENABLE ROW LEVEL SECURITY;\nALTER TABLE operations_settings ENABLE ROW LEVEL SECURITY;\nREVOKE ALL ON TABLE delivery_jobs,support_cases,operations_settings FROM anon,authenticated;\n";
let pending;
const ready=async()=>!!(await get(`SELECT
 (SELECT count(*) FROM information_schema.columns WHERE table_schema='public'
 AND ((table_name='shops' AND column_name='delivery_enabled') OR
 (table_name='reservations' AND column_name IN ('fulfillment','delivery_fee','delivery_details','delivery_group','delivery_status'))))=6
 AND to_regclass('public.delivery_jobs') IS NOT NULL
 AND to_regclass('public.support_cases') IS NOT NULL
 AND to_regclass('public.operations_settings') IS NOT NULL AS ok`))?.ok;
export async function prepareRelease(){
 if(process.env.VERCEL_ENV!=='production'||!process.env.DATABASE_URL)return false;
 if(!pending)pending=tx(async()=>{await run('SELECT pg_advisory_xact_lock(2026112801)');if(!await ready())await run(ddl);return ready()}).catch(e=>{console.error('Release schema:',e.code||e.name);pending=null;return false});
 return pending;
}

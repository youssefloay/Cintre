BEGIN;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,password TEXT NOT NULL,role TEXT NOT NULL,blocked INTEGER DEFAULT 0,prefs TEXT DEFAULT '{}',created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS shops(id TEXT PRIMARY KEY,owner TEXT REFERENCES users(id),name TEXT NOT NULL,address TEXT NOT NULL,hood TEXT NOT NULL DEFAULT '',hours TEXT DEFAULT '',description TEXT DEFAULT '',logo TEXT DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',lat DOUBLE PRECISION,lon DOUBLE PRECISION,stripe_account TEXT DEFAULT '',delivery_enabled INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS staff(shop TEXT REFERENCES shops(id),"user" TEXT REFERENCES users(id),rights TEXT NOT NULL DEFAULT 'seller',PRIMARY KEY(shop,"user"));
CREATE TABLE IF NOT EXISTS items(id TEXT PRIMARY KEY,shop TEXT REFERENCES shops(id),title TEXT NOT NULL,description TEXT DEFAULT '',category TEXT NOT NULL,size TEXT NOT NULL,price INTEGER NOT NULL,condition TEXT DEFAULT 'Très bon état',color TEXT DEFAULT '',brand TEXT DEFAULT '',measurements TEXT DEFAULT '',photos TEXT DEFAULT '[]',status TEXT NOT NULL DEFAULT 'available',created BIGINT NOT NULL,views INTEGER DEFAULT 0,sale_price INTEGER);
CREATE TABLE IF NOT EXISTS reservations(id TEXT PRIMARY KEY,"user" TEXT REFERENCES users(id),item TEXT REFERENCES items(id),code TEXT UNIQUE NOT NULL,status TEXT NOT NULL DEFAULT 'active',created BIGINT NOT NULL,expires BIGINT NOT NULL,slot TEXT DEFAULT '',extended INTEGER DEFAULT 0,payment TEXT DEFAULT 'store',amount INTEGER NOT NULL,reminded INTEGER DEFAULT 0,stripe_session TEXT DEFAULT '',stripe_intent TEXT DEFAULT '',fulfillment TEXT NOT NULL DEFAULT 'pickup',delivery_fee INTEGER NOT NULL DEFAULT 0,delivery_details TEXT NOT NULL DEFAULT '',delivery_group TEXT NOT NULL DEFAULT '',delivery_status TEXT NOT NULL DEFAULT '');
CREATE UNIQUE INDEX IF NOT EXISTS one_active ON reservations(item) WHERE status='active';
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,"user" TEXT REFERENCES users(id),expires BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS email_verification(token TEXT PRIMARY KEY,"user" TEXT REFERENCES users(id),expires BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS verified_users("user" TEXT PRIMARY KEY REFERENCES users(id),verified BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS reset_tokens(token TEXT PRIMARY KEY,"user" TEXT REFERENCES users(id),expires BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS favorites("user" TEXT REFERENCES users(id),kind TEXT,target TEXT,PRIMARY KEY("user",kind,target));
CREATE TABLE IF NOT EXISTS swipes("user" TEXT REFERENCES users(id),item TEXT NOT NULL,action TEXT NOT NULL,created BIGINT NOT NULL,PRIMARY KEY("user",item));
CREATE INDEX IF NOT EXISTS swipes_user ON swipes("user",created);
CREATE TABLE IF NOT EXISTS alerts(id TEXT PRIMARY KEY,"user" TEXT REFERENCES users(id),query TEXT,size TEXT DEFAULT '',created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS alert_hits(alert TEXT,item TEXT,PRIMARY KEY(alert,item));
CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,"user" TEXT REFERENCES users(id),item TEXT REFERENCES items(id),reason TEXT,status TEXT DEFAULT 'pending',created BIGINT);
CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY,"user" TEXT REFERENCES users(id),title TEXT,body TEXT,created BIGINT,seen INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY,recipient TEXT,subject TEXT,body TEXT,status TEXT DEFAULT 'pending',created BIGINT,attempts INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,actor TEXT,action TEXT,target TEXT,created BIGINT);
CREATE INDEX IF NOT EXISTS items_status_created ON items(status,created DESC);
CREATE INDEX IF NOT EXISTS reservation_user ON reservations("user",status);
CREATE INDEX IF NOT EXISTS reservation_expiry ON reservations(status,expires);

-- The browser never connects directly to private tables; only the trusted API role does.
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.users FROM anon, authenticated;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.shops FROM anon, authenticated;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.staff FROM anon, authenticated;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.items FROM anon, authenticated;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.reservations FROM anon, authenticated;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.sessions FROM anon, authenticated;
ALTER TABLE public.email_verification ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.email_verification FROM anon, authenticated;
ALTER TABLE public.verified_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.verified_users FROM anon, authenticated;
ALTER TABLE public.reset_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.reset_tokens FROM anon, authenticated;
ALTER TABLE public.swipes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.swipes FROM anon, authenticated;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.favorites FROM anon, authenticated;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.alerts FROM anon, authenticated;
ALTER TABLE public.alert_hits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.alert_hits FROM anon, authenticated;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.reports FROM anon, authenticated;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.notifications FROM anon, authenticated;
ALTER TABLE public.outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.outbox FROM anon, authenticated;
ALTER TABLE public.audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.audit FROM anon, authenticated;

INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES ('cintre-photos','cintre-photos',true,900000,ARRAY['image/jpeg','image/png','image/webp']) ON CONFLICT (id) DO NOTHING;

COMMIT;

BEGIN;
CREATE TABLE IF NOT EXISTS delivery_jobs(group_id TEXT PRIMARY KEY,courier TEXT REFERENCES users(id),proof TEXT DEFAULT '',dispatched_at BIGINT NOT NULL DEFAULT 0,delivered_at BIGINT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS support_cases(id TEXT PRIMARY KEY,customer TEXT REFERENCES users(id),reservation TEXT REFERENCES reservations(id),kind TEXT NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',note TEXT DEFAULT '',created BIGINT NOT NULL,updated BIGINT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS operations_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
INSERT INTO delivery_jobs(group_id,proof,dispatched_at)
SELECT group_id,upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),(extract(epoch from now())*1000)::bigint
FROM (SELECT DISTINCT delivery_group AS group_id FROM reservations WHERE fulfillment='delivery' AND delivery_status='dispatched' AND status='active') g
ON CONFLICT(group_id) DO NOTHING;
ALTER TABLE delivery_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE operations_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE delivery_jobs,support_cases,operations_settings FROM anon,authenticated;
COMMIT;

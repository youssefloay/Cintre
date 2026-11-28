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

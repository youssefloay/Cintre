BEGIN;
-- Mode swipe : garder / passer / vu, une ligne par (utilisateur, pièce).
CREATE TABLE IF NOT EXISTS swipes(
  "user" TEXT NOT NULL REFERENCES users(id),
  item TEXT NOT NULL,
  action TEXT NOT NULL,
  created BIGINT NOT NULL,
  PRIMARY KEY("user",item)
);
CREATE INDEX IF NOT EXISTS swipes_user ON swipes("user",created);
ALTER TABLE swipes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE swipes FROM anon, authenticated;
COMMIT;

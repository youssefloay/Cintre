import {test} from 'node:test';
import assert from 'node:assert/strict';
import handler from './api/handler.mjs';
import {sql} from './lib/postgres.mjs';
test('Configuration endpoint et session anonyme sans base',async()=>{for(const [p,d] of [['config',false],['me',null]]){let r=await handler.fetch(new Request('https://cintre-nu.vercel.app/api/handler?__path='+p));assert.equal(r.status,200);let j=await r.json();assert.equal(p==='config'?j.demo:j,d)}});
test('SQL PostgreSQL quote user, paramétrage et upsert',()=>{assert.equal(sql('SELECT * FROM favorites WHERE user=? AND target=?'),'SELECT * FROM favorites WHERE "user"=$1 AND target=$2');assert.match(sql('INSERT OR IGNORE INTO alert_hits VALUES(?,?)'),/ON CONFLICT DO NOTHING$/);assert.match(sql('INSERT OR REPLACE INTO verified_users VALUES(?,?)'),/ON CONFLICT \("user"\) DO UPDATE/);});

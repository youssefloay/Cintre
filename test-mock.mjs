import {test} from 'node:test';
import assert from 'node:assert/strict';
process.env.VERCEL_ENV='preview';
process.env.VERCEL_GIT_COMMIT_REF='dev';
process.env.DATABASE_URL='postgres://invalid.invalid/should-never-connect';
process.env.RESEND_API_KEY='unused-mock';
process.env.ADMIN_EMAIL='production-admin@example.invalid';
process.env.ADMIN_PASSWORD='UnusedProductionPassword!';
const {default:handler}=await import('./api/handler.mjs');
const origin='https://preview.example.invalid';
async function request(path,body,cookie){
 const r=await handler.fetch(new Request(origin+'/api/handler?__path='+path,{method:body?'POST':'GET',headers:{origin,'Content-Type':'application/json',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{})}));
 return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
test('Preview uses isolated fictional database and admin delivery workflow',async()=>{
 const c=await request('config');assert.equal(c.data.mock,true);assert.equal(c.data.deliveryEnabled,false);assert.equal(c.data.email,false);assert.equal(c.data.stripe,false);
 assert.equal((await request('catalog')).status,200);
 assert.equal((await request('admin/deliveries')).status,401);
 const prod=await request('login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD});assert.equal(prod.status,401);
 const client=await request('login',{email:'client@cintre.demo',password:'CintreDemo2026!'});
 assert.equal(client.status,200);assert.equal((await request('reserve',{ids:['item-0'],fulfillment:'delivery'},client.cookie)).status,409);assert.equal((await request('admin/delivery-toggle',{enabled:true},client.cookie)).status,403);assert.equal((await request('admin/deliveries',null,client.cookie)).status,403);
 const admin=await request('login',{email:'admin@cintre.demo',password:'CintreDemo2026!'});assert.equal(admin.status,200);assert.equal((await request('admin/delivery-toggle',{enabled:true},admin.cookie)).status,200);assert.equal((await request('config')).data.deliveryEnabled,true);assert.equal((await request('admin/delivery-toggle',{enabled:false},admin.cookie)).status,200);assert.equal((await request('config')).data.deliveryEnabled,false);
 const rows=await request('admin/deliveries',null,admin.cookie);assert.equal(rows.status,200);assert.equal(rows.data.length,4);
 const ready=rows.data.find(r=>r.delivery_status==='accepted');assert.equal(ready.delivery_fee,500);
 assert.equal((await request('admin/delivery',{group:ready.delivery_group,action:'dispatch'},admin.cookie)).status,200);
 assert.equal((await request('admin/delivery',{group:ready.delivery_group,action:'deliver'},admin.cookie)).status,400);
});

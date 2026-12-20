import {test,after,before} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'cintre-test-'));process.env.DATA_DIR=dir;process.env.DEMO='1';process.env.CINTRE_TEST='1';
const {server,db}=await import('./server.mjs');db.prepare('INSERT INTO operations_settings(key,value) VALUES(?,?)').run('delivery_enabled','true');const handle=server.listeners('request')[0];
after(()=>{db.close();rmSync(dir,{recursive:true,force:true})});
async function raw(path,method='GET',body,cookie=''){let result,headers={},status=200;const req={url:path,method,headers:{host:'localhost',cookie},socket:{remoteAddress:'test-'+Math.random()},async *[Symbol.asyncIterator](){if(body)yield Buffer.from(JSON.stringify(body))}};const res={setHeader(k,v){headers[k.toLowerCase()]=v},writeHead(s,h={}){status=s;for(const [k,v] of Object.entries(h))headers[k.toLowerCase()]=v},end(d){result=d}};await handle(req,res);return {status,result,headers}}
async function request(path,method='GET',body,cookie=''){const r=await raw('/api/'+path,method,body,cookie);return {status:r.status,data:JSON.parse(r.result),cookie:r.headers['set-cookie']?.split(';')[0]}}
const login=async role=>(await request('login','POST',{email:role+'@cintre.demo',password:'CintreDemo2026!'})).cookie;
test('Catalogue, filtres et recherche tolérante',async()=>{let a=await request('catalog');assert.equal(a.data.total,6);let v=await request('catalog?category=Vestes');assert.equal(v.data.total,2);let x=await request('catalog?q=vestee');assert.ok(x.data.total>=1)});
test('Rôles, réservation atomique, annulation, prolongation, retrait et isolation boutique',async()=>{let client=await login('client'),shop=await login('boutique1'),shop2=await login('boutique2');assert.equal((await request('admin/overview','GET',null,client)).status,403);let r=await request('reserve','POST',{ids:['item-0']},client);assert.equal(r.status,200);let code=r.data[0].code,id=r.data[0].id;assert.equal((await request('reserve','POST',{ids:['item-0']},client)).status,409);assert.equal((await request('shop/collect','POST',{code},shop2)).status,400);assert.equal((await request('reservation-action','POST',{id,action:'extend'},client)).status,200);assert.equal((await request('reservation-action','POST',{id,action:'extend'},client)).status,400);assert.equal((await request('reservation-action','POST',{id,action:'cancel'},client)).status,200);assert.equal((await request('item/item-0')).data.status,'available');let again=await request('reserve','POST',{ids:['item-0']},client);assert.equal((await request('shop/collect','POST',{code:again.data[0].code},shop)).status,200);assert.equal((await request('item/item-0')).data.status,'sold');assert.equal((await request('shop/item-action','POST',{id:'item-1',action:'sell'},shop)).status,404)});
test('Inscription friperie, validation admin, article, favoris, signalement',async()=>{const admin=await login('admin'),client=await login('client');let p=await request('register','POST',{email:'shop-new@example.test',name:'Nadia',lastName:'Test',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',traderDeclaration:'on',phone:'0612345678',role:'shop',shop:'Nouvelle boutique',legalName:'Société Test',siret:'82901546000001',address:'Rue Exemple',city:'Montpellier',postcode:'34000'});assert.equal(p.status,200);assert.equal(p.data.profile.siret,'82901546000001');assert.equal((await request('register','POST',{email:'shop-badsiret@example.test',name:'Nadia',lastName:'Test',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',traderDeclaration:'on',phone:'0612345678',role:'shop',shop:'Boutique bidon',legalName:'Société Test',siret:'12345678901234',address:'Rue Exemple',city:'Montpellier',postcode:'34000'})).status,400);assert.equal(p.data.prefs._profile,undefined);assert.equal((await request('shop/items','GET',null,p.cookie)).status,403);let list=await request('admin/overview','GET',null,admin);let s=list.data.shops.find(x=>x.name==='Nouvelle boutique');assert.ok(s);assert.equal((await request('admin/action','POST',{id:s.id,action:'approve'},admin)).status,200);assert.equal((await request('shop/items','POST',{title:'Sans photo',category:'Vestes',size:'M',price:23.5,photos:[]},p.cookie)).status,400);let i=await request('shop/items','POST',{title:'Veste test',category:'Vestes',size:'M',price:23.5,photos:['/images/item-0.webp']},p.cookie);assert.equal(i.status,200);assert.equal((await request('favorites','POST',{kind:'item',target:i.data.id},client)).data.active,true);assert.equal((await request('report','POST',{item:i.data.id,reason:'Photo'},client)).status,200);let d=await request('admin/overview','GET',null,admin);assert.equal(d.data.reports.length,1);assert.equal((await request('preferences','POST',{theme:'dark',lang:'en',visual:'deuteranopia'},client)).status,200);assert.equal((await request('me','GET',null,client)).data.prefs.lang,'en')});
test('Support : envoi, liste admin et lecture',async()=>{const bad=await request('support','POST',{name:'',email:'x',message:''});assert.equal(bad.status,400);const ok=await request('support','POST',{name:'Camille',email:'camille@example.test',ref:'CT-123',message:'Bonjour, un souci avec ma réservation.'});assert.equal(ok.status,200);const admin=await login('admin');let list=await request('admin/support','GET',null,admin);assert.equal(list.status,200);const m=list.data.find(x=>x.email==='camille@example.test');assert.ok(m);assert.equal(m.read,false);assert.equal((await request('admin/support-action','POST',{id:m.id,read:true},admin)).status,200);list=await request('admin/support','GET',null,admin);assert.equal(list.data.find(x=>x.id===m.id).read,true)});
test('Suggestion IA : repli gracieux sans clé',async()=>{process.env.GEMINI_API_KEY='';const shop=await login('boutique1');const r=await request('shop/suggest','POST',{photo:'data:image/webp;base64,AAAA'},shop);assert.equal(r.status,200);assert.equal(r.data.available,false)});
test('Avis après retrait et parrainage',async()=>{const client=await login('client'),shop=await login('boutique1');let denied=await request('reviews','POST',{shop:'shop-1',rating:5},client);assert.equal(denied.status,400);const cat=await request('catalog?shop=shop-0&status=available&limit=1');const iid=cat.data.items[0].id;let r=await request('reserve','POST',{ids:[iid]},client);if(r.status!==200)console.error('RESERVE_FAIL',JSON.stringify(r.data));assert.equal(r.status,200);let code=r.data[0].code;const c1=await request('shop/collect','POST',{code},shop);if(c1.status!==200)console.error('COLLECT_FAIL',JSON.stringify(c1.data));assert.equal(c1.status,200);let ok=await request('reviews','POST',{shop:'shop-0',rating:5,comment:'Super boutique, accueil au top.'},client);if(ok.status!==200)console.error('REVIEW_FAIL',JSON.stringify(ok.data));assert.equal(ok.status,200);let list=await request('reviews?shop=shop-0');assert.equal(list.status,200);assert.equal(list.data.length,1);assert.equal(list.data[0].rating,5);assert.ok(list.data[0].name);let p=await request('register','POST',{email:'parrain@example.test',name:'Paul',lastName:'Test',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',role:'client'});assert.equal(p.status,200);let me=await request('me','GET',null,p.cookie);assert.ok(me.data.referralCode);let f=await request('register','POST',{email:'filleul@example.test',name:'Léa',lastName:'Test',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',role:'client',referral:me.data.referralCode});assert.equal(f.status,200);const _rc=db.prepare('SELECT COUNT(*) c FROM referrals').get().c;if(_rc!==1)console.error('REFS_DUMP',JSON.stringify(db.prepare('SELECT * FROM referrals').all()));assert.equal(_rc,1,'refs1');const admin=await login('admin');assert.equal((await request('admin/referral-toggle','POST',{enabled:false},admin)).status,200);let g=await request('register','POST',{email:'filleul2@example.test',name:'Tom',lastName:'Test',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',role:'client',referral:me.data.referralCode});assert.equal(g.status,200);assert.equal(db.prepare('SELECT COUNT(*) c FROM referrals').get().c,1,'refs1');assert.equal((await request('admin/referral-toggle','POST',{enabled:true},admin)).status,200)});
test('Compte : changement de mot de passe et e-mail secondaire',async()=>{let p=await request('register','POST',{email:'security@example.test',name:'Sam',lastName:'Test',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',role:'client'});assert.equal(p.status,200);assert.equal((await request('account/password','POST',{currentPassword:'Mauvais2026!',password:'NouveauMot2026!',confirmPassword:'NouveauMot2026!'},p.cookie)).status,403);assert.equal((await request('account/password','POST',{currentPassword:'LongSecure2026!',password:'court',confirmPassword:'court'},p.cookie)).status,400);assert.equal((await request('account/password','POST',{currentPassword:'LongSecure2026!',password:'NouveauMot2026!',confirmPassword:'AutreMot2026!'},p.cookie)).status,400);assert.equal((await request('account/password','POST',{currentPassword:'LongSecure2026!',password:'NouveauMot2026!',confirmPassword:'NouveauMot2026!'},p.cookie)).status,200);assert.equal((await request('login','POST',{email:'security@example.test',password:'LongSecure2026!'})).status,401);let relog=await request('login','POST',{email:'security@example.test',password:'NouveauMot2026!'});assert.equal(relog.status,200);let bad=await request('account/profile','POST',{name:'Sam',lastName:'Test',secondaryEmail:'pas-un-email'},relog.cookie);assert.equal(bad.status,400);let q=await request('account/profile','POST',{name:'Sam',lastName:'Test',secondaryEmail:'Secours@Example.Test'},relog.cookie);assert.equal(q.status,200);assert.equal(q.data.profile.secondaryEmail,'secours@example.test');assert.equal((await request('me','GET',null,relog.cookie)).data.profile.secondaryEmail,'secours@example.test');q=await request('account/profile','POST',{name:'Sam',lastName:'Test',secondaryEmail:''},relog.cookie);assert.equal(q.status,200);assert.equal(q.data.profile.secondaryEmail,undefined)});
test('PWA assets et API de santé',async()=>{for(const p of ['/','/manifest.json','/style.css','/app.js','/sw.js','/icon-192.png','/images/item-0.webp'])assert.equal((await raw(p)).status,200)});
test('Favoris boutiques, alertes à la mise en rayon, réservations groupées et expiration',async()=>{const client=await login('client'),shop=await login('boutique2');let alert=await request('alerts','POST',{query:'polaire',size:'M'},client);assert.equal(alert.status,200);let inserted=await request('shop/items','POST',{title:'Polaire vintage',category:'Hauts',size:'M',price:19,photos:['/images/item-0.webp']},shop);assert.equal(inserted.status,200);let notes=await request('notifications','GET',null,client);assert.ok(notes.data.some(n=>n.body==='Polaire vintage'));assert.equal((await request('favorites','POST',{kind:'shop',target:'shop-1'},client)).status,200);let r=await request('reserve','POST',{ids:['item-1','item-4']},client);assert.equal(r.status,200);assert.equal(r.data.length,2);db.prepare('UPDATE reservations SET expires=? WHERE id=?').run(Date.now()-1000,r.data[0].id);assert.equal((await request('item/item-1')).data.status,'available');assert.equal((await request('item/item-4')).data.status,'reserved');const multi=await request('reserve','POST',{ids:['item-1','item-3']},client);assert.equal(multi.status,200);assert.equal(multi.data.reduce((n,r)=>n+r.delivery_fee,0),0);let list=await request('export','GET',null,client);assert.ok(list.data.account.email);assert.ok(list.data.reservations.length)});
test('Vérification e-mail et pages publiques',async()=>{let p=await request('register','POST',{email:'verified@example.test',name:'Test',lastName:'Client',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',role:'client'});assert.equal(p.status,200);let mail=db.prepare("SELECT body FROM outbox WHERE recipient=? AND subject=? ORDER BY created DESC LIMIT 1").get('verified@example.test','Vérifie ton e-mail Cintre');assert.ok(mail);let token=mail.body.split('#verify=')[1];assert.equal((await request('verify-email','POST',{token})).status,200);assert.equal((await request('me','GET',null,p.cookie)).data.verified,true);assert.equal((await raw('/article/item-0')).status,200);assert.equal((await raw('/friperie/shop-0')).status,200)});

test('Profil privé : validation, modification et consentement',async()=>{let p=await request('register','POST',{email:'profile@example.test',name:'Camille',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on'});assert.equal(p.status,400);p=await request('register','POST',{email:'profile@example.test',name:'Camille',lastName:'Test',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',phone:'0612345678'});assert.equal(p.status,200);assert.equal(p.data.profile.lastName,'Test');assert.equal(p.data.prefs._profile,undefined);let q=await request('account/profile','POST',{name:'Camille',lastName:'Nouveau',phone:'',city:'Montpellier'},p.cookie);assert.equal(q.status,200);assert.equal(q.data.profile.lastName,'Nouveau');let pref=await request('preferences','POST',{theme:'dark'},p.cookie);assert.equal(pref.data._profile,undefined);assert.equal((await request('me','GET',null,p.cookie)).data.profile.lastName,'Nouveau')});
test('Livraison à 5 € sans minimum, groupe et retrait QR isolés',async()=>{
 const client=await login('client'),shop=await login('boutique2'),other=await login('boutique1'),admin=await login('admin');
 const a=await request('shop/items','POST',{title:'Petit accessoire livraison',category:'Accessoires',size:'U',price:1,photos:['/images/item-0.webp']},shop);const b=await request('shop/items','POST',{title:'Petit article groupé',category:'Accessoires',size:'U',price:2,photos:['/images/item-0.webp']},shop);
 assert.equal(a.status,200);assert.equal(b.status,200);
 const details={fulfillment:'delivery',deliveryRecipient:'Camille Test',deliveryPhone:'0612345678',deliveryStreet:'12 rue Exemple',deliveryPostcode:'34000',deliveryCity:'Montpellier'};
 assert.equal((await request('reserve','POST',{ids:[a.data.id],fulfillment:'delivery'},client)).status,400);
 // Clean up any active demo reservations left by previous tests.
 const old=await request('reservations','GET',null,client);for(const r of old.data.filter(x=>x.status==='active'))await request('reservation-action','POST',{id:r.id,action:'cancel'},client);
 const order=await request('reserve','POST',{ids:[a.data.id,b.data.id],...details},client);assert.equal(order.status,200);assert.equal(order.data.reduce((sum,r)=>sum+r.delivery_fee,0),500);assert.equal(order.data.reduce((sum,r)=>sum+r.amount+r.delivery_fee,0),800);assert.ok(order.data.every(r=>r.fulfillment==='delivery'&&r.delivery_status==='pending'));let group=order.data[0].delivery_group;
 assert.equal((await request('shop/collect','POST',{code:order.data[0].code},shop)).status,400);
 assert.equal((await request('shop/delivery','POST',{group,action:'accept'},other)).status,404);
 assert.equal((await request('shop/delivery','POST',{group,action:'dispatch'},shop)).status,403);assert.equal((await request('admin/deliveries','GET',null,client)).status,403);assert.ok((await request('admin/deliveries','GET',null,admin)).data.some(r=>r.delivery_group===group));assert.ok((await request('notifications','GET',null,admin)).data.some(n=>n.title==='Nouvelle livraison à organiser'));
 assert.equal((await request('shop/delivery','POST',{group,action:'accept'},shop)).status,200);
 assert.equal((await request('admin/delivery','POST',{group,action:'dispatch'},admin)).status,200);
 assert.equal((await request('reservation-action','POST',{id:order.data[0].id,action:'cancel'},client)).status,400);
 const proof=await request('delivery/proof','POST',{group},client);assert.equal(proof.status,200);assert.equal((await request('admin/delivery','POST',{group,action:'deliver',proof:proof.data.code},admin)).status,200);
 assert.equal((await request('item/'+a.data.id)).data.status,'sold');
 assert.equal((await request('item/'+b.data.id)).data.status,'sold');
 assert.equal((await request('item/'+a.data.id)).data.delivery_details,undefined);
});

test('Panier multi-boutiques : 5 € puis 1,50 € par collecte supplémentaire',async()=>{
 const client=await login('client'),shops=await Promise.all(['boutique1','boutique2','boutique3'].map(login)),admin=await login('admin');
 const existing=await request('reservations','GET',null,client);
 for(const r of existing.data.filter(r=>r.status==='active'))await request('reservation-action','POST',{id:r.id,action:'cancel'},client);
 const ids=[];
 for(const [i,shop] of [shops[0],shops[0],shops[1],shops[2]].entries()){
  const r=await request('shop/items','POST',{title:'Article multi '+i,category:'Accessoires',size:'U',price:2,photos:['/images/item-0.webp']},shop);assert.equal(r.status,200);ids.push(r.data.id);
 }
 const details={fulfillment:'delivery',deliveryRecipient:'Camille Test',deliveryPhone:'0612345678',deliveryStreet:'12 rue Exemple',deliveryPostcode:'34000',deliveryCity:'Montpellier'};
 const order=await request('reserve','POST',{ids,...details},client);assert.equal(order.status,200);
 assert.equal(order.data.length,4);assert.equal(order.data.reduce((n,r)=>n+r.delivery_fee,0),800);
 assert.equal(order.data.reduce((n,r)=>n+r.amount+r.delivery_fee,0),1600);
 const grouped=new Map();for(const r of order.data){if(!grouped.has(r.shop))grouped.set(r.shop,[]);grouped.get(r.shop).push(r)}
 assert.equal(grouped.size,3);assert.equal(new Set(order.data.map(r=>r.delivery_group)).size,3);
 assert.deepEqual([...grouped.values()].map(g=>g.reduce((n,r)=>n+r.delivery_fee,0)).sort((a,b)=>a-b),[150,150,500]);
 for(const g of grouped.values())assert.equal(new Set(g.map(r=>r.delivery_group)).size,1);
 const first=grouped.get('shop-0'),second=grouped.get('shop-1');
 assert.equal((await request('shop/delivery','POST',{group:first[0].delivery_group,action:'accept'},shops[1])).status,404);
 assert.equal((await request('shop/delivery','POST',{group:first[0].delivery_group,action:'accept'},shops[0])).status,200);
 const deliveryList=(await request('admin/deliveries','GET',null,admin)).data;
 assert.equal(deliveryList.find(r=>r.delivery_group===second[0].delivery_group).delivery_status,'pending');
 assert.equal((await request('reservation-action','POST',{id:second[0].id,action:'cancel'},client)).status,200);
 assert.equal((await request('item/'+second[0].item)).data.status,'available');
 assert.equal((await request('item/'+first[0].item)).data.status,'reserved');
});

test('Pilotage : livreur isolé, preuve de remise, zone, promotion, litige et sponsor',async()=>{
 const client=await login('client'),shop=await login('boutique1'),other=await login('boutique2'),admin=await login('admin');
 const current=await request('reservations','GET',null,client);
 for(const r of current.data.filter(x=>x.status==='active'))await request('reservation-action','POST',{id:r.id,action:'cancel'},client);
 const hash=db.prepare("SELECT password FROM users WHERE email='client@cintre.demo'").get().password;
 for(const name of ['courier-test','courier-other'])db.prepare('INSERT INTO users(id,email,name,password,role,created) VALUES(?,?,?,?,?,?)').run(name,name+'@cintre.demo',name,hash,'client',Date.now());
 assert.equal((await request('admin/couriers','POST',{email:'courier-test@cintre.demo'},client)).status,403);
 for(const name of ['courier-test','courier-other'])assert.equal((await request('admin/couriers','POST',{email:name+'@cintre.demo'},admin)).status,200);
 const courier=await login('courier-test'),stranger=await login('courier-other');
 assert.equal((await request('admin/overview','GET',null,courier)).status,403);
 const item=await request('shop/items','POST',{title:'Article pilotage',category:'Accessoires',size:'U',price:20,photos:['/images/item-0.webp']},shop);
 assert.equal(item.status,200);assert.equal((await request('shop/promotion','POST',{id:item.data.id,salePrice:15},other)).status,404);
 assert.equal((await request('shop/promotion','POST',{id:item.data.id,salePrice:15},shop)).status,200);
 assert.equal((await request('item/'+item.data.id)).data.price,1500);
 assert.equal((await request('admin/policy','POST',{postcodes:'34000,34070',windows:'10:00–14:00'},admin)).status,400);assert.equal((await request('admin/policy','POST',{postcodes:'34000,34070',windows:'10:00–14:00',fee:'5',additionalFee:'1.5'},admin)).status,200);
 const delivery={ids:[item.data.id],fulfillment:'delivery',deliveryRecipient:'Test Fictif',deliveryPhone:'0612345678',deliveryStreet:'Rue Exemple',deliveryCity:'Montpellier',deliveryWindow:'10:00–14:00'};
 assert.equal((await request('reserve','POST',{...delivery,deliveryPostcode:'75000'},client)).status,400);
 const order=await request('reserve','POST',{...delivery,deliveryPostcode:'34000'},client);assert.equal(order.status,200);
 const row=order.data[0],group=row.delivery_group;
 assert.equal(row.amount,1500);assert.equal(row.delivery_fee,500);
 assert.equal((await request('admin/assign','POST',{group,courier:'courier-test'},admin)).status,200);
 assert.ok((await request('courier/deliveries','GET',null,courier)).data.some(x=>x.delivery_group===group));
 assert.ok(!(await request('courier/deliveries','GET',null,stranger)).data.some(x=>x.delivery_group===group));
 assert.equal((await request('shop/delivery','POST',{group,action:'accept'},shop)).status,200);
 assert.equal((await request('courier/delivery','POST',{group,action:'dispatch'},stranger)).status,403);
 assert.equal((await request('courier/delivery','POST',{group,action:'dispatch'},courier)).status,200);
 assert.equal((await request('delivery/proof','POST',{group},courier)).status,403);
 const proof=await request('delivery/proof','POST',{group},client);assert.equal(proof.status,200);
 assert.equal((await request('courier/delivery','POST',{group,action:'deliver',proof:'WRONG'},courier)).status,400);
 assert.equal((await request('courier/delivery','POST',{group,action:'deliver',proof:proof.data.code},courier)).status,200);
 assert.equal((await request('courier/deliveries','GET',null,courier)).data.find(x=>x.delivery_group===group).delivery_details,'{}');
 assert.equal((await request('cases','POST',{reservation:row.id,kind:'refund',reason:'Demande de test fictive'},client)).status,200);
 const c=(await request('cases','GET',null,client)).data[0];assert.equal(c.status,'open');
 assert.equal((await request('admin/cases','POST',{id:c.id,status:'review',note:'Examen en cours'},admin)).status,200);
 assert.equal((await request('cases','GET',null,client)).data[0].status,'review');
 assert.equal((await request('admin/sponsor','POST',{enabled:true,name:'Partenaire fictif',message:'Annonce de test',url:'https://example.com'},admin)).status,200);
 assert.equal((await request('sponsor')).data.name,'Partenaire fictif');
 assert.ok((await request('shop/stats','GET',null,shop)).data.sales.total>=1500);
});

test('Liste d’attente : file, fenêtre de 2 h et e-mails HTML',async()=>{
 const shop=await login('boutique1');
 const item=await request('shop/items','POST',{title:'Sac waitlist test',category:'Accessoires',size:'U',price:12,photos:['/images/item-0.webp']},shop);assert.equal(item.status,200);
 const mk=async e=>(await request('register','POST',{email:e,name:'Test',lastName:'WL',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',role:'client'})).cookie;
 const A=await mk('wl-a@example.test'),B=await mk('wl-b@example.test'),C=await mk('wl-c@example.test');
 // Welcome emails are queued with branded HTML.
 for(const e of ['wl-a@example.test','wl-b@example.test','wl-c@example.test']){const w=db.prepare("SELECT subject,html FROM outbox WHERE recipient=? AND subject='Bienvenue sur Cintre'").get(e);assert.ok(w&&w.html.includes('<'),'welcome '+e)}
 // A reserves the item; reservation email carries the code and HTML.
 const r=await request('reserve','POST',{ids:[item.data.id]},A);assert.equal(r.status,200);
 const rm=db.prepare("SELECT subject,body,html FROM outbox WHERE recipient='wl-a@example.test' AND subject LIKE 'Ta réservation Cintre%' ORDER BY created DESC LIMIT 1").get();
 assert.ok(rm&&rm.body.includes(r.data[0].code)&&rm.html.includes(r.data[0].code),'reservation mail');
 // B and C join the queue; toggle off/on works.
 assert.deepEqual((await request('waitlist','POST',{item:item.data.id},B)).data,{joined:true});
 assert.deepEqual((await request('waitlist','POST',{item:item.data.id},B)).data,{joined:false});
 assert.deepEqual((await request('waitlist','POST',{item:item.data.id},B)).data,{joined:true});
 assert.deepEqual((await request('waitlist','POST',{item:item.data.id},C)).data,{joined:true});
 assert.equal((await request('waitlist','GET',null,B)).data.length,1);
 assert.equal((await request('waitlist','GET',null,shop)).status,403);
 // A cancels: B is first in line, gets the notice and the email; C stays queued.
 assert.equal((await request('reservation-action','POST',{id:r.data[0].id,action:'cancel'},A)).status,200);
 assert.ok((await request('notifications','GET',null,B)).data.some(n=>n.title==='C’est ton tour !'));
 assert.ok(!(await request('notifications','GET',null,C)).data.some(n=>n.title==='C’est ton tour !'));
 assert.ok(db.prepare("SELECT 1 x FROM outbox WHERE recipient='wl-b@example.test' AND subject LIKE 'C’est ton tour%'").get());
 assert.equal(db.prepare("SELECT notified FROM waitlist WHERE item=? AND user=(SELECT id FROM users WHERE email='wl-b@example.test')").get(item.data.id).notified,1);
 // B's 2 h window lapses: the next request sweeps and promotes C.
 db.prepare("UPDATE waitlist SET notified_at=? WHERE item=?").run(Date.now()-3*3600000,item.data.id);
 await request('catalog');
 assert.ok((await request('notifications','GET',null,C)).data.some(n=>n.title==='C’est ton tour !'));
 assert.equal(db.prepare("SELECT COUNT(*) c FROM waitlist WHERE item=?").get(item.data.id).c,1);
 // C reserves within the window; the queue empties.
 const r2=await request('reserve','POST',{ids:[item.data.id]},C);assert.equal(r2.status,200);
 assert.equal(db.prepare("SELECT COUNT(*) c FROM waitlist WHERE item=?").get(item.data.id).c,0);
});

test('Notifications APNs : jeton fournisseur ES256 signé et vérifiable',async()=>{
 const {generateKeyPairSync,verify}=await import('node:crypto');
 const {publicKey,privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'});
 const pem=privateKey.export({type:'pkcs8',format:'pem'});
 const {apnsJwt}=await import('./lib/apns.mjs');
 const token=apnsJwt(pem,'KEYID12345','TEAMID6789',1700000000);
 const [h,p,sig]=token.split('.');
 assert.deepStrictEqual(JSON.parse(Buffer.from(h,'base64url').toString()),{alg:'ES256',kid:'KEYID12345'});
 const claims=JSON.parse(Buffer.from(p,'base64url').toString());
 assert.strictEqual(claims.iss,'TEAMID6789');assert.strictEqual(claims.iat,1700000000);
 assert.ok(verify('sha256',Buffer.from(h+'.'+p),{key:publicKey,dsaEncoding:'ieee-p1363'},Buffer.from(sig,'base64url')));
});
test('Mode swipe : revoir les pièces passées et en récupérer une',async()=>{
 const shop=await login('boutique1');
 const mk=async title=>(await request('shop/items','POST',{title,category:'Hauts',size:'M',price:19,photos:['/images/item-0.webp']},shop)).data.id;
 const a=await mk('Pièce swipe A'),b=await mk('Pièce swipe B');
 const p=await request('register','POST',{email:'swipe@example.test',name:'Sacha',lastName:'Test',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',role:'client',phone:'0612345678'});
 assert.equal(p.status,200);
 const cookie=p.cookie;
 assert.equal((await request('swipe/passed','GET',null,cookie)).data.count,0);
 assert.equal((await request('swipe/passed','GET',null,'')).status,401);
 for(const id of [a,b])assert.equal((await request('swipe','POST',{item:id,action:'pass'},cookie)).status,200);
 const passed=await request('swipe/passed','GET',null,cookie);
 assert.equal(passed.data.count,2);
 assert.deepStrictEqual(passed.data.items.map(x=>x.id),[b,a]);
 assert.ok(passed.data.items[0].shop_name&&passed.data.items[0].photos.length&&passed.data.items[0].size);
 const deck=await request('swipe','GET',null,cookie);
 assert.ok(!deck.data.deck.some(x=>x.id===a),'une pièce passée reste hors du paquet');
 const rec=await request('swipe','POST',{item:a,action:'recover'},cookie);
 assert.equal(rec.status,200);assert.equal(rec.data.item.id,a);
 assert.equal((await request('swipe/passed','GET',null,cookie)).data.count,1);
 assert.ok((await request('swipe','GET',null,cookie)).data.deck.some(x=>x.id===a),'la pièce récupérée revient dans le paquet');
 assert.equal((await request('swipe','POST',{item:a,action:'pass'},cookie)).status,200);
 assert.equal((await request('swipe/passed','GET',null,cookie)).data.count,2,'repassée, elle réapparaît dans les passées');
 const other=(await request('register','POST',{email:'swipe2@example.test',name:'Lou',lastName:'Test',password:'LongSecure2026!',confirmPassword:'LongSecure2026!',consent:'on',role:'client',phone:'0612345679'})).cookie;
 assert.equal((await request('reserve','POST',{ids:[b]},other)).status,200);
 const gone=await request('swipe','POST',{item:b,action:'recover'},cookie);
 assert.equal(gone.status,409,'une pièce réservée ne peut pas être récupérée');
 assert.equal((await request('swipe/passed','GET',null,cookie)).data.items.find(x=>x.id===b).status,'reserved');
});

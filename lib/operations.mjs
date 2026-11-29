// Shared pilot operations. All authorization is enforced server-side.
const clean=(x,n=500)=>String(x??'').trim().slice(0,n);
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status})};
export const defaultPolicy={postcodes:['34000','34070','34080','34090'],windows:['10:00–14:00','14:00–18:00','18:00–20:00'],fee:500,additionalFee:150};
export const effectivePrice=i=>i.sale_price!=null&&i.sale_price>=100&&i.sale_price<i.price?Number(i.sale_price):Number(i.price);
export async function deliveryEnabled(get){const row=await get("SELECT value FROM operations_settings WHERE key='delivery_enabled'");return row?.value==='true'}
export async function referralEnabled(get){const row=await get("SELECT value FROM operations_settings WHERE key='referral_enabled'");return row?row.value==='true':true}
export async function policy(get){const row=await get("SELECT value FROM operations_settings WHERE key='delivery'");return row?JSON.parse(row.value):defaultPolicy}
export function validateDelivery(d,p,b){if(!d)return null;if(!p.postcodes.includes(d.postcode))fail('Cette adresse est en dehors de notre zone de livraison.');const window=clean(b.deliveryWindow,40);if(window&&!p.windows.includes(window))fail('Créneau de livraison indisponible.');return {...d,window}}
export async function operationRoute({p,m,b,u,run,get,all,authRequired,shopRequired,notice,audit,uid,now,resQuery}){
 if(p==='delivery/policy'&&m==='GET')return policy(get);
 if(p==='admin/referral-toggle'&&m==='POST'){authRequired(u,['admin']);if(typeof b.enabled!=='boolean')fail('État invalide.');await run("INSERT INTO operations_settings(key,value) VALUES('referral_enabled',?) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value",String(b.enabled));await audit(u.id,b.enabled?'referral-enabled':'referral-disabled','referral');return {enabled:b.enabled}}
 if(p==='admin/delivery-toggle'&&m==='POST'){authRequired(u,['admin']);if(typeof b.enabled!=='boolean')fail('État de livraison invalide.');await run("INSERT INTO operations_settings(key,value) VALUES('delivery_enabled',?) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value",String(b.enabled));await audit(u.id,b.enabled?'delivery-enabled':'delivery-disabled','delivery');return {enabled:b.enabled}}

 if(p==='admin/policy'&&m==='POST'){
  authRequired(u,['admin']);const postcodes=[...new Set(clean(b.postcodes,500).split(/[\s,;]+/).filter(Boolean))],windows=[...new Set(clean(b.windows,500).split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean))];
  if(!postcodes.length||postcodes.some(x=>!/^\d{5}$/.test(x))||!windows.length||windows.some(x=>!/^([01]\d|2[0-3]):[0-5]\d[–-]([01]\d|2[0-3]):[0-5]\d$/.test(x)))fail('Codes postaux et créneaux valides requis.');
  const fee=Math.round(Number(b.fee)*100),additionalFee=b.additionalFee===undefined||b.additionalFee===''?150:Math.round(Number(b.additionalFee)*100);if(!Number.isInteger(fee)||fee<0||fee>5000||!Number.isInteger(additionalFee)||additionalFee<0||additionalFee>5000)fail('Frais de livraison invalides (0 à 50 €).');
  await run("INSERT INTO operations_settings(key,value) VALUES('delivery',?) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value",JSON.stringify({postcodes,windows,fee,additionalFee}));await audit(u.id,'delivery-policy','delivery');return {ok:true}
 }
 if(p==='admin/couriers'&&m==='GET'){authRequired(u,['admin']);return all("SELECT id,name,email,blocked FROM users WHERE role='courier' ORDER BY name")}
 if(p==='admin/couriers'&&m==='POST'){
  authRequired(u,['admin']);const user=await get("SELECT id,role,blocked FROM users WHERE email=?",clean(b.email,254).toLowerCase());
  if(!user||user.role!=='client'||user.blocked)fail('Un compte client actif doit déjà exister.',404);
  if(await get("SELECT id FROM reservations WHERE user=? AND status='active'",user.id))fail('Ce compte a des réservations actives.');
  await run("UPDATE users SET role='courier' WHERE id=? AND role='client'",user.id);await run("DELETE FROM sessions WHERE user=?",user.id);await audit(u.id,'courier-promote',user.id);return {ok:true}
 }
 if(p==='admin/assign'&&m==='POST'){
  authRequired(u,['admin']);const group=clean(b.group,80),courier=clean(b.courier,80);
  if(!(await get("SELECT id FROM users WHERE id=? AND role='courier' AND blocked=0",courier)))fail('Livreur indisponible.');
  if(!(await get("SELECT id FROM reservations WHERE delivery_group=? AND fulfillment='delivery' AND status='active' AND delivery_status IN ('pending','accepted')",group)))fail('Collecte non attribuable.',409);
  await run("INSERT INTO delivery_jobs(group_id,courier) VALUES(?,?) ON CONFLICT(group_id) DO UPDATE SET courier=EXCLUDED.courier WHERE delivery_jobs.dispatched_at=0",group,courier);
  await notice(courier,'Nouvelle collecte','Une livraison Cintre t’a été attribuée.');await audit(u.id,'delivery-assign',group);return {ok:true}
 }
 if(p==='courier/deliveries'&&m==='GET'){authRequired(u,['courier']);return (await all(resQuery+" WHERE r.fulfillment='delivery' AND r.delivery_group IN (SELECT group_id FROM delivery_jobs WHERE courier=?) ORDER BY r.created DESC",u.id)).map(r=>({id:r.id,delivery_group:r.delivery_group,delivery_status:r.delivery_status,status:r.status,created:r.created,shop_name:r.shop_name,address:r.address,hours:r.hours,title:r.title,size:r.size,amount:r.amount,delivery_fee:r.delivery_fee,delivery_details:r.status==='active'?r.delivery_details:'{}',customer:r.status==='active'?r.customer:''}))}
 if(p==='delivery/proof'&&m==='POST'){authRequired(u,['client']);const group=clean(b.group,80);if(!(await get("SELECT id FROM reservations WHERE user=? AND delivery_group=? AND delivery_status='dispatched' AND status='active'",u.id,group)))fail('Code indisponible.',404);const j=await get('SELECT proof FROM delivery_jobs WHERE group_id=?',group);if(!j?.proof)fail('Code indisponible.',404);return {code:j.proof}}
 if(p==='admin/delivery-jobs'&&m==='GET'){authRequired(u,['admin']);return all('SELECT group_id,courier,dispatched_at,delivered_at FROM delivery_jobs')}
 if(p==='cases'&&m==='GET'){authRequired(u,['client','admin']);return u.role==='admin'?all('SELECT * FROM support_cases ORDER BY created DESC LIMIT 300'):all('SELECT * FROM support_cases WHERE customer=? ORDER BY created DESC',u.id)}
 if(p==='cases'&&m==='POST'){authRequired(u,['client']);const reservation=clean(b.reservation,80),kind=clean(b.kind,20),reason=clean(b.reason,1000);if(!['refund','dispute'].includes(kind)||reason.length<10)fail('Précise la demande (10 caractères minimum).');if(!(await get('SELECT id FROM reservations WHERE id=? AND user=?',reservation,u.id)))fail('Réservation introuvable.',404);if(await get("SELECT id FROM support_cases WHERE reservation=? AND status IN ('open','review')",reservation))fail('Une demande est déjà ouverte.',409);await run('INSERT INTO support_cases(id,customer,reservation,kind,reason,created) VALUES(?,?,?,?,?,?)',uid(),u.id,reservation,kind,reason,now());return {ok:true}}
 if(p==='admin/cases'&&m==='POST'){authRequired(u,['admin']);const id=clean(b.id,80),status=clean(b.status,20),note=clean(b.note,1000);if(!['review','resolved','rejected'].includes(status)||!note)fail('Statut et réponse requis.');const c=await get('SELECT * FROM support_cases WHERE id=?',id);if(!c)fail('Demande introuvable.',404);await run('UPDATE support_cases SET status=?,note=?,updated=? WHERE id=?',status,note,now(),id);await notice(c.customer,'Demande mise à jour','Consulte ton espace assistance.');await audit(u.id,'support-'+status,id);return {ok:true}}
 if(p==='shop/promotion'&&m==='POST'){const s=await shopRequired(u),id=clean(b.id,80),i=await get('SELECT * FROM items WHERE id=? AND shop=?',id,s.id);if(!i||i.status!=='available')fail('Article disponible requis.',404);const value=b.salePrice===''||b.salePrice==null?null:Math.round(Number(b.salePrice)*100);if(value!==null&&(!Number.isInteger(value)||value<100||value>=i.price))fail('Le prix promotionnel doit être inférieur au prix habituel et au moins 1 €.');
  await run("UPDATE items SET sale_price=? WHERE id=? AND shop=? AND status='available'",value,id,s.id);return {ok:true}}
 if(p==='sponsor'&&m==='GET'){const row=await get("SELECT value FROM operations_settings WHERE key='sponsor'");return row?JSON.parse(row.value): {enabled:false}}
 if(p==='admin/sponsor'&&m==='POST'){authRequired(u,['admin']);const enabled=b.enabled===true||b.enabled==='on',name=clean(b.name,70),message=clean(b.message,180),url=clean(b.url,300);if(enabled&&(!name||!message))fail('Nom et message requis.');if(url){try{if(new URL(url).protocol!=='https:')throw Error()}catch{fail('Lien HTTPS requis.')}}await run("INSERT INTO operations_settings(key,value) VALUES('sponsor',?) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value",JSON.stringify({enabled,name,message,url}));await audit(u.id,'sponsor-update','sponsor');return {ok:true}}
 return undefined
}

// Private account metadata, stored with preferences but never returned in preference payloads.
const clean=(v,n=100)=>String(v??'').trim().slice(0,n);
const fail=message=>{throw Object.assign(new Error(message),{status:400})};
export function accountPrefs(raw){try{const o=JSON.parse(raw||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch{return {}}}
export function privateProfile(raw){return accountPrefs(raw)._profile||{}}
export function displayPrefs(raw){const {_profile,_pushSubscriptions,...p}=typeof raw==='string'?accountPrefs(raw):raw||{};return p}
export function parseProfile(b,role,{registration=false,existing={}}={}){
 const name=clean(b.name),lastName=clean(b.lastName,100),phone=clean(b.phone,30),city=clean(b.city,100),postcode=clean(b.postcode,12);
 if(!name||!lastName)fail('Prénom et nom obligatoires.');
 if(phone&&!/^\+?[0-9 ().-]{7,30}$/.test(phone))fail('Numéro de téléphone invalide.');
 if(postcode&&!/^\d{5}$/.test(postcode))fail('Code postal français à 5 chiffres requis.');
 const p={...existing,lastName,phone,city,postcode};
 if(registration){if(b.consent!=='on'&&b.consent!==true)fail('Accepte les conditions d’utilisation avant de créer ton compte.');p.termsAcceptedAt=Date.now();p.termsVersion='pilot-2026-11';}
 if(role==='shop'){
  const legalName=clean(b.legalName,160),siret=clean(b.siret,25).replace(/\s/g,''),businessEmail=clean(b.businessEmail,254).toLowerCase(),website=clean(b.website,250);
  if(!legalName||!/^\d{14}$/.test(siret)||!phone||!city||!postcode||!clean(b.address,180))fail('Raison sociale, SIRET (14 chiffres), téléphone, ville et code postal obligatoires.');
  if(businessEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessEmail))fail('E-mail professionnel invalide.');
  if(website){let u;try{u=new URL(website)}catch{fail('Lien du site invalide.')}if(!['http:','https:'].includes(u.protocol))fail('Lien du site invalide.')}
  if(registration&&b.traderDeclaration!=='on'&&b.traderDeclaration!==true)fail('Confirme la déclaration professionnelle.');
  Object.assign(p,{legalName,siret,businessEmail,website,street:clean(b.address,180),traderDeclarationAt:registration?Date.now():existing.traderDeclarationAt||null});
 }
 return p
}
export function adminUser(u){const {prefs,...safe}=u;return {...safe,profile:privateProfile(prefs)}}

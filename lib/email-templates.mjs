// Branded transactional email templates for Cintre. Plain text + HTML.
const BRAND='#1d3b2a',CREAM='#f7f3ec';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function shell(title,inner,cta){
return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title></head>'
+'<body style="margin:0;padding:0;background:'+CREAM+';font-family:Georgia,serif;color:#222">'
+'<div style="max-width:560px;margin:0 auto;padding:24px">'
+'<div style="background:'+BRAND+';border-radius:12px 12px 0 0;padding:20px 28px"><span style="color:#fff;font-size:24px;font-style:italic">cintre</span><span style="color:#cfe0d4;font-size:11px;letter-spacing:2px;display:block;margin-top:4px">SECONDE MAIN · MONTPELLIER</span></div>'
+'<div style="background:#fff;border:1px solid #e5ddd0;border-top:none;border-radius:0 0 12px 12px;padding:28px">'
+inner
+(cta?'<p style="text-align:center;margin:28px 0 8px"><a href="'+esc(cta.url)+'" style="background:'+BRAND+';color:#fff;text-decoration:none;padding:12px 28px;border-radius:999px;font-family:Arial,sans-serif;font-size:14px">'+esc(cta.label)+'</a></p>':'')
+'</div>'
+'<p style="font-family:Arial,sans-serif;font-size:11px;color:#8a8378;text-align:center;padding:16px">Cintre · Montpellier · <a href="https://cintre-nu.vercel.app/#legal" style="color:#8a8378">Confidentialité & mentions légales</a> · <a href="mailto:Cintre.app34@gmail.com" style="color:#8a8378">Cintre.app34@gmail.com</a></p>'
+'</div></body></html>'}
const H=(t,s)=>'<h1 style="font-size:22px;margin:0 0 12px">'+esc(t)+'</h1>'+(s?'<p style="font-family:Arial,sans-serif;font-size:14px;color:#666;margin:0 0 16px">'+esc(s)+'</p>':'');
const P=t=>'<p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;margin:0 0 14px">'+t+'</p>';
const CODE=c=>'<p style="text-align:center;margin:20px 0"><span style="display:inline-block;background:'+CREAM+';border:1px dashed '+BRAND+';border-radius:10px;padding:14px 30px;font-size:26px;letter-spacing:3px;font-weight:bold">'+esc(c)+'</span></p>';
export function renderEmail(kind,d={},base='https://cintre-nu.vercel.app'){
switch(kind){
case 'welcome':return {subject:'Bienvenue sur Cintre',text:'Bienvenue sur Cintre, '+d.name+' ! Explore les friperies de Montpellier et réserve tes pépites en ligne : '+base,html:shell('Bienvenue sur Cintre',H('Bienvenue, '+d.name)+P('Les friperies de Montpellier, dans ta poche. Réserve une pièce en ligne : elle t’est gardée 48 h en boutique. Tu l’essaies, tu paies sur place. Rien n’est débité en ligne.'),{url:base,label:'Explorer le rayon'})};
case 'reservation':return {subject:'Ta réservation Cintre · '+d.code,text:'Réservation confirmée : '+d.title+'. Code de retrait : '+d.code+'. Retrait sous 48 h à '+d.shop+', '+d.address+'.',html:shell('Réservation confirmée',H('Ta pépite t’attend',d.shop)+P('<strong>'+esc(d.title)+'</strong> est réservée pour toi pendant 48 h. Présente ce code en boutique pour l’essayer et la régler sur place :')+CODE(d.code)+P(esc(d.address))+'', {url:base+'/#reservations',label:'Voir ma réservation'})};
case 'expiry-reminder':return {subject:'Plus que quelques heures · '+d.code,text:'Ta réservation '+d.title+' ('+d.code+') expire bientôt. Passe en boutique pour la retirer : '+d.shop+', '+d.address+'.',html:shell('Ta réservation expire bientôt',H('Dernière ligne droite',d.shop)+P('<strong>'+esc(d.title)+'</strong> ne sera plus gardée après demain. Présente ton code en boutique :')+CODE(d.code),{url:base+'/#reservations',label:'Prolonger de 24 h'})};
case 'pickup':return {subject:'Retrait confirmé · '+d.shop,text:'Merci ! '+d.title+' a bien été retirée chez '+d.shop+'. Tu peux laisser un avis sur la boutique.',html:shell('Retrait confirmé',H('Belle trouvaille !',d.shop)+P('<strong>'+esc(d.title)+'</strong> est à toi. Un mot sur la boutique aide les autres chineurs :'),{url:base+'/#shop-public/'+d.shopId,label:'Laisser un avis'})};
case 'waitlist':return {subject:'C’est ton tour · '+d.title,text:d.title+' est de nouveau disponible chez '+d.shop+'. Tu as 2 h pour la réserver : '+base+'/#item/'+d.item,html:shell('C’est ton tour !',H('La pièce que tu guettais est libre',d.shop)+P('<strong>'+esc(d.title)+'</strong> vient d’être remise en rayon. Elle est gardée pour toi pendant 2 h :'),{url:base+'/#item/'+d.item,label:'Réserver maintenant'})};
default:return null}}

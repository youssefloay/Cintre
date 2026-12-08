// Branded transactional email templates for Cintre. Plain text + HTML (table layout, inline styles).
const GREEN='#354a3d',CREAM='#f7f5f0',INK='#242422',MUTED='#6b6b61',LINE='#dddcd5',ACCENT='#a34d38';
const SITE='https://cintre.fr',LOGO=SITE+'/icon-192.png',CONTACT='contact@cintre.fr';
const SERIF="Georgia,'Times New Roman',serif",SANS="-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// d.unsubscribe: optional URL; when present the footer shows the unsubscribe link.
function shell(title,pre,inner,cta,foot){
return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>'+esc(title)+'</title></head>'
+'<body style="margin:0;padding:0;background:'+CREAM+';">'
+'<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:'+CREAM+';font-size:1px;line-height:1px">'+esc(pre)+'</div>'
+'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:'+CREAM+'"><tr><td align="center" style="padding:24px 12px">'
+'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">'
// header
+'<tr><td style="background:'+GREEN+';border-radius:16px 16px 0 0;padding:22px 28px">'
+'<table role="presentation" cellpadding="0" cellspacing="0"><tr>'
+'<td style="vertical-align:middle"><img src="'+LOGO+'" width="48" height="48" alt="cintre" style="display:block;border:0;border-radius:12px;border:1px solid #4a6154"></td>'
+'<td style="vertical-align:middle;padding-left:14px"><div style="font-family:'+SERIF+';font-size:30px;line-height:30px;color:#ffffff;font-weight:bold;letter-spacing:-0.5px">cintre</div>'
+'<div style="font-family:'+SANS+';font-size:11px;letter-spacing:2px;color:#cfdcd3;margin-top:5px">LES FRIPERIES, DANS TA POCHE</div></td>'
+'</tr></table></td></tr>'
// body
+'<tr><td style="background:#ffffff;border-left:1px solid '+LINE+';border-right:1px solid '+LINE+';padding:32px 28px 28px">'
+inner
+(cta?'<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:26px auto 6px"><tr><td style="background:'+GREEN+';border-radius:999px"><a href="'+esc(cta.url)+'" style="display:inline-block;padding:14px 32px;font-family:'+SANS+';font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">'+esc(cta.label)+'</a></td></tr></table>':'')
+(title==='Nouveau message support'?'':SIGN)+'</td></tr>'
// footer
+'<tr><td style="background:#ffffff;border:1px solid '+LINE+';border-top:1px solid '+LINE+';border-radius:0 0 16px 16px;padding:18px 28px;font-family:'+SANS+';font-size:12px;line-height:1.6;color:'+MUTED+';text-align:center">'
+'<strong style="color:'+GREEN+'">Cintre</strong> · Les friperies, dans ta poche.<br>'
+'<a href="'+SITE+'" style="color:'+GREEN+'">cintre.fr</a> · <a href="mailto:'+CONTACT+'" style="color:'+GREEN+'">'+CONTACT+'</a> · <a href="'+SITE+'/#legal" style="color:'+GREEN+'">Mentions légales et confidentialité</a>'
+(foot?'<br><span style="color:#8a8a80">'+foot+'</span>':'')
+'</td></tr>'
+'</table></td></tr></table></body></html>'}
const H=(t,s)=>'<h1 style="margin:0 0 6px;font-family:'+SERIF+';font-size:26px;line-height:1.25;color:'+INK+';font-weight:normal">'+esc(t)+'</h1>'+(s?'<p style="margin:0 0 18px;font-family:'+SANS+';font-size:14px;color:'+MUTED+'">'+esc(s)+'</p>':'<div style="height:12px"></div>');
const P=t=>'<p style="margin:0 0 14px;font-family:'+SANS+';font-size:15px;line-height:1.65;color:#3a3a36">'+t+'</p>';
const SMALL=t=>'<p style="margin:14px 0 0;font-family:'+SANS+';font-size:13px;line-height:1.6;color:'+MUTED+'">'+t+'</p>';
const CODE=c=>'<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:20px auto"><tr><td style="background:'+CREAM+';border:2px dashed '+GREEN+';border-radius:12px;padding:14px 32px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:26px;letter-spacing:3px;font-weight:bold;color:'+GREEN+'">'+esc(c)+'</td></tr></table>';
const BOX=rows=>'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;background:'+CREAM+';border-radius:12px"><tr><td style="padding:14px 18px;font-family:'+SANS+';font-size:14px;line-height:1.7;color:#3a3a36">'+rows+'</td></tr></table>';
const ROW=(k,v)=>'<span style="color:'+MUTED+'">'+esc(k)+'</span> <strong style="color:'+INK+'">'+esc(v)+'</strong><br>';
const SIGN='<p style="margin:22px 0 0;font-family:'+SERIF+';font-size:15px;color:'+INK+'">À très vite,<br><em>L’équipe Cintre</em></p>';
const sig='\n\nÀ très vite,\nL’équipe Cintre\ncintre.fr · '+CONTACT;
const UNSUB='Tu reçois cet e-mail parce que tu as un compte Cintre.';
const unsubHtml=d=>d.unsubscribe?UNSUB+' <a href="'+esc(d.unsubscribe)+'" style="color:#8a8a80">Se désinscrire des e-mails de notification</a>':UNSUB;
const unsubText=d=>d.unsubscribe?'\n\n—\nSe désinscrire des e-mails de notification : '+d.unsubscribe:'';
export function renderEmail(kind,d={},base=SITE){
switch(kind){
case 'welcome':return {subject:'Bienvenue sur Cintre',
text:'Bienvenue sur Cintre, '+d.name+' !\n\nLes friperies, dans ta poche. Réserve une pièce en ligne : elle t’est gardée 24 h en boutique. Tu l’essaies, tu paies sur place. Rien n’est débité en ligne.\n\nExplorer le rayon : '+base+sig+unsubText(d),
html:shell('Bienvenue sur Cintre','Les pépites des friperies de Montpellier, gardées 24 h pour toi.',H('Bienvenue, '+d.name,'Ton compte Cintre est prêt.')+P('Les friperies, dans ta poche. Réserve une pièce en ligne : elle t’est gardée <strong>24 h</strong> en boutique.')+P('Tu l’essaies, tu paies sur place. <strong>Rien n’est débité en ligne.</strong>')+'',{url:base,label:'Explorer le rayon'},unsubHtml(d))};
case 'verify':return {subject:'Vérifie ton e-mail Cintre',
text:'Bienvenue sur Cintre !\n\nConfirme ton adresse e-mail pour sécuriser ton compte :\n'+d.url+'\n\nCe lien est valable 24 h. Si tu n’as pas créé de compte Cintre, ignore ce message.'+sig,
html:shell('Vérifie ton e-mail','Un clic pour confirmer ton adresse et sécuriser ton compte.',H('Confirme ton adresse e-mail','Dernière étape avant de réserver tes pépites.')+P('Clique sur le bouton pour vérifier ton adresse et sécuriser ton compte Cintre.')+SMALL('Le bouton ne marche pas ? Copie ce lien dans ton navigateur :<br><a href="'+esc(d.url)+'" style="color:'+GREEN+';word-break:break-all">'+esc(d.url)+'</a>')+SMALL('Ce lien est valable 24 h. Si tu n’as pas créé de compte Cintre, ignore simplement ce message.')+'',{url:d.url,label:'Confirmer mon e-mail'},'Message de sécurité lié à ton compte Cintre.')};
case 'reset':return {subject:'Réinitialisation de ton mot de passe Cintre',
text:'Tu as demandé à réinitialiser ton mot de passe Cintre.\n\nChoisis un nouveau mot de passe ici (lien valable 1 h) :\n'+d.url+'\n\nSi ce n’est pas toi, ignore ce message : ton mot de passe actuel reste inchangé.'+sig,
html:shell('Réinitialisation du mot de passe','Choisis un nouveau mot de passe. Le lien est valable 1 h.',H('Nouveau mot de passe','Tu as demandé à réinitialiser ton mot de passe.')+P('Clique sur le bouton pour en choisir un nouveau. Le lien est valable <strong>1 heure</strong>.')+SMALL('Le bouton ne marche pas ? Copie ce lien dans ton navigateur :<br><a href="'+esc(d.url)+'" style="color:'+GREEN+';word-break:break-all">'+esc(d.url)+'</a>')+SMALL('Si ce n’est pas toi, ignore ce message : ton mot de passe actuel reste inchangé.')+'',{url:d.url,label:'Choisir un mot de passe'},'Message de sécurité lié à ton compte Cintre.')};
case 'reservation':return {subject:'Ta réservation Cintre · '+d.code,
text:'Réservation confirmée : '+d.title+'.\n\nCode de retrait : '+d.code+'\nBoutique : '+d.shop+'\nAdresse : '+d.address+'\n\n'+(d.until?'Retrait possible '+d.until:'Retrait sous 24 h')+'. Présente ce code en boutique, essaie la pièce et règle sur place.\n\nVoir ma réservation : '+base+'/#reservations'+sig+unsubText(d),
html:shell('Réservation confirmée',(d.until?'Ta pièce est gardée '+d.until:'Ta pièce est gardée 24 h')+'. Code : '+d.code,H('Ta pépite t’attend',d.shop)+P('<strong>'+esc(d.title)+'</strong> est réservée pour toi '+(d.until?'<strong>'+esc(d.until)+'</strong>':'pendant <strong>24 h</strong>')+'. Présente ce code en boutique pour l’essayer et la régler sur place :')+CODE(d.code)+BOX(ROW('Boutique',d.shop)+ROW('Adresse',d.address))+'',{url:base+'/#reservations',label:'Voir ma réservation'},unsubHtml(d))};
case 'expiry-reminder':return {subject:'Plus que quelques heures · '+d.code,
text:'Ta réservation '+d.title+' ('+d.code+') expire bientôt.\n\nPasse en boutique pour la retirer : '+d.shop+', '+d.address+'.\n\nPlus besoin de cette pièce ? Annule ta réservation (gratuit) pour la remettre en rayon : '+base+'/#reservations'+sig+unsubText(d),
html:shell('Ta réservation expire bientôt','Passe en boutique, ou annule si tu n’en veux plus.',H('Dernière ligne droite',d.shop)+P('<strong>'+esc(d.title)+'</strong> ne sera bientôt plus gardée. Si tu n’en veux plus, annule ta réservation pour la remettre en rayon. Présente ton code en boutique :')+CODE(d.code)+BOX(ROW('Boutique',d.shop)+ROW('Adresse',d.address))+'',{url:base+'/#reservations',label:'Voir ma réservation'},unsubHtml(d))};
case 'pickup':return {subject:'Retrait confirmé · '+d.shop,
text:'Merci ! '+d.title+' a bien été retirée chez '+d.shop+'.\n\nUn mot sur la boutique aide les autres chineurs : '+base+'/#shop-public/'+d.shopId+sig+unsubText(d),
html:shell('Retrait confirmé','Merci de donner une seconde vie à ta trouvaille.',H('Belle trouvaille !',d.shop)+P('<strong>'+esc(d.title)+'</strong> est à toi. Un mot sur la boutique aide les autres chineurs :')+'',{url:base+'/#shop-public/'+d.shopId,label:'Laisser un avis'},unsubHtml(d))};
case 'waitlist':return {subject:'C’est ton tour · '+d.title,
text:d.title+' est de nouveau disponible chez '+d.shop+'.\n\nTu as 2 h pour la réserver : '+base+'/#item/'+d.item+sig+unsubText(d),
html:shell('C’est ton tour !','La pièce que tu guettais est libre. Gardée 2 h pour toi.',H('La pièce que tu guettais est libre',d.shop)+P('<strong>'+esc(d.title)+'</strong> vient d’être remise en rayon. Elle est gardée pour toi pendant <strong>2 h</strong> :')+'',{url:base+'/#item/'+d.item,label:'Réserver maintenant'},unsubHtml(d))};
case 'notice':return {subject:d.title,
text:d.title+'\n\n'+d.body+(d.link?'\n\nOuvrir dans Cintre : '+base+'/'+d.link:'')+sig+unsubText(d),
html:shell(d.title,d.body,H(d.title)+P(esc(d.body).replace(/\n/g,'<br>')),d.link?{url:base+'/'+d.link,label:'Ouvrir dans Cintre'}:null,unsubHtml(d))};
case 'shop-review':return {subject:'Nouvelle boutique à valider · '+d.shop,
text:'Nouvelle boutique inscrite sur Cintre, en attente de validation.\n\nBoutique : '+d.shop+'\nAdresse : '+d.address+(d.hood?'\nQuartier : '+d.hood:'')+'\nResponsable : '+d.owner+' ('+d.email+')'+(d.hours?'\nHoraires : '+d.hours:'')+(d.description?'\n\n'+d.description:'')+'\n\nValider : '+d.approve+'\nRefuser : '+d.reject+'\n\nTant qu’elle n’est pas validée, la boutique reste invisible dans l’application.',
html:shell('Nouvelle boutique à valider','« '+d.shop+' » vient de s’inscrire. Valide ou refuse en un clic.',H('Nouvelle boutique à valider',d.shop)+BOX(ROW('Boutique',d.shop)+ROW('Adresse',d.address)+(d.hood?ROW('Quartier',d.hood):'')+ROW('Responsable',d.owner)+ROW('E-mail',d.email)+(d.hours?ROW('Horaires',d.hours):''))+(d.description?P(esc(d.description)):'')+P('Tant qu’elle n’est pas validée, la boutique reste <strong>invisible</strong> dans l’application.')+'<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:8px auto 0"><tr><td style="background:#354a3d;border-radius:999px"><a href="'+esc(d.approve)+'" style="display:inline-block;padding:12px 26px;font-family:'+SANS+';font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none">Valider</a></td><td width="12"></td><td style="background:#a34d38;border-radius:999px"><a href="'+esc(d.reject)+'" style="display:inline-block;padding:12px 26px;font-family:'+SANS+';font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none">Refuser</a></td></tr></table>',null,'Alerte administrateur Cintre. Chaque lien ouvre une page de confirmation avant d’appliquer le choix.')};
case 'support':return {subject:'Nouveau message support Cintre',
text:'Nouveau message support Cintre\n\nDe : '+d.name+' ('+d.email+')'+(d.ref?'\nRéférence : '+d.ref:'')+'\n\n'+d.message,
html:shell('Nouveau message support','De '+d.name+' ('+d.email+')',H('Nouveau message support',d.name+' · '+d.email)+(d.ref?BOX(ROW('Référence',d.ref)):'')+'<div style="margin:16px 0;padding:16px 18px;border-left:4px solid '+GREEN+';background:'+CREAM+';border-radius:0 12px 12px 0;font-family:'+SANS+';font-size:15px;line-height:1.65;color:#3a3a36;white-space:pre-wrap">'+esc(d.message)+'</div>'+SMALL('Réponds directement à '+esc(d.email)+' depuis ta boîte contact.'),{url:'mailto:'+d.email,label:'Répondre à '+d.name},'Message reçu via le formulaire d’aide de l’app.')};
default:return null}}

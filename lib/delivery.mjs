const text=(v,n)=>String(v??'').trim().slice(0,n);
const err=message=>{throw Object.assign(new Error(message),{status:400})};
export const DELIVERY_FEE=500;
export const ADDITIONAL_SHOP_FEE=150;
export function deliveryDetails(b){
 if(b.fulfillment!=='delivery')return null;
 const recipient=text(b.deliveryRecipient,120),phone=text(b.deliveryPhone,30),street=text(b.deliveryStreet,200),postcode=text(b.deliveryPostcode,8),city=text(b.deliveryCity,100),instructions=text(b.deliveryInstructions,300);
 if(!recipient||!street||!city||!/^\d{5}$/.test(postcode)||!/^\+?[0-9 ().-]{7,30}$/.test(phone))err('Nom, téléphone et adresse complète de livraison requis.');
 return {recipient,phone,street,postcode,city,instructions}
}
export function deliveryTransition(current,action){const next={accept:['pending','accepted'],dispatch:['accepted','dispatched'],deliver:['dispatched','delivered']}[action];if(!next||current!==next[0])err('Transition de livraison invalide.');return next[1]}

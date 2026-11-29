import {sign,createPrivateKey,verify} from 'node:crypto';
import {connect} from 'node:http2';
export const apnsConfigured=()=>!!(process.env.APNS_KEY_ID&&process.env.APNS_TEAM_ID&&process.env.APNS_PRIVATE_KEY&&process.env.APNS_TOPIC);
const host=()=>process.env.APNS_SANDBOX==='1'?'https://api.sandbox.push.apple.com':'https://api.push.apple.com';
// ES256 JWS for APNs provider auth, refreshed before Apple's 60-minute expiry.
export function apnsJwt(pem=process.env.APNS_PRIVATE_KEY,kid=process.env.APNS_KEY_ID,tid=process.env.APNS_TEAM_ID,iat=Math.floor(Date.now()/1000)){
 const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),input=b({alg:'ES256',kid})+'.'+b({iss:tid,iat});
 const sig=sign('sha256',Buffer.from(input),{key:createPrivateKey(pem),dsaEncoding:'ieee-p1363'});
 return input+'.'+sig.toString('base64url');
}
let cached={token:'',iat:0};
const jwt=()=>{const nowS=Math.floor(Date.now()/1000);if(!cached.token||nowS-cached.iat>3000)cached={token:apnsJwt(undefined,undefined,undefined,nowS),iat:nowS};return cached.token};
// One HTTP/2 session per queue run; returns per-token results so callers can prune dead tokens.
export async function sendApnsBatch(tokens,payload){
 const results=[];
 if(!tokens.length||!apnsConfigured())return results;
 const session=connect(host());
 try{
  for(const token of tokens){
   const result=await new Promise(resolve=>{
    let status=0,body='';
    const req=session.request({':method':'POST',':path':'/3/device/'+token,authorization:'bearer '+jwt(),'apns-topic':process.env.APNS_TOPIC,'apns-push-type':'alert','apns-priority':'10'});
    req.setEncoding('utf8');
    req.on('response',h=>{status=h[':status']||0});
    req.on('data',c=>{body+=c});
    req.on('end',()=>{let reason='';try{reason=JSON.parse(body).reason||''}catch{}resolve({token,status,reason})});
    req.on('error',()=>resolve({token,status:0,reason:'StreamError'}));
    req.end(JSON.stringify({aps:{alert:{title:payload.title,body:payload.body},sound:'default','thread-id':'cintre'}}));
   });
   results.push(result);
  }
 }finally{session.close()}
 return results;
}

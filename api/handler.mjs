import {handler} from '../lib/server.mjs';
export default {async fetch(request){
  const headers=Object.fromEntries(request.headers);
  const req={url:request.url,method:request.method,headers,socket:{remoteAddress:headers['x-forwarded-for']?.split(',')[0]||'unknown'},async *[Symbol.asyncIterator](){if(request.body){const reader=request.body.getReader();try{for(;;){const v=await reader.read();if(v.done)break;yield Buffer.from(v.value)}}finally{reader.releaseLock()}}}};
  let status=200,body=null;const outHeaders=new Headers();
  const res={setHeader(k,v){outHeaders.set(k,v)},writeHead(s,h={}){status=s;for(const [k,v] of Object.entries(h))outHeaders.set(k,v)},end(v){body=v??null}};
  await handler(req,res);
  return new Response(body,{status,headers:outHeaders});
}};

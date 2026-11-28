// Preview-only SQLite sandbox; never select it based on request inputs.
const mock = process.env.VERCEL_ENV === 'preview' && (!process.env.VERCEL_GIT_COMMIT_REF || process.env.VERCEL_GIT_COMMIT_REF === 'dev');
let backend;
async function getBackend(){
  if (!backend) backend = mock ? (async()=>{
    process.env.CINTRE_MOCK='1';
    process.env.DEMO='1';
    process.env.CINTRE_TEST='1';
    const {server}=await import('../server.mjs');
    return server.listeners('request')[0];
  })() : import('../lib/server.mjs').then(m=>m.handler);
  return backend;
}
export default {async fetch(request){
  const headers=Object.fromEntries(request.headers);
  const req={url:request.url,method:request.method,headers,socket:{remoteAddress:headers['x-forwarded-for']?.split(',')[0]||'unknown'},async *[Symbol.asyncIterator](){if(request.body){const reader=request.body.getReader();try{for(;;){const v=await reader.read();if(v.done)break;yield Buffer.from(v.value)}}finally{reader.releaseLock()}}}};
  let status=200,body=null;const outHeaders=new Headers();
  const res={setHeader(k,v){outHeaders.set(k,v)},writeHead(s,h={}){status=s;for(const [k,v] of Object.entries(h))outHeaders.set(k,v)},end(v){body=v??null}};
  if(mock){
    const url=new URL(req.url);
    const routed=url.searchParams.get('__path');
    if(routed!==null){url.pathname='/api/'+routed;url.searchParams.delete('__path')}
    if(url.pathname.startsWith('/api/media/'))url.pathname=url.pathname.slice(4);
    req.url=url.toString();
  }
  await (await getBackend())(req,res);
  return new Response(body,{status,headers:outHeaders});
}};

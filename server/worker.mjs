import {createMatchApi} from './match-api.mjs';
import {DurableMatchStore} from './durable-store.mjs';
import {validWord} from './lexicon.mjs';
const ID=/^[0-9a-f]{32}$/;
const failure=(status,message)=>new Response(JSON.stringify({error:message}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export class PrivateMatch {
 constructor(ctx,env){this.ctx=ctx;this.env=env;this.store=new DurableMatchStore(ctx.storage);}
 fetch(request){return createMatchApi({store:this.store,validWord,allocateId:()=>request.headers.get('x-jargon-route-id')||''})(request);}
}
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(request);
 const parts=url.pathname.split('/').filter(Boolean);
 if(parts[0]!=='api'||parts[1]!=='matches')return failure(404,'Not found');
 if(request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return failure(403,'Origin not allowed');
 // Separate object per match. Creation is routed to a fresh opaque object name,
 // then the API-generated public id is mapped to it using the same route id.
 if(parts.length===2&&request.method==='POST'){
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  const stub=env.MATCHES.get(env.MATCHES.idFromName(id));
  const headers=new Headers(request.headers);headers.set('x-jargon-route-id',id);
  return stub.fetch(new Request(request,{headers}));
 }
 if(!ID.test(parts[2]||''))return failure(404,'Not found');
 const headers=new Headers(request.headers);headers.delete('x-jargon-route-id');
 return env.MATCHES.get(env.MATCHES.idFromName(parts[2])).fetch(new Request(request,{headers}));
}};

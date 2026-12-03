import {createMatch,joinMatch,readMatch,submitMove,MatchError} from './private-match.mjs';
const ID=/^[0-9a-f]{32}$/;
const MAX_BODY=8192;
const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
async function readBody(request){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))throw new MatchError(415,'Expected JSON');
 const length=Number(request.headers.get('content-length')||0);
 if(length>MAX_BODY)throw new MatchError(413,'Request too large');
 if(!request.body)throw new MatchError(400,'JSON required');
 const reader=request.body.getReader();let bytes=0;const decoder=new TextDecoder();let raw='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>MAX_BODY){await reader.cancel();throw new MatchError(413,'Request too large');}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}finally{reader.releaseLock();}
 try{const data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))throw Error();return data;}catch{throw new MatchError(400,'Invalid JSON');}
}
function secret(request){const auth=request.headers.get('authorization')||'';return auth.startsWith('Bearer ')?auth.slice(7):'';}
/**
 * Store contract: transact(id, callback) serializes reads/writes for this id.
 * Callback returns {record, response}; undefined record means no change.
 * Deploy only behind same-origin HTTPS with rate limiting.
 */
export function createMatchApi({store,validWord,origin,allocateId=newId}){
 if(!store||typeof validWord!=='function')throw Error('Match storage and dictionary required');
 return async request=>{
  try{
   const url=new URL(request.url),requestOrigin=request.headers.get('origin');
   if(requestOrigin&&requestOrigin!==(origin||url.origin))throw new MatchError(403,'Origin not allowed');
   const route=url.pathname.split('/').filter(Boolean);
   if(route[0]!=='api'||route[1]!=='matches'||route.length>4)throw new MatchError(404,'Not found');
   if(route.length===2&&request.method==='POST'){
    await readBody(request);const id=allocateId();if(!ID.test(id))throw new MatchError(503,'Match service unavailable');const result=await createMatch();
    return await store.transact(id,async record=>{if(record)throw new MatchError(409,'Try again');return {record:result.record,response:reply({id,host:result.host,invite:result.invite,view:result.view},201)};});
   }
   const id=route[2];if(!ID.test(id||''))throw new MatchError(404,'Not found');
   const join=route.length===4&&route[3]==='join'&&request.method==='POST';
   const move=route.length===4&&route[3]==='move'&&request.method==='POST';
   const read=route.length===3&&request.method==='GET';
   if(!join&&!move&&!read)throw new MatchError(404,'Not found');
   const body=join||move?await readBody(request):null;
   return await store.transact(id,async record=>{
    if(!record)throw new MatchError(404,'Match unavailable');
    if(join){const result=await joinMatch(record,body.invite);return {record:result.record,response:reply({guest:result.guest,view:result.view})};}
    if(move){const result=await submitMove(record,secret(request),body.revision,body.move,validWord);return {record:result.record,response:reply({view:result.view})};}
    return {response:reply({view:await readMatch(record,secret(request))})};
   });
  }catch(error){return reply({error:error instanceof MatchError?error.message:'Match service unavailable'},error instanceof MatchError?error.status:503);}
 };
}

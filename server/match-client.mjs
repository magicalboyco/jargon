const idPattern=/^[0-9a-f]{32}$/;
const secretPattern=/^[0-9a-f]{64}$/;
const storageKey='jargon-online-sessions-v1';
export function invitationUrl(base,id,invite){
 if(!idPattern.test(id)||!secretPattern.test(invite))throw Error('Invalid invitation');
 const url=new URL(base);url.hash='join='+id+'.'+invite;url.search='';return url.href;
}
export function parseInvitation(value){
 let hash;try{hash=new URL(value).hash;}catch{return null;}
 const m=/^#join=([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(hash);
 return m?{id:m[1],invite:m[2]}:null;
}
export function createOnlineClient({fetcher=globalThis.fetch,storage=null,base=globalThis.location?.origin}={}){
 let sessions={};
 try{const saved=JSON.parse(storage?.getItem(storageKey)||'{}');for(const [id,item] of Object.entries(saved||{}))if(idPattern.test(id)&&secretPattern.test(item?.secret))sessions[id]={secret:item.secret,...(secretPattern.test(item.invite||'')?{invite:item.invite}:{})};}catch{}
 function remember(id,item){sessions[id]=item;try{if(!storage)return false;storage.setItem(storageKey,JSON.stringify(sessions));return true;}catch{return false;}}
 async function call(path,method='GET',body,secret){
  const headers={Accept:'application/json'};
  if(body!==undefined)headers['Content-Type']='application/json';
  if(secret)headers.Authorization='Bearer '+secret;
  const response=await fetcher(new URL(path,base),{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  let data;try{data=await response.json();}catch{throw Error('Online service unavailable');}
  if(!response.ok){const e=Error(typeof data.error==='string'?data.error:'Online request failed');e.status=response.status;throw e;}
  return data;
 }
 function get(id){if(!idPattern.test(id)||!sessions[id])throw Error('No saved player credential for this match');return sessions[id];}
 return {
  list:()=>Object.keys(sessions),
  async create(){const r=await call('/api/matches','POST',{});if(!idPattern.test(r.id)||!secretPattern.test(r.host)||!secretPattern.test(r.invite))throw Error('Invalid service response');const saved=remember(r.id,{secret:r.host,invite:r.invite});return {id:r.id,view:r.view,invite:invitationUrl(base,r.id,r.invite),saved};},
  async join(id,invite){if(!idPattern.test(id)||!secretPattern.test(invite))throw Error('Invalid invitation');if(sessions[id])return {id,view:await this.resume(id),saved:remember(id,sessions[id])};const r=await call('/api/matches/'+id+'/join','POST',{invite});if(!secretPattern.test(r.guest))throw Error('Invalid service response');return {id,view:r.view,saved:remember(id,{secret:r.guest})};},
  async resume(id){return (await call('/api/matches/'+id,'GET',undefined,get(id).secret)).view;},
  async move(id,revision,move){return (await call('/api/matches/'+id+'/move','POST',{revision,move},get(id).secret)).view;},
  share(id){const s=get(id);return s.invite?invitationUrl(base,id,s.invite):null;},
  forget(id){delete sessions[id];try{storage?.setItem(storageKey,JSON.stringify(sessions));return true;}catch{return false;}}
 };
}

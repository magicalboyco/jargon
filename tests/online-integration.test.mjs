import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatchApi} from '../server/match-api.mjs';
import {DurableMatchStore} from '../server/durable-store.mjs';
import {createOnlineClient,parseInvitation} from '../server/match-client.mjs';
import {validWord,dictionarySize} from '../server/lexicon.mjs';
function fixture(){
 const db=new Map(),storage={async get(k){return structuredClone(db.get(k));},async put(k,v){db.set(k,structuredClone(v));}};
 let api=createMatchApi({store:new DurableMatchStore(storage),validWord});
 const fetcher=(url,init)=>api(new Request(url,init));
 const local=()=>{const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};};
 const client=s=>createOnlineClient({fetcher,storage:s,base:'https://jargon.test'});
 return {client,local,restart(){api=createMatchApi({store:new DurableMatchStore(storage),validWord});},fetcher};
}
test('server dictionary matches full bundled ENABLE',()=>{assert.equal(dictionarySize,172823);assert.equal(validWord('CAT'),true);assert.equal(validWord('QZXQZXQZX'),false);});
test('two players join, alternate turns, reconnect after storage adapter restart',async()=>{
 const f=fixture(),hs=f.local(),gs=f.local(),h=f.client(hs),g=f.client(gs);
 const match=await h.create();assert.equal(match.saved,true);assert.equal(match.view.joined,false);
 const invite=parseInvitation(match.invite);assert.equal(invite.id,match.id);
 const joined=await g.join(invite.id,invite.invite);assert.equal(joined.view.player,1);
 const host=await h.resume(match.id);assert.equal(host.joined,true);
 assert.equal(host.game.rack.length,7);assert.equal(joined.view.game.rack.length,7);
 assert.equal(Object.hasOwn(host.game,'bag'),false);assert.equal(Object.hasOwn(host.game,'racks'),false);
 const first=await h.move(match.id,host.revision,{kind:'pass'});assert.equal(first.game.turn,1);
 f.restart();const resumed=await f.client(gs).resume(match.id);assert.equal(resumed.revision,first.revision);
 const next=await f.client(gs).move(match.id,resumed.revision,{kind:'pass'});assert.equal(next.game.turn,0);
 assert.equal((await f.client(hs).resume(match.id)).game.history.length,2);
});
test('competing join requests consume an invitation only once',async()=>{
 const f=fixture(),h=f.client(f.local()),m=await h.create(),i=parseInvitation(m.invite);
 const r=await Promise.allSettled([f.client(f.local()).join(i.id,i.invite),f.client(f.local()).join(i.id,i.invite)]);
 assert.equal(r.filter(x=>x.status==='fulfilled').length,1);
 assert.equal(r.find(x=>x.status==='rejected').reason.status,403);
});
test('concurrent duplicate moves commit only one turn',async()=>{
 const f=fixture(),h=f.client(f.local()),m=await h.create(),i=parseInvitation(m.invite);
 await f.client(f.local()).join(i.id,i.invite);const v=await h.resume(m.id);
 const r=await Promise.allSettled([h.move(m.id,v.revision,{kind:'pass'}),h.move(m.id,v.revision,{kind:'pass'})]);
 assert.equal(r.filter(x=>x.status==='fulfilled').length,1);
 assert.equal(r.find(x=>x.status==='rejected').reason.status,409);
 assert.equal((await h.resume(m.id)).game.history.length,1);
});
test('storage unavailable is reported; malformed invitations are rejected safely',async()=>{
 const f=fixture(),h=f.client(null),m=await h.create();assert.equal(m.saved,false);
 assert.equal(parseInvitation('not a URL'),null);
 assert.equal(parseInvitation('https://jargon.test/#join=bad'),null);
 assert.equal((await h.resume(m.id)).player,0);
});
test('cross-origin writes and oversized requests are rejected',async()=>{
 const f=fixture(),url='https://jargon.test/api/matches';
 const bad=await f.fetcher(url,{method:'POST',headers:{Origin:'https://elsewhere.test','Content-Type':'application/json'},body:'{}'});assert.equal(bad.status,403);
 const large=await f.fetcher(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({large:'x'.repeat(9000)})});assert.equal(large.status,413);
});

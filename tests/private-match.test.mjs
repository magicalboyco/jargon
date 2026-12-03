import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,joinMatch,readMatch,submitMove} from '../server/private-match.mjs';

test('host and guest receive only their own rack and no private credentials',async()=>{
 const host=await createMatch();
 assert.equal(host.view.player,0);
 assert.equal(host.view.joined,false);
 const guest=await joinMatch(host.record,host.invite);
 assert.equal(guest.view.player,1);
 assert.equal(guest.view.joined,true);
 for(const v of [host.view,guest.view]){
  assert.equal(v.game.rack.length,7);
  for(const key of ['bag','racks','players','invite'])assert.equal(Object.hasOwn(v.game,key),false);
  assert.equal(Object.hasOwn(v,'record'),false);
  assert.equal(Object.hasOwn(v,'guest'),false);
 }
 assert.deepEqual(guest.view.game.rack,guest.record.game.racks[1]);
 assert.deepEqual((await readMatch(guest.record,host.host)).game.rack,guest.record.game.racks[0]);
});
test('invitation is single use and invalid credentials fail',async()=>{
 const h=await createMatch();
 await assert.rejects(joinMatch(h.record,'0'.repeat(64)),{status:403});
 const g=await joinMatch(h.record,h.invite);
 await assert.rejects(joinMatch(g.record,h.invite),{status:403});
 await assert.rejects(readMatch(g.record,'0'.repeat(64)),{status:403});
 await assert.rejects(readMatch(g.record,''),{status:401});
});
test('no moves before joining, out of turn, or with stale revisions',async()=>{
 const h=await createMatch();
 await assert.rejects(submitMove(h.record,h.host,0,{kind:'pass'},()=>true),{status:409});
 const g=await joinMatch(h.record,h.invite);
 await assert.rejects(submitMove(g.record,g.guest,1,{kind:'pass'},()=>true),{status:409});
 const m=await submitMove(g.record,h.host,1,{kind:'pass'},()=>true);
 assert.equal(m.record.revision,2);assert.equal(m.view.game.turn,1);
 await assert.rejects(submitMove(m.record,g.guest,1,{kind:'pass'},()=>true),{status:409});
 assert.equal(g.record.revision,1);
});
test('rejects forged tiles and unknown move types without changing state',async()=>{
 const h=await createMatch(),g=await joinMatch(h.record,h.invite);
 const before=JSON.stringify(g.record);
 await assert.rejects(submitMove(g.record,h.host,1,{kind:'play',placements:[{row:7,col:7,tileId:999}]},()=>true),{status:400});
 await assert.rejects(submitMove(g.record,h.host,1,{kind:'cheat'},()=>true),{status:400});
 assert.equal(JSON.stringify(g.record),before);
});

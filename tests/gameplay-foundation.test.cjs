const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');
const root=path.join(__dirname,'..');const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1].split('// ===== Browser UI =====')[0];
const ctx=vm.createContext({setTimeout});for(let i=1;i<=6;i++)vm.runInContext(fs.readFileSync(path.join(root,'dictionary','enable-'+i+'.js'),'utf8'),ctx);
vm.runInContext(script,ctx);
const run=s=>vm.runInContext(s,ctx);
test('all source words loaded; board length filter, valid and invalid words',()=>{assert.equal(run('ENABLE_READY'),true);assert.equal(run('enableWords.size'),172823);assert.equal(run("validWord('aardvark')"),true);assert.equal(run("validWord('ZZZZZZZZ')"),false);assert.equal(run("validWord('A')"),false);});
test('preview uses commit score without mutating game',()=>{assert.equal(run(`(()=>{let s=createGame(()=>.5,DICTIONARY_VERSION);s.racks[0]=[{id:1001,letter:'A',points:1,blank:false},{id:1002,letter:'T',points:1,blank:false}];let p=[{row:7,col:7,tileId:1001},{row:7,col:8,tileId:1002}];let before=JSON.stringify(s);let v=previewMove(s,p);let r=play(s,{kind:'play',placements:p},validWord,()=>.5);return v.status==='valid'&&v.score===4&&v.score===r.score&&JSON.stringify(s)===before})()`),true)});
test('invalid move never previews a score',()=>{assert.equal(run(`(()=>{let s=createGame(()=>.5,DICTIONARY_VERSION);return previewMove(s,[{row:7,col:7,tileId:-1}]).status})()`),'invalid')});
test('empty draft reports no score',()=>{assert.equal(run('previewMove(createGame(()=>.5),[]).score'),null)});
test('starter fallback remains usable when dictionary unavailable',()=>{const fallback=vm.createContext({});vm.runInContext(script,fallback);assert.equal(vm.runInContext('ENABLE_READY',fallback),false);assert.equal(vm.runInContext("validWord('HELLO')",fallback),true);});

function botFixture(letters, existing=false){
 const game=run('createGame(()=>.5,DICTIONARY_VERSION)');
 game.turn=1;
 game.racks[1]=Array.from(letters,(letter,i)=>({id:1001+i,letter,points:letter==='?'?0:1,blank:letter==='?'}));
 if(existing)game.board[7][7]={tile:{id:999,letter:'A',points:1,blank:false},as:'A',owner:0};
 return game;
}
const findBot=run('findBotMove'), engine=run('play');
test('opening bot move covers center and preserves source state',async()=>{
 const s=botFixture('CAT');const before=JSON.stringify(s);const lex=new Set(['AT','CAT','ACT']);
 const move=await findBot(s,lex,w=>lex.has(w),'hard',{limit:10000,random:()=>0});
 assert.equal(move.kind,'play');assert.ok(move.placements.some(p=>p.row===7&&p.col===7));
 assert.equal(JSON.stringify(s),before);assert.ok(engine(s,move,w=>lex.has(w),()=>.5).score>0);
});
test('bot connects to existing board and handles blank tile',async()=>{
 const s=botFixture('C?',true);const lex=new Set(['CAT']);
 const move=await findBot(s,lex,w=>lex.has(w),'hard',{limit:10000,random:()=>0});
 assert.equal(move.kind,'play');assert.ok(move.placements.some(p=>p.as==='T'));
 assert.ok(engine(s,move,w=>lex.has(w),()=>.5).score>0);
});
test('no legal move swaps when bag permits; otherwise passes',async()=>{
 const s=botFixture('ZZ');const lex=new Set(['CAT']);
 const move=await findBot(s,lex,w=>lex.has(w),'normal',{limit:10000});
 assert.equal(move.kind,'swap');s.bag=[];
 assert.equal((await findBot(s,lex,w=>lex.has(w),'normal',{limit:10000})).kind,'pass');
});
test('cancelled bot search returns no move',async()=>{
 const s=botFixture('CAT');const lex=new Set(['CAT']);
 assert.equal(await findBot(s,lex,w=>lex.has(w),'easy',{limit:10000,cancel:()=>true}),null);
});
test('hard selects at least as high a score as easy with identical candidate budget',async()=>{
 const s=botFixture('CATS');const lex=new Set(['AT','CAT','ACT','CATS','ACTS']);
 const opts={limit:10000,random:()=>.99};
 const hard=await findBot(s,lex,w=>lex.has(w),'hard',opts);
 const easy=await findBot(s,lex,w=>lex.has(w),'easy',opts);
 assert.equal(hard.kind,'play');assert.equal(easy.kind,'play');assert.ok(hard.score>=easy.score);
});

test('classic board has 61 premium cells and canonical coordinates',()=>{const a=JSON.parse(run('JSON.stringify(PREMIUM)'));const counts={};for(const b of a.flat())if(b)counts[b]=(counts[b]||0)+1;assert.deepEqual(counts,{TW:8,DL:24,DW:17,TL:12});for(const [r,c,b] of [[0,7,'TW'],[1,1,'DW'],[3,3,'DW'],[4,4,'DW'],[5,5,'TL'],[6,6,'DL'],[7,7,'DW'],[0,3,'DL'],[2,6,'DL'],[3,7,'DL'],[1,5,'TL']])assert.equal(a[r][c],b);});
test('legacy saved maps retain old premiums and new maps use classic premiums',()=>{assert.equal(run("premiumsFor({rulesVersion:'jargon-alpha-1'})[0][7]"),'DW');assert.equal(run("premiumsFor(createGame(()=>.5))[0][7]"),'TW');});
test('server and browser rules engines agree',async()=>{const server=await import('../server/rules.mjs');for(const v of ['jargon-alpha-1','jargon-classic-map-2']){const state=run('createGame(()=>.5)');state.rulesVersion=v;assert.deepEqual(JSON.parse(JSON.stringify(run('viewFor')(state,0))),JSON.parse(JSON.stringify(server.viewFor(state,0))));}});

test('complete browser script parses, including generated inline SVG controls',()=>{const full=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new vm.Script(full));});

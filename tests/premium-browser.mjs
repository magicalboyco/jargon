import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const failures=[];
for (const [engine,browserType] of [['Chromium',chromium],['WebKit',webkit]]) {
 const browser=await browserType.launch({headless:true});
 try {
 for(const viewport of [{width:390,height:844},{width:656,height:572},{width:900,height:650},{width:768,height:1024},{width:1024,height:1366},{width:1440,height:900}]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  try {
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Browser exception:',e.message);});
  await page.goto('http://127.0.0.1:8000/',{waitUntil:'load'});
  await page.locator('#rack .block').first().waitFor();
  assert.equal(await page.locator('#board .sq').count(),225);
  assert.equal(await page.locator('#rack .block').count(),7);
  assert.equal(await page.locator('.game-options').evaluate(el=>el.open),false);
  assert.equal(await page.locator('#game-mode').isVisible(),false);
  await page.waitForFunction(()=>document.querySelector('#board').getBoundingClientRect().width>200);
  const board=await page.locator('#board').boundingBox(),controls=await page.locator('.controls').boundingBox();
  assert.ok(Math.abs(board.width-board.height)<4,'square board');
  if(viewport.width>=1050&&viewport.width>viewport.height){assert.ok(board.width>=640,'desktop board is substantial');const rack=await page.locator('.rack-area').boundingBox();assert.ok(rack.x>=board.x+board.width,'desktop tray is beside board');}else{const game=await page.locator('.game').boundingBox();assert.ok(board.width>=game.width*.91,'stacked board fills at least 91% of game width '+JSON.stringify({viewport,board,game}));}
  assert.ok(await page.locator('#board .sq.premium-DL .bonus').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=8),'readable premium labels');
  assert.ok(controls.width>200&&controls.height>=44,'primary actions retain usable size');
  await page.locator('#play').scrollIntoViewIfNeeded();assert.ok(await page.locator('#play').isVisible(),'primary action reachable');
  await page.locator('#board').scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal page overflow');
  const geometry=await page.evaluate(()=>{const el=document.querySelector('#board .sq');const style=getComputedStyle(el);const rect=el.getBoundingClientRect();const tiles=[...document.querySelectorAll('#rack .block')];return {radius:parseFloat(style.borderTopLeftRadius),w:rect.width,h:rect.height,fonts:tiles.map(t=>getComputedStyle(t).fontFamily),faces:tiles.map(t=>getComputedStyle(t).backgroundImage),inks:tiles.map(t=>getComputedStyle(t).color),premium:document.querySelectorAll('#board .sq[class*="premium-"]').length};});
  assert.ok(geometry.radius<=3&&geometry.radius<geometry.w/4,'not circular');
  assert.ok(Math.abs(geometry.w-geometry.h)<2,'square cells');
  assert.equal(geometry.premium,61);
  assert.ok(geometry.fonts.every(f=>f.includes('Georgia')),'uniform serif');
  assert.ok(geometry.faces.every(f=>f.includes('marble-piece.svg')),'dimensional marble tile asset');
  assert.equal(new Set(geometry.inks).size,1,'uniform tile lettering');
  assert.ok((await page.locator('#rack').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('wooden-tray.svg'),'tray art');
  for(const asset of ['marble-piece.svg','wooden-tray.svg']){const response=await page.request.get('http://127.0.0.1:8000/assets/'+asset);assert.ok(response.ok(),'asset served '+asset);assert.match(await response.text(),/<svg/);}
  const tile=page.locator('#rack .block').filter({hasText:/[A-Z]/}).first();
  await tile.click();await page.locator('#board .sq.center').click();
  assert.equal(await page.locator('#board .sq .placed').count(),1);
  await page.locator('#recall').click();assert.equal(await page.locator('#board .sq .placed').count(),0);
  // Gesture above unlocks audio. Verify all bundled recordings decode, and mute stops active effects.
  await page.waitForFunction(()=>Object.keys(recordings).length===9,{},{timeout:8000});
  assert.ok(await page.evaluate(()=>Object.values(recordings).every(b=>b.duration>0&&b.duration<1.2)));
  assert.ok(await page.evaluate(()=>Object.keys(globalThis.JARGON_TILE_RECORDINGS).length===9));
  await page.waitForFunction(()=>audioContext.state==='running');
  assert.ok(await page.evaluate(()=>{silenceTileSounds();playRecording('place');const first=lastRecording.lay;playRecording('place');const second=lastRecording.lay;for(let i=0;i<6;i++)playRecording('shuffle');return !!first&&!!second&&first!==second&&activeSounds.size===3;}),'actual sample playback, variation, bounded overlap');
  await page.locator('.game-options summary').click();
  const soundButton=page.getByRole('button',{name:'Sound on',exact:true});
  await soundButton.click();
  assert.equal(await page.evaluate(()=>feedbackPrefs.sound),false);
  assert.equal(await page.evaluate(()=>activeSounds.size),0);
  assert.equal(await page.evaluate(()=>{playRecording('place');return activeSounds.size;}),0,'muted playback blocked');
  await page.getByRole('button',{name:'Sound off',exact:true}).click();
  assert.equal(await page.evaluate(()=>feedbackPrefs.sound),true);
  await page.locator('.game-options summary').click();

  await page.screenshot({path:'screenshots/'+engine+'-'+viewport.width+'-sophisticated.png',fullPage:false});
  await page.locator('#theme').click();assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('playful')),true);
  assert.equal(await page.locator('#rack .block').evaluateAll(els=>new Set(els.map(e=>getComputedStyle(e).color)).size),1,'uniform tiles in alternate style');
  const colors=await page.evaluate(()=>[...document.querySelectorAll('#board .sq')].reduce((a,x)=>{const k=[...x.classList].find(c=>c.startsWith('premium-'))||'plain';a[k]=getComputedStyle(x).backgroundColor;return a;},{}));
  for(const key of ['premium-DL','premium-TL','premium-DW','premium-TW'])assert.notEqual(colors[key],colors.plain,'bonus color '+key);
  assert.equal(new Set(Object.values(colors)).size,5,'four distinct premium colors plus plain');
  assert.equal(await page.locator('#theme .hud-icon').count(),1);
  assert.equal(await page.locator('#play .hud-icon').count(),1);
  if([390,656,1440].includes(viewport.width)){
   await page.evaluate(()=>{state=createGame(()=>.5,DICTIONARY_VERSION);state.racks[0]=[{id:101,letter:'A',points:1,blank:false},{id:102,letter:'T',points:1,blank:false}];draft=[];selected=null;render();});
   await page.locator('#strategic-hint').click();
   await page.waitForFunction(()=>!analysisBusy&&!!analysisState,{},{timeout:12000});
   assert.match(await page.locator('#strength-text').innerText(),/Try .*highlighted square.*Potential score:/);
   const expected=await page.evaluate(()=>JSON.parse(JSON.stringify(analysisState.hintCells)));
   const actual=await page.locator('#board .hint-target').evaluateAll(els=>els.map(e=>({row:Number(e.dataset.row),col:Number(e.dataset.col)})));
   assert.deepEqual(actual,expected,'highlights match real hint coordinates');assert.ok(actual.length>0);
   assert.equal(await page.locator('#board .hint-start').count(),1);
   assert.ok(await page.locator('#board .hint-target').first().evaluate(el=>getComputedStyle(el,'::after').borderTopWidth==='2px'),'visible outline');
   assert.ok(await page.locator('#board .hint-target').first().evaluate(el=>el.getAttribute('aria-label').includes('suggested placement')));
   assert.equal(await page.locator('#board .hint-target .block').count(),0,'no answer letters revealed');
   await page.screenshot({path:'screenshots/'+engine+'-'+viewport.width+'-hint.png',fullPage:false});
   assert.equal(await page.locator('#strength-meter').isVisible(),false);
   assert.equal(await page.locator('#board .placed').count(),0);
   await page.evaluate(()=>{state=createGame(()=>.5,DICTIONARY_VERSION);draft=[];selected=null;render();});
   assert.equal(await page.locator('#board .hint-target').count(),0,'stale hint clears when match changes');
  }
  await page.locator('.game-options summary').click();assert.equal(await page.locator('#game-mode').isVisible(),true);
  await page.locator('#game-mode').selectOption('solo');assert.equal(await page.locator('#bot-level').isEnabled(),true);
  await page.locator('.game-options summary').click();
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'screenshots/'+engine+'-'+viewport.width+'.png',fullPage:false});
  console.log(engine,viewport.width,viewport.height,'PASS');
  } catch(error){failures.push(engine+' '+viewport.width+': '+error.message);console.error(failures.at(-1));await page.screenshot({path:'screenshots/'+engine+'-'+viewport.width+'-failed.png',fullPage:true}).catch(()=>{});} finally {await page.close();}
 }
 } finally {await browser.close();}
}

assert.deepEqual(failures,[],'All device/browser cases must pass');

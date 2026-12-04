import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
for (const [engine,browserType] of [['Chromium',chromium],['WebKit',webkit]]) {
 const browser=await browserType.launch({headless:true});
 try {
 for(const viewport of [{width:390,height:844},{width:768,height:1024},{width:1024,height:1366},{width:1440,height:900}]){
  const page=await browser.newPage({viewport,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8000/',{waitUntil:'load'});
  await page.locator('#rack .block').first().waitFor();
  assert.equal(await page.locator('#board .sq').count(),225);
  assert.equal(await page.locator('#rack .block').count(),7);
  assert.equal(await page.locator('.game-options').evaluate(el=>el.open),false);
  assert.equal(await page.locator('#game-mode').isVisible(),false);
  const board=await page.locator('#board').boundingBox(),controls=await page.locator('.controls').boundingBox();
  assert.ok(Math.abs(board.width-board.height)<4,'square board');
  assert.ok(controls.y+controls.height<=viewport.height+8,'primary actions fit viewport '+JSON.stringify({viewport,controls}));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal page overflow');
  const tile=page.locator('#rack .block').filter({hasText:/[A-Z]/}).first();
  await tile.click();await page.locator('#board .sq.center').click();
  assert.equal(await page.locator('#board .sq .placed').count(),1);
  await page.locator('#recall').click();assert.equal(await page.locator('#board .sq .placed').count(),0);
  await page.locator('#theme').click();assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('playful')),true);
  await page.locator('.game-options summary').click();assert.equal(await page.locator('#game-mode').isVisible(),true);
  await page.locator('#game-mode').selectOption('solo');assert.equal(await page.locator('#bot-level').isEnabled(),true);
  await page.locator('.game-options summary').click();
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'screenshots/'+engine+'-'+viewport.width+'.png',fullPage:false});
  console.log(engine,viewport.width,viewport.height,'PASS');
  await page.close();
 }
 } finally {await browser.close();}
}

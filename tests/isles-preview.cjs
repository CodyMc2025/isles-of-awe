// Render actual saved choices in an isolated, offline browser profile.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
  const entry=pathToFileURL(process.argv[2]||path.resolve(__dirname,'../src/isles/index.html')).href;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1440,height:850}});
    const failures=[];
    page.on('pageerror',e=>failures.push(e.message));
    page.on('console',m=>{if(m.type()==='error')failures.push(m.text());});
    page.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url());});
    const snap=async name=>{
      await page.evaluate(async()=>{
        await document.fonts.ready;
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      });
      await page.screenshot({path:path.join(process.env.PHOTOS||'dist',name+'.png')});
    };
    await page.goto(entry);
    await page.waitForSelector('body.ready',{state:'attached'});
    await page.locator('[data-power="rain"]').click();
    await page.locator('.isle .land').first().click();
    await page.waitForTimeout(460);
    assert.match(await page.innerText('#dispatch'),/Altar/);
    await snap('Rain');
    const actions=[[0,'rain'],[1,'heal'],[0,'followers'],[1,'cult'],[1,'cult'],[0,'followers'],[0,'sanctify'],[1,'vampire']];
    await page.evaluate(actions=>localStorage.setItem('isles.saga.1',JSON.stringify({actions,phase:'choose'})),actions);
    await page.reload();
    await page.waitForSelector('body.ready',{state:'attached'});
    assert.match(await page.innerText('.isle:nth-child(1) .worship'),/followers · Temple/);
    assert.match(await page.innerText('.isle:nth-child(2) .worship'),/cultists · Dark Temple/);
    await snap('Isles of Awe');
    await page.locator('#zoom').click();
    await page.locator('#zoom').click();
    await page.locator('#schools button').nth(1).click();
    await snap('Dark Temple');
    await page.locator('#zoom').click();
    await page.setViewportSize({width:390,height:844});
    await snap('Worship on mobile');
    await page.setViewportSize({width:844,height:390});
    await snap('Worship landscape');
    assert.deepEqual(failures,[]);
    console.log('Captured rain and rival temples offline at both camera distances and phone orientations.');
  }finally{
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { chromium } = require('playwright');

const entry = pathToFileURL(process.argv[2] || path.resolve(__dirname, '../src/isles/index.html')).href;
async function check(browser, width, height, touch) {
  const p = await browser.newPage({offline:true, viewport:{width,height},hasTouch:touch});
  const failures = [];
  p.on('pageerror', e => failures.push(e.message));
  p.on('console', m => {if(m.type()==='error') failures.push(m.text());});
  p.on('request', r => {if(/^https?:/.test(r.url())) failures.push(r.url());});
  await p.goto(entry);
  await p.waitForSelector('body.ready',{state:'attached',timeout:7500});
  const image = async id => {
    if(process.env.PHOTOS)await p.screenshot({path:path.join(process.env.PHOTOS,width+'-'+id+'.png')});
  };
  const hit = async sel => {
    const box=await p.locator(sel).boundingBox();
    assert.ok(box,sel+' visible');
    const x=box.x+box.width/2, y=box.y+box.height/2;
    if(touch)await p.touchscreen.tap(x,y);
    else await p.mouse.click(x,y);
  };
  async function fits(selector){
    const good = await p.evaluate(selector=>[...document.querySelectorAll(selector)].every(el=>{
      const r=el.getBoundingClientRect();
      return r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.width>0&&r.height>0;
    }),selector);
    assert.ok(good, selector+' fits at '+width+'x'+height);
  }
  assert.ok(await p.evaluate(()=>{
    const gl=document.querySelector('canvas').getContext('webgl2');
    return gl&&!gl.isContextLost()&&gl.drawingBufferWidth>=innerWidth;
  }));
  await fits('.spell:not([hidden]),.note,.land,.name,.worship,#guide,#audio,#zoom,#chart');
  await p.evaluate(async()=>{
    const url=getComputedStyle(document.querySelector('.portrait')).backgroundImage;
    const atlas=new Image();
    atlas.src=url.slice(5,-2);
    await atlas.decode();
    if(atlas.width!==atlas.height||atlas.width<900)throw Error('Missing portrait sheet');
  });
  assert.match(await p.innerText('.isle:nth-child(2) .worship'),/3 sick/);
  await p.evaluate(async()=>{
    const atlas=new Image();
    atlas.src=getComputedStyle(document.querySelector('.divine')).backgroundImage.slice(5,-2);
    await atlas.decode();
    if(atlas.width<900)throw Error('Missing miracle cards');
  });
  await image('dawn');
  await hit('#audio');
  assert.equal(await p.getAttribute('#audio','aria-label'),'Turn sound off');
  await hit('#audio');
  await hit('#guide');
  assert.match(await p.innerText('#story'),/One divine act/);
  const cards=require('../src/isles/powers.js').powers;
  const entries=await p.locator('#story [data-spell]').allTextContents();
  assert.equal(entries.length,cards.length);
  cards.forEach((card,i)=>{
    for(const field of ['name','hint','unlocks','target'])assert.ok(entries[i].includes(card[field]),card.id+' '+field);
  });
  await p.locator('#story summary').first().click();
  assert.match(await p.innerText('#story'),/Sanctify/);
  await hit('#close');
  await hit('#zoom');
  assert.equal(await p.locator('.isle:visible').count(),1);
  await hit('#zoom');
  await hit('#zoom');
  assert.equal(await p.locator('.isle:visible').count(),2);
  const actions=[['hero',0],['dragon',0],['vampire',1],['zombie',1],['orc',0],['flame',1],
                 ['rebirth',0],['war',0],['prophet',1],['prophet',0],['rain',0],['bloom',0]];
  async function cast(power,i) {
    const sel='[data-power="'+power+'"]';
    const group=Number(await p.getAttribute(sel,'data-school'));
    const index=await p.locator(sel).evaluate(el=>[...el.parentElement.children].filter(b=>b.dataset.school===el.dataset.school).indexOf(el));
    if(touch){
      await hit('#schools button:nth-child('+(group+1)+')');
      const island='.isle:nth-child('+(i+1)+') .land';
      if(i===0){await hit(sel);await hit(island);}
      else {await hit(island);await hit(sel);}
    }else{
      await p.keyboard.press('qwer'[group]);
      await p.keyboard.press(String(1+index));
      await p.keyboard.press(i?'ArrowRight':'ArrowLeft');
    }
  }
  for(const [step,[power,i]] of actions.entries()){
    const year=step+1;
    assert.equal(await p.textContent('#day'),'Year '+year+' of 12');
    await cast(power,i);
    await fits('#next,#dispatch,.note,.land,.growth');
    if(year===2)assert.match(await p.innerText('.isle:nth-child(2) .note'),/sailed/);
    if(year===3)assert.match(await p.innerText('#dispatch'),/Sunfang/);
    if(year===6)assert.match(await p.innerText('#dispatch'),/Rebirth/);
    if(year===7)assert.match(await p.innerText('#prompt'),/orc/);
    if(year===8)assert.match(await p.innerText('#ties'),/At war/);
    if(year===10)assert.match(await p.innerText('#ties'),/United · Skybridge/);
    if([2,6,7,8,10].includes(year))await image('year'+year);
    if(year===7){
      await p.reload();
      await p.waitForSelector('body.ready',{state:'attached'});
      assert.match(await p.innerText('#prompt'),/Life 2/);
    }
    if(touch)await hit('#next');else await p.keyboard.press('Enter');
  }
  assert.equal(await p.innerText('#heading'),'Your legend');
  await image('legend');
  await hit('#pages button:nth-child(2)');
  assert.equal(await p.locator('#story .entry').count(),12);
  await hit('#return');
  assert.equal(await p.textContent('#day'),'Year 13 of 24');
  await hit('#chart');
  await hit('#reset');await hit('#reset');
  assert.equal(await p.textContent('#day'),'Year 1 of 12');
  assert.equal(await p.locator('.isle .stats em').count(),0);
  await hit('#audio');
  for(const [power,i,match] of [
    ['rain',0,/Rain .3/],['heal',1,/Warded/],['followers',0,/Church/],['cult',1,/Cult Hall/],
    ['cult',1,/cultists/],['followers',0,/Temple/],['sanctify',0,/Temple/],['plague',1,/Dark Temple/],
  ]){
    await cast(power,i);
    const info=await p.innerText('.isle:nth-child('+(i+1)+') .worship');
    assert.match(info,match,power+' · '+info);
    await fits('#next,#dispatch,.note,.land,.growth,.worship');
    if(['rain','heal','plague'].includes(power))await image(power);
    await hit('#next');
  }
  await hit('#audio');
  await hit('#chart');
  assert.match(await p.innerText('#story'),/Church/);
  assert.match(await p.innerText('#story'),/Dark Temple/);
  await hit('#reset');await hit('#reset');
  await cast('smite',1);
  assert.match(await p.innerText('#prompt'),/Flock of Thunder/);
  assert.match(await p.innerText('.isle:nth-child(1) .note'),/warning/);
  await hit('#next');
  await cast('rain',0);
  assert.match(await p.innerText('#prompt'),/Sacred Puddle/);
  await hit('#next');
  await cast('kraken',1);
  assert.match(await p.innerText('#ties'),/Blockade/);
  await image('kraken');
  assert.deepEqual(failures,[]);
  await p.close();
  console.log(width+'×'+height+' '+(touch?'touch':'desktop')+' rain, healing, both temples, clans, heroes, rebirth, war, bridge, autosave, continue, reset and kraken passed');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    await check(browser,1440,850,false);
    await check(browser,390,844,true);
    await check(browser,844,390,true);
  }finally{ await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

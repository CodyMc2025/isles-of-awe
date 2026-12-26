// Compare actual WebGL work in two views. Triangle counts do not measure device frame rate.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      // Count indexed and unindexed draws in this isolated browser context.
      const gl=WebGL2RenderingContext.prototype;
      let calls=0,triangles=0;
      for(const method of ['drawArrays','drawElements']){
        const original=gl[method];
        gl[method]=function(mode,a,b,...rest){
          if(mode===this.TRIANGLES){
            calls++;
            triangles+=(method==='drawArrays'?b:a)/3;
          }
          return original.call(this,mode,a,b,...rest);
        };
      }
      window.framesDrawn=[];
      function sample(){
        if(calls)framesDrawn.push({calls,triangles});
        calls=triangles=0;
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    const entry=pathToFileURL(process.argv[2]||path.resolve(__dirname,'../classic.html'));
    await page.goto(entry.href);
    await page.waitForSelector('body.ready',{state:'attached'});
    async function steadyFrame(){
      await page.evaluate(()=>{window.framesDrawn.length=0;});
      await page.waitForFunction(()=>window.framesDrawn.length>=6);
      // Ignore one-time shadow map work during each camera transition.
      return page.evaluate(()=>window.framesDrawn.slice(-5).sort((a,b)=>a.triangles-b.triangles)[2]);
    }
    const overview=await steadyFrame();
    await page.locator('#zoom').tap();
    const inspect=await steadyFrame();
    console.log('390 × 844 WebGL work per frame',{overview,inspect});
    assert.deepEqual(errors,[]);
    assert.ok(overview.triangles>0&&overview.triangles<40000,'Keep the distant forest lightweight');
    assert.ok(inspect.calls<overview.calls*.8,'Cull the other shore');
    assert.ok(inspect.triangles>overview.triangles,'Show detailed trees and field edges up close');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

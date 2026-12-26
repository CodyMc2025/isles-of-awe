'use strict';
const assert=require('node:assert/strict');
const {shores,overview}=require('../src/isles/geography.js');
const [a,b]=shores;
for(const coast of shores){
  const {rim,edge,cottages,fields}=coast;
  const area=rim.reduce((sum,[x,z],k)=>{
    const [u,v]=rim[(k+1)%rim.length];
    return sum+(x*v-z*u)/2;
  },0);
  // Original nominal beach ellipse, excluding offshore foam.
  const ratio=area/(Math.PI*8.79*7.67);
  assert.ok(ratio>1.47&&ratio<1.53);
  assert.ok(cottages.length>=4 && fields.length>=2);
  for(const [x,z] of cottages)assert.ok(z+.5<edge(1,x,1,.84));
  for(const [x,z] of fields){
    for(const u of [x-.8,x+.8])assert.ok(z+.68<edge(1,u,1,.84));
  }
  assert.ok(coast.fishing[1]>edge(1,coast.fishing[0],1));
  const sign=Math.sign(coast.bridgeX);
  for(const [axis,offset,dock,route,boat] of [[0,.34,coast.bridgeX,2.94,coast.boatX],[1,7.93,coast.bridgeZ,8.72,coast.boatZ]]){
    assert.ok(sign*dock>0 && sign*dock<sign*edge(axis,offset,sign));
    assert.ok(sign*boat>sign*edge(axis,route,sign));
  }
  console.log('Relative land area',ratio.toFixed(3),'villages and docks on land, boats offshore');
}
const gap=overview.width-Math.max(...a.rim.map(p=>p[0]))+Math.min(...b.rim.map(p=>p[0]));
assert.ok(gap>(22.42-2*8.79)*1.35);
assert.ok(overview.width+b.boatX>a.boatX);
assert.ok(overview.height/Math.sin(.68)+b.boatZ>a.boatZ);
console.log('Wider channel, clear bridge and migration routes in both orientations.');

const {frameBudget}=require('../src/isles/world.js');
for(const hz of [60,90,120,144]){
  const clock=frameBudget();
  let draws=0;
  for(let f=0;f<hz*5;f++)if(clock.tick(f*1000/hz))draws++;
  assert.ok(Math.abs(draws-300)<=1,hz+' Hz, '+draws+' draws over five seconds');
  assert.equal(clock.light,false);
}
const clock=frameBudget();
let time=0;
clock.tick(time);
for(let f=0;f<47;f++)clock.tick(time+=28);
assert.equal(clock.light,false);
clock.tick(time+=28);
assert.equal(clock.light,true);
clock.pause();
clock.tick(time+=10000);
for(let f=0;f<239;f++)clock.tick(time+=1000/60);
assert.equal(clock.light,true);
clock.tick(time+=1000/60);
assert.equal(clock.light,false);
console.log('60 Hz pacing, sustained slowdown, pause and gradual detail recovery passed.');

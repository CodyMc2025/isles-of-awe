'use strict';
const assert=require('node:assert/strict');
const book=require('../src/isles/powers.js');
const game=require('../src/isles/story.js');
const roster=[
  ['Miracles','rain','heal','followers','bloom','sanctify'],
  ['Wrath','smite','flame','hex','plague','cult'],
  ['Chaos','vampire','zombie','orc','dragon','kraken'],
  ['Legends','hero','prophet','rebirth','war','union'],
];
assert.equal(game.powers,book.powers);
assert.equal(book.powers.length,20);
assert.equal(Object.keys(book.byId).length,20);
assert.deepEqual(JSON.parse(JSON.stringify(book.powers)),book.powers);
for(const [school,[group,...ids]] of roster.entries()){
  assert.equal(book.groups[school],group);
  assert.deepEqual(book.powers.filter(p=>p.school===school).map(p=>p.id),ids);
}
for(const p of book.powers){
  assert.equal(book.byId[p.id],p);
  assert.equal(p.cost,1);
  assert.ok(p.name && p.group && p.target && p.hint && p.unlocks);
  for(const field of ['crops','health','followers','fear','love']){
    const value=p.effects[field];
    assert.ok(Number.isInteger(value)||(field==='health'&&value==='cureAll'),p.id+' '+field);
  }
  assert.ok(p.combinesWith.length>0);
  for(const id of p.combinesWith)assert.ok(id!==p.id && Object.hasOwn(book.byId,id));
}
console.log('All 20 power definitions, hotkey order, effect fields and combination links passed.');

// Fresh turns with no passive bonuses isolate the numerical effects of each cast.
// Assertions are independent of the catalog to catch accidental balance changes.
function one(id,i=0,prepare=()=>{}){
  const s=game.start(),a=s.villages[i],b=s.villages[1-i];
  prepare(a,b,s);
  const people=a.people;
  assert.ok(game.cast(s,i,id),id);
  assert.equal(s.phase,'witness');
  assert.equal(s.events.length,1);
  assert.ok(!game.cast(s,1-i,'rain'));
  return {s,a,b,delta:a.people-people,event:s.events[0]};
}
const cases={
  // [local love, local fear, witnessed fear, change in population, followers]
  rain:[3,0,0,2,2], heal:[1,0,0,0,0], followers:[1,0,0,2,6], bloom:[1,0,0,0,0], sanctify:[1,0,0,0,2],
  smite:[0,3,1,-2,0], flame:[0,3,1,-2,0], hex:[0,3,1,-1,0], plague:[0,3,1,0,0], cult:[0,4,1,2,6],
  vampire:[0,2,1,0,0], zombie:[0,2,1,0,0], orc:[2,0,0,3,0], dragon:[0,2,1,0,0], kraken:[0,2,1,0,0],
  hero:[2,0,0,0,0], prophet:[2,0,0,0,1], rebirth:[2,0,0,0,0], war:[0,2,1,0,0], union:[2,0,0,0,0],
};
assert.deepEqual(Object.keys(cases),book.powers.map(p=>p.id));
for(const [id,values] of Object.entries(cases)){
  const {a,b,delta}=one(id,0,v=>{
    if(id==='rebirth')v.hero={name:'Mira',body:'Human',life:1,level:4,fallen:1,relic:'Sunfang'};
  });
  assert.deepEqual([a.love,a.fear,b.fear,delta,a.followers],values,id);
  assert.equal(b.faith,b.fear,id+' witness faith');
  assert.equal(b.love,0,id+' witness love');
}
const sick=v=>{v.sick=5;v.prayer=2;};
assert.equal(one('rain').a.harvest.crops,5);
assert.equal(one('heal',1).a.wardUntil,3);
assert.equal(one('heal',1).a.followers,2);
assert.equal(one('followers').a.site,1);
assert.equal(one('bloom',0,sick).a.sick,0);
assert.equal(one('bloom',0,sick).a.wardUntil,0);
assert.equal(one('bloom',0,v=>{v.prayer=8;}).a.harvest.bonus,2);
assert.equal(one('sanctify',0,v=>{v.site=1;v.followers=4;}).a.site,2);
assert.equal(one('smite',1).event.saved,true);
assert.equal(one('flame',0,v=>{v.zombies=8;}).a.zombies,0);
assert.equal(one('hex').a.harvest.milk,0);
assert.equal(one('plague').a.sick,6);
assert.equal(one('cult').a.site,1);
assert.equal(one('vampire').a.vampires,2);
assert.equal(one('zombie').a.zombies,4);
assert.equal(one('orc').a.orcs,1);
assert.equal(one('dragon').a.dragon,'wild');
assert.equal(one('kraken').s.kraken,3);
assert.equal(one('hero').a.hero.level,2);
assert.equal(one('prophet').a.prophet,1);
assert.equal(one('war').s.pact,'war');
assert.equal(one('union').s.pact,'union');
const revive=one('rebirth',0,v=>{v.hero={name:'Mira',body:'Human',life:1,level:4,fallen:1,relic:'Sunfang'};});
assert.deepEqual([revive.a.hero.life,revive.a.hero.level,revive.a.hero.relic],[2,6,'Sunfang']);
for(const id of ['rebirth','no-such-power','__proto__','constructor',null,['rain']]){
  const s=game.start();
  assert.equal(game.cast(s,0,id),false);
  assert.deepEqual(s,game.start());
}
for(const [n,prayer] of game.prayers.entries()){
  const {a,b,event}=one(prayer[3],0,v=>{v.prayer=n;});
  assert.ok(event.saved);
  assert.equal(a.love,3);
  assert.equal(a.fear,0);
  assert.equal(b.fear,Number(['smite','flame','hex'].includes(prayer[3])));
  assert.equal(a.followers,2);
}
console.log('Every power, love, fear, the other shore, every prayer, invalid targets and the annual action limit passed.');

// A hero changes a dragon's allegiance. Other-shore turns still tick the quest and court.
const {s:reign,a:home,b:away}=one('hero');
for(const [i,id] of [[0,'dragon'],[1,'vampire']]){
  game.advance(reign);
  assert.ok(game.cast(reign,i,id));
}
assert.deepEqual([home.dragon,home.love,home.fear,home.hero.relic],['bonded',4,1,'Sunfang']);
assert.deepEqual([away.vampires,away.fear],[3,2]);
assert.deepEqual(game.decode(game.encode(reign)),reign);
console.log('Dragon bond, third-year quest, vampire recruitment and replay passed.');

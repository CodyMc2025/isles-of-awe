'use strict';
const assert = require('node:assert/strict');
const game = require('../src/isles/story.js');
const s = game.start();
assert.ok(!game.cast(s, 0, 'bogus'));
assert.ok(game.cast(s, 1, 'smite'));
assert.equal(s.villages[0].fear, 1);
assert.equal(s.villages[1].love, 3);
assert.equal(s.villages[1].rite.name, 'The Flock of Thunder');
assert.ok(!game.cast(s, 0, 'rain'));
game.advance(s);
assert.ok(game.cast(s, 1, 'bloom'));
assert.deepEqual(s.villages.map(v => v.people), [16, 24]);
assert.equal(s.events[1].moved, true);
assert.ok(!game.cast(s, 2, 'rain'));
game.advance(s);
game.cast(s, 1, 'smite');
assert.equal(s.villages[1].fear, 4);
assert.equal(s.events.at(-1).repeated, true);
assert.equal(s.villages[1].rite.name, 'The Flock of Thunder');
const evil = game.start();
game.cast(evil, 0, 'smite');
assert.equal(evil.villages[0].rite.name, 'The Copper Hats');
assert.equal(evil.villages[0].people, 16);
for (const style of ['merciful','tyrant','neglect']) {
  const world = game.start();
  for(let turn=0; turn<game.years; turn++){
    const i = style==='neglect'? 0 : turn%2;
    const need = game.prayers[world.villages[i].prayer][3];
    const power = style==='merciful'? need : need==='smite'?'flame':'smite';
    assert.ok(game.cast(world, i, power));
    assert.ok(world.villages.every(v=>v.people>0));
    assert.equal(world.events.at(-1).saved,style==='merciful');
    game.advance(world);
  }
  assert.equal(world.phase, 'end');
  assert.equal(world.events.length, game.years);
  assert.ok(!game.cast(world,1,'rain'));
  if(style==='merciful') assert.ok(world.villages.every(v=>game.title(v)==='The Hearthkeeper'));
  if(style==='tyrant') assert.ok(world.villages.every(v=>game.title(v)==='The Dread Sovereign'));
}
console.log('Different beliefs, migration, twelve years, guarded actions and three endings passed.');
// A curse can also be a useful answer. Invasive slugs are the decisive difference.
for (const [problem, saved] of [[9,true],[1,false]]) {
  const world=game.start(), village=world.villages[0];
  village.prayer=problem;
  game.cast(world,0,'hex');
  assert.equal(world.events[0].saved,saved);
  assert.equal(village.faith,4);
  assert.equal(village.harvest.milk,saved?1:0);
  assert.equal(village.harvest.fish,saved?1:2);
  assert.equal(village.harvest.crops,2);
  assert.ok(saved?village.love>village.fear:village.fear>village.love);
}
for (const route of ['bless', 'curse', 'silent']) {
  const world=game.start();
  while(world.phase!=='end') {
    const i=route==='silent'?0:world.year%2;
    const spell=route==='silent'?'rain':route==='curse'?'hex':game.prayers[world.villages[i].prayer][3];
    const before=world.villages.map(v=>({food:v.food,faith:v.faith,age:v.age}));
    game.cast(world,i,spell);
    world.villages.forEach((v,n)=>{
      const h=v.harvest;
      assert.ok(v.faith>=before[n].faith);
      assert.ok(v.age>=before[n].age && v.age<=before[n].age+1);
      const cost=v.age>before[n].age?game.ages[v.age].food:0;
      const stored=Math.max(0,before[n].food+h.crops+h.fish+h.milk+h.bonus-h.need)-cost;
      assert.equal(v.food,Math.max(0,stored-Number(world.kraken>0)));
      if(v.age){
        assert.ok(world.year>=game.ages[v.age].year);
        assert.ok(v.faith>=game.ages[v.age].faith);
      }
    });
    game.advance(world);
  }
  if(route==='silent')assert.equal(game.settlement(world.villages[1]),'Camp');
  else assert.ok(world.villages.every(v=>game.settlement(v)===(route==='curse'?'Iron Citadel':'Temple City')));
}
console.log('Frog curse, grain, fishing, flock, food costs, faith and both city types passed.');

// Keep the existing title thresholds stable while power effects move into data.
for(const [love,fear,name] of [
  [0,0,'The Silent Sky'],[1,1,'The Trickster'],[3,4,'The Trickster'],[9,8,'The Trickster'],
  [8,6,'The Kindly One'],[9,7,'The Hearthkeeper'],[6,8,'The Storm Above'],[7,9,'The Dread Sovereign'],
])assert.equal(game.title({love,fear}),name);

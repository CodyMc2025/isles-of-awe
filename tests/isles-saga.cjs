'use strict';
const assert = require('node:assert/strict');
const game = require('../src/isles/story.js');
const saga = require('../src/isles/saga.js');
const s=game.start();
function act(power,i=0){
  assert.ok(game.cast(s,i,power),power);
  assert.deepEqual(game.decode(game.encode(s)),s);
  game.advance(s);
  assert.deepEqual(game.decode(game.encode(s)),s);
  return s.events.at(-1);
}
assert.ok(!game.cast(s,0,'rebirth'));
assert.equal(s.year,1);
act('hero');
const a=s.villages[0], b=s.villages[1];
act('dragon');
assert.equal(a.dragon,'bonded');
act('vampire',1);
assert.equal(a.hero.relic,'Sunfang');
assert.equal(b.vampires,3);
act('zombie',1);
assert.equal(s.kraken,0);
assert.ok(a.hero.kills);
assert.equal(b.zombies,4);
act('orc');
assert.equal(b.zombies,6);
act('flame',1);
assert.equal(b.zombies,0);
assert.equal(a.hero.fallen,6);
assert.equal(a.dragon,'wild');
const level=a.hero.level;
assert.ok(!game.cast(s,0,'hero'));
act('rebirth');
assert.equal(a.hero.life,2);
assert.equal(a.hero.body,'Orc');
assert.equal(a.hero.relic,'Sunfang');
assert.ok(a.hero.level>level);
assert.equal(a.dragon,'bonded');
act('war');
assert.equal(s.battles,1);
act('prophet',1);
act('prophet');
assert.equal(s.pact,'union');
assert.equal(s.bridge,true);
act('rain');
act('bloom');
assert.equal(s.phase,'end');
game.resume(s);
assert.equal(s.year,13);
act('kraken',1);
assert.ok(s.kraken);
assert.equal(saga.route(s),'Skybridge');
assert.equal(s.crossings,6);
act('smite',1);
assert.equal(s.kraken,0);
Object.assign(s,game.start());
act('war');
assert.ok(!s.fleet&&!s.battles);
act('kraken');
assert.ok(s.fleet&&!s.battles);
act('union');
assert.ok(!s.crossings);
act('smite',1);
assert.equal(s.crossings,1);
assert.equal(saga.route(s),'Sea route');
act('orc',1);
assert.equal(saga.route(s),'Skybridge');
assert.deepEqual(game.decode('bad'),game.start());
assert.deepEqual(game.decode('{"actions":[[0,"xxx"]],"phase":"choose"}'),game.start());
console.log('Clans, horde, dragon bond, quest, hero death and rebirth, prophets, war, union, fleets, blockade, bridge, replay and continuation passed.');
// The war lasts across years. A veteran army can fell a newly blessed opponent.
Object.assign(s,game.start());
act('hero');
act('dragon');
act('hero',1);
act('war');
assert.ok(s.villages[1].hero.fallen);
act('union');
act('rebirth',1);
assert.equal(s.villages[1].hero.life,2);
Object.assign(s,game.start());
act('kraken');
assert.ok(act('smite').saved);
act('zombie');
assert.ok(act('flame').saved);
assert.equal(s.villages[0].zombies,0);

let seed=31;
function random(limit){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return Math.floor(seed/4294967296*limit);
}
for(let attempt=0;attempt<40;attempt++){
  const realm=game.start();
  for(let year=1;year<=120;year++){
    const i=random(2), v=realm.villages[i], p=game.powers[random(game.powers.length)].id;
    const choice=saga.blocked(v,p)?'rain':p;
    assert.equal(realm.year,year);
    assert.ok(game.cast(realm,i,choice));
    for(const land of realm.villages){
      assert.ok(land.people>=2 && land.food>=0 && land.age>=0 && land.age<=3);
      if(land.dragon==='bonded')assert.ok(saga.alive(land));
      assert.ok(Number.isSafeInteger(saga.strength(land)));
    }
    game.advance(realm);
    game.resume(realm);
  }
  assert.deepEqual(game.decode(game.encode(realm)),realm);
}
console.log('Battle deaths, rescue spells and 40 saved 120-year reigns passed.');

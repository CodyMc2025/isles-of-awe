'use strict';
const assert=require('node:assert/strict');
const game=require('../src/isles/story');
const worship=require('../src/isles/worship');
const saga=require('../src/isles/saga');

function cast(s,i,id){
  assert.ok(game.cast(s,i,id));
  assert.deepEqual(game.decode(game.encode(s)),s);
  const e=s.events.at(-1);
  game.advance(s);
  game.resume(s);
  assert.deepEqual(game.decode(game.encode(s)),s);
  return e;
}

assert.equal(new Set(game.powers.map(p=>p.id)).size,20);
for(let n=0;n<4;n++)assert.equal(game.powers.filter(p=>p.school===n).length,5);

const village=game.start(),[a,b]=village.villages;
assert.equal(b.sick,3);
assert.ok(cast(village,0,'rain').saved);
assert.equal(a.harvest.crops,5);
assert.equal(a.followers,2);
assert.equal(a.site,1);
assert.equal(b.prayer,2);
assert.ok(cast(village,1,'heal').saved);
assert.equal(a.harvest.crops,5);
assert.equal(b.sick,0);
assert.equal(b.wardUntil,4);
assert.equal(b.followers,2);
assert.ok(cast(village,1,'plague').tales.some(t=>t.includes('stopped')));
assert.equal(b.sick,0);
assert.equal(a.harvest.crops,2);
cast(village,1,'plague');
assert.equal(b.sick,0);
cast(village,1,'plague');
assert.equal(b.sick,6);
assert.ok(b.harvest.bonus<0);
cast(village,1,'heal');
assert.equal(b.sick,0);
assert.equal(b.followers,4);

const realm=game.start(),[light,dark]=realm.villages;
const steps=[['rain',0],['heal',1],['followers',0],['cult',1],['cult',1],['followers',0],['sanctify',0],['plague',1]];
for(const [n,[id,i]] of steps.entries()){
  const e=cast(realm,i,id);
  if(n===2){
    assert.equal(light.followers,8);
    assert.equal(light.work,2);
  }
  if(n===3){
    assert.ok(e.tales.some(t=>t.includes('built a Church')));
    assert.equal(light.site,2);
    assert.equal(dark.site,1);
    assert.equal(dark.work,2);
    assert.equal(worship.path(dark)[1].name,'Cult Hall');
  }
  if(n===4)assert.equal(dark.site,2);
  if(n===5){
    assert.equal(light.sick,2);
    assert.equal(dark.followers,15);
    assert.equal(light.work,3);
  }
  if(n===6)assert.equal(light.site,3);
}
assert.equal(light.sick,0);
assert.equal(dark.sick,6);
assert.equal(dark.site,3);
assert.equal(worship.path(dark)[2].name,'Dark Temple');
assert.equal(saga.strength(dark)-saga.strength({...dark,love:dark.fear}),4);
assert.equal(worship.path(light)[2].name,'Temple');
const before=game.decode(game.encode(realm));
const e=cast(realm,0,'sanctify');
assert.ok(e.tales.some(t=>t.includes('feast')));
assert.ok(light.faith>=before.villages[0].faith+6);
assert.ok(light.harvest.bonus>=1);

const conversion=game.start(), home=conversion.villages[0];
cast(conversion,0,'cult');
assert.equal(home.followers,6);
assert.equal(home.people,20);
assert.equal(worship.path(home)[0].name,'Blood Altar');
cast(conversion,0,'flame');
assert.equal(home.work,2);
const changed=cast(conversion,0,'bloom');
assert.ok(changed.tales.some(t=>t.includes('rededicated')));
assert.equal(home.site,2);
assert.equal(worship.path(home)[1].name,'Church');
for(let n=0;n<28;n++){
  cast(conversion,0,n<7?'followers':'smite');
  assert.ok(home.followers<=home.people && home.sick<=home.people);
}
const prophet=game.start();
cast(prophet,1,'prophet');
cast(prophet,0,'heal');
assert.equal(prophet.villages[1].site,1);
console.log('Two harvests, wards, plague, followers, both worship paths, passive construction, rededication and replay passed.');

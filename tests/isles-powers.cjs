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

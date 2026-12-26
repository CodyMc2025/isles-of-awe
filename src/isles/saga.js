// Political, supernatural and personal consequences of one divine intervention.
'use strict';
const Saga = (() => {
  const book = typeof module!=='undefined' ? require('./powers.js') : PowerBook;
  const rules=book.byId;
  const ongoing=Object.fromEntries(book.powers.filter(p=>p.ongoing).map(p=>[p.id,p.ongoing]));
  function begin() {
    return {pact:'neutral', aggressor:0, fleet:false, bridge:false, kraken:0, roused:false,
      battles:0, crossings:0};
  }
  function tribe(i) {
    return {
      hero:null, prophet:0, prophetName:i?'Sora':'Iona', heroName:i?'Ren':'Mira',
      orcs:0, vampires:0, zombies:0, dragon:'none', kin:'Human', clears:0,
    };
  }
  function blocked(v,power) {
    const requirement=book.byId[power]?.requires;
    if(requirement==='fallenHero' && !v.hero?.fallen)return 'Choose a land with a fallen hero.';
    if(requirement==='noFallenHero' && v.hero?.fallen)return 'Use Rebirth to bring '+v.hero.name+' back.';
    return '';
  }
  function route(s) {
    if(s.bridge)return 'Skybridge';
    if(s.kraken)return 'Blockade';
    return s.fleet?'Sea route':'No fleet';
  }
  const rescue=(s,v,card)=> (s.kraken&&card.rescue==='kraken')?'The sea is safe! Our nets are full!':
    (v.zombies&&card.rescue==='zombies')?'The dead can rest again.':'';
  const open = s=>s.bridge || (s.fleet&&!s.kraken);
  const alive = v=>!!v.hero && !v.hero.fallen;
  const heroStrength = v=>alive(v)
    ? v.hero.level+(v.hero.relic?ongoing.hero.relicStrength:0)+(v.dragon==='bonded'?ongoing.dragon.strength:0)
    : 0;
  const strength = v=>(v.site>=3&&v.fear>v.love?4:0)+Math.ceil(v.people/6)+
    v.orcs*ongoing.orc.strength+v.vampires*ongoing.vampire.strength+heroStrength(v);
  function lose(v,n) { v.people=Math.max(2,v.people-n); }
  function fall(v,year,msg,tales) {
    const h=v.hero;
    h.fallen=year;
    if(v.dragon==='bonded')v.dragon='wild';
    tales.push(h.name+' fell '+msg+'. Rebirth is ready in '+v.name+'.');
  }
  function act(s,i,power,e) {
    const v=s.villages[i],other=s.villages[1-i];
    if(e.kin)v.kin=e.kin;
    if(e.pact)s.pact=e.pact;
    const replies=[];
    const say=(a,b)=>{replies[i]=a;replies[1-i]=b;};
    let line='';
    switch(power){
      case 'hero':
        if(!v.hero){
          v.hero={name:v.heroName,life:1,body:v.kin,level:e.levels,until:s.year+e.serviceYears,fallen:0,relic:'',kills:0};
          line=v.hero.name+' has taken up the star blade.';
        }else{
          v.hero.level+=e.levels;
          line=v.hero.name+' trained under a falling star and gained two levels.';
        }
        say('Our champion bears your mark!','A new star above their shrine.');
        break;
      case 'rebirth': {
        const h=v.hero;
        const birth=v.kin!==h.body?v.kin:(i?'Moon elf':'Fox spirit');
        h.body=birth===h.body?'Human':birth;
        h.fallen=0;h.life+=e.life;h.level+=e.levels;h.until=s.year+e.serviceYears;
        const article=h.body==='Orc'?'an':'a';
        line=h.name+' returned as '+article+' '+h.body.toLowerCase()+'. Life '+h.life+'. '+(h.relic?h.relic+' remembers.':'The old memories remain.');
        say('Same soul. New face. Still late.','Even the grave obeys you!');
        break;
      }
      case 'prophet':
        v.prophet+=e.prophet;
        line=v.prophetName+' hears your voice. The faithful gather.';
        say('We can hear you in our dreams!','Their prophet offers us peace.');
        if(s.villages.every(c=>c.prophet)) {
          s.pact='union';
          line='The two prophets sealed a union at the water’s edge.';
        }
        break;
      case 'orc':
        v.orcs+=e.orcs;
        line='Orc smiths joined '+v.name+'. Their forge can build a bridge early.';
        say('Our smiths can bend mountains.','The anvils keep us up all night.');
        break;
      case 'vampire':
        v.vampires+=e.vampires;
        line='A vampire court rises in '+v.name+'. Every third year it converts a mortal.';
        say('We request a later sunrise.','Hang garlic over every door.');
        break;
      case 'zombie':
        v.zombies+=e.zombies;
        line='Four dead rose from the earth. Fire can cleanse the graves.';
        say('Grandad is back. He looks hungry.','We’re locking the cemetery.');
        break;
      case 'dragon':
        if(e.levels)v.hero.level+=e.levels;
        v.dragon=e.dragon;
        line=alive(v)?v.hero.name+' commands the fire dragon!':'The dragon is wild. Bless a hero to tame it.';
        say('A mountain just grew wings!','The clouds are breathing fire.');
        break;
      case 'kraken':
        s.kraken+=e.kraken;s.roused=true;
        line='The kraken wakes. A bridge can keep the crossing open.';
        say('It ate our biggest net.','Something just grabbed the pier!');
        break;
      case 'war':
        s.aggressor=i;
        line=v.name+' declared war on '+other.name+'.';
        say('Raise our banners!','Sound the alarm!');
        break;
      case 'union':
        line='Both peoples swear to share food and build a crossing.';
        say('Two shores, one people!','We’ll bring bread to the feast!');
        break;
    }
    return {line,replies};
  }

  function crossing(s, tales){
    if(!s.fleet && s.year>=2 && (s.villages.some(v=>v.age>=1||v.faith>=3)||s.year>=3)){
      s.fleet=true;
      tales.push('The first sailing ships launched.');
    }
    const bridgeAge=s.villages.some(v=>v.orcs)?ongoing.orc.bridgeAge:ongoing.union.bridgeAge;
    if(!s.bridge && s.pact==='union' && s.fleet && s.villages.every(v=>v.age>=bridgeAge)){
      s.bridge=true;
      tales.push('The Skybridge is complete. Even a kraken cannot stop trade.');
    }
  }
  const dungeons=[
    ['Ember Vault','Sunfang'],['Sunken Archive','Tideglass'],['Thorn Maze','Briar Crown'],
  ];
  function quest(v) { return dungeons[v.clears%dungeons.length]; }
  function resolve(s,i,card,tales){
    const lands=s.villages;
    crossing(s,tales);
    const {prophet,vampire,dragon,zombie,hero,kraken,war,union}=ongoing;
    if(s.year===kraken.wakesIn&&!s.roused){
      s.kraken=rules.kraken.effects.kraken;s.roused=true;tales.push('A kraken rose beneath the ships!');
    }
    if(s.kraken&&card.rescue==='kraken'){
      s.kraken=0;tales.push('Lightning drove the kraken into the depths.');
    }
    for(const [n,v] of lands.entries()){
      const h=v.hero;
      if(v.prophet){
        v.faith+=v.prophet*prophet.faithPerRank;
        if(s.year%prophet.interval===0){
          v.people+=prophet.people;v.food+=prophet.food;
          tales.push(v.prophetName+' led a harvest festival.');
        }
      }
      if(v.vampires && s.year%vampire.interval===0 && v.people>2){
        const turned=Math.min(v.people-2,vampire.converts);
        lose(v,turned);v.vampires+=turned;
        tales.push('The blood moon welcomed a new vampire in '+v.name+'.');
      }
      if(v.dragon==='wild'){
        if(alive(v)){
          v.dragon='bonded';h.level+=dragon.tamingLevel;
          tales.push(h.name+' tamed the dragon.');
        }else{
          v.food=Math.max(0,v.food+dragon.food);
          tales.push('A dragon raided '+v.name+'’s grain store.');
        }
      }
      if(v.zombies){
        if((n===i && card.rescue==='zombies')||v.dragon==='bonded'){
          v.zombies=0;tales.push('Fire purged the horde in '+v.name+'.');
        }else if(alive(v)){
          const count=Math.min(v.zombies,h.level+hero.hordeBonus);
          v.zombies-=count;h.kills+=count;h.level++;
          tales.push(h.name+' defeated '+count+' undead.');
        }else if(!(n===i&&card.id==='zombie')){
          const bite=Math.min(zombie.converts,Math.max(0,v.people-2));
          v.zombies+=bite;lose(v,bite);
          if(bite)tales.push(v.name+' lost '+bite+' villagers to the horde.');
        }
      }
      if(!alive(v))continue;
      if(s.kraken){
        const cost=s.kraken;
        const might=heroStrength(v);
        s.kraken=Math.max(0,cost-might);
        if(!s.kraken){
          h.kills++;h.level+=hero.krakenLevels;tales.push(h.name+' slew the kraken!');
        }else{
          fall(v,s.year,'fighting the kraken',tales);
          continue;
        }
      }
      const service=h.life===1?rules.hero.effects.serviceYears:rules.rebirth.effects.serviceYears;
      if(s.year===h.until-service+hero.questAfter){
        const [place,relic]=quest(v);
        v.clears++;h.level++;h.relic=relic;v.food+=hero.questFood;
        tales.push(h.name+' cleared the '+place+' with the guild and found '+relic+' (+2 power).');
      }
      if(s.year>=h.until)fall(v,s.year,'sealing a dungeon gate',tales);
    }
    if(s.kraken){
      lands.forEach(v=>{v.food=Math.max(0,v.food+kraken.food);});
      tales.push('The kraken took a catch from both shores.');
    }
    if(!open(s)){
      if(s.pact==='war')tales.push('Armies wait for a safe crossing.');
      return;
    }
    if(s.pact==='union'){
      s.crossings++;lands.forEach(v=>{v.food+=union.food;v.faith+=union.faith;});
      tales.push('Trade brought two food to each shore.');
    }
    if(s.pact==='war'){
      const winner=strength(lands[0])===strength(lands[1])?s.aggressor:
        Number(strength(lands[1])>strength(lands[0]));
      const a=lands[winner],b=lands[1-winner];
      s.battles++;s.crossings++;
      const loot=Math.min(b.food,war.loot);
      b.food-=loot;a.food+=loot;
      lose(b,war.casualties);a.faith+=war.winnerFaith;b.fear+=war.loserFear;
      if(alive(a))a.hero.level++;
      if(alive(b)&&strength(a)-strength(b)>=war.heroDefeatMargin)fall(b,s.year,'defending '+b.name,tales);
      tales.push(a.name+' won the battle and took '+loot+' food from '+b.name+'.');
    }
  }
  return {begin,tribe,rescue,act,resolve,crossing,route,open,strength,alive,blocked,quest};
})();
if(typeof module!=='undefined')module.exports=Saga;

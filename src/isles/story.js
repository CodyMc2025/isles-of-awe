// One shared sky. Each settlement remembers both what it received and what it saw.
'use strict';
const Isles = (() => {
  const saga = typeof module!=='undefined' ? require('./saga.js') : Saga;
  const worship = typeof module!=='undefined' ? require('./worship.js') : Worship;
  const powers = [
    ['rain','Rain','Quench fires and add 3 crops for two harvests.'],
    ['heal','Heal','Cure everyone and ward off illness for two more years.'],
    ['followers','Followers','Summon two pilgrims and convert up to four locals.'],
    ['bloom','Bloom','Multiply fish, food or healing herbs.'],
    ['sanctify','Sanctify','Convert two and speed up building. At a temple, hold a feast.'],
    ['smite','Smite','Drive off beasts or terrify the faithful.'],
    ['flame','Flame','Bring warmth or burn a roof.'],
    ['hex','Hex','Turn livestock into frogs. Slugs beware.'],
    ['plague','Plague','Spread fever to six villagers and weaken the harvest.'],
    ['cult','Cult','Summon two cultists, convert four locals and spread fear.'],
  ].map(([id,name,hint],art)=>({id,name,hint,art:id==='cult'?null:art,divine:true,school:art<5?0:1}))
    .concat(saga.powers.map((p,n)=>({...p,school:n<5?2:3})));
  // A supplicant, a request, a response and an answering miracle.
  const prayers = [
    ['Nell', 'Our wheat is turning to dust.', 'The wheat is saved! My washing isn’t.', 'rain'],
    ['Bram', 'A wolf is stalking our sheep!', 'The wolf fled! The sheep kneel to you.', 'smite'],
    ['Ida', 'Our little ones need medicine.', 'Silverleaf! The fever is breaking.', 'bloom'],
    ['Bo', 'Our hearth has gone cold.', 'Even the chimney is singing!', 'flame'],
    ['Pip', 'Help! The roof is on fire!', 'The roof stands! Slightly soggy beds.', 'rain'],
    ['Moss', 'We’re down to our last turnip.', 'A feast! All right, still turnips.', 'bloom'],
    ['Ada', 'A boar stole our festival pie!', 'It dropped the pie. Mostly intact.', 'smite'],
    ['Lev', 'Light the beacon for our sailors.', 'Our boats can see the harbour!', 'flame'],
    ['Finn', 'Our nets are empty. More fish!', 'The sea is jumping into our boats!', 'bloom'],
    ['May', 'Slugs everywhere! Send frogs!', 'The slugs are gone. The frogs sing.', 'hex'],
    ['Kit', 'The sheep need water to drink.', 'Full troughs, very wet wool!', 'rain'],
    ['Tess', 'Chase the shark from our bay!', 'The shark has left for calmer seas.', 'smite'],
  ];
  const requests = [[0, 1], [3, 2], [8, 4], [9, 7], [6, 10], [2, 11],
                    [7, 5], [1, 3], [10, 6], [11, 9], [5, 0], [4, 8]];
  const ages = [
    {name: 'Camp'},
    {name: 'Hamlet', year: 2, faith: 3, food: 3},
    {name: 'Village', year: 5, faith: 9, food: 5},
    {name: 'Temple City', year: 9, faith: 17, food: 8},
  ];
  function settlement(v) {
    return v.age===3 && v.fear>v.love ? 'Iron Citadel' : ages[v.age].name;
  }
  // The flock supplies milk. Once there is a mill or beacon, it boosts local production.
  function harvest(v, island, year, answered, curse) {
    const crops = 2 + (v.rainUntil>=year?3:0) + Number(v.age>=2 && island===0);
    const fish = 1 + Number(v.age>=2 && island===1) + Number(v.fear>v.love);
    const milk = curse==='hex' ? 0 : 1;
    const need = v.people>=26 ? 4 : v.people>=14 ? 3 : 2;
    const temple = v.site>=3&&v.love>=v.fear ? 2 : 0;
    const shortage = !curse && [0,1,5,6,8,9,10,11].includes(v.prayer);
    const bonus = temple - Math.floor(v.sick/4) + (answered ? 2 : shortage ? -1 : 0);
    v.harvest = {crops,fish,milk,need,bonus};
    v.food = Math.max(0,v.food+crops+fish+milk+bonus-need);
    const next = ages[v.age+1];
    if (next && year>=next.year && v.food>=next.food && v.faith>=next.faith) {
      v.food -= next.food;
      v.age++;
      return settlement(v);
    }
    return '';
  }
  const rites = {
    heal: [
      ['The Silverleaf Hands', 'Healers leave a sprig of mint on each doorstep.'],
      ['The Dawn Wardens', 'The bells ring for every recovery.'],
    ],
    followers: [['The Pilgrim Star', 'Pilgrims carry little golden lanterns.']],
    sanctify: [['The Singing Stones', 'Masons sing a hymn for each new stone.']],
    cult: [['The Midnight Choir', 'At midnight, the faithful sing to the eclipse.']],
    plague: [['The Veiled Moon', 'All prayers are whispered behind masks.']],
    rain: [
      ['The Order of the Damp Sock', 'A single sock hangs from every altar to coax the rain.'],
      ['The Sacred Puddle', 'Nobody steps in a puddle until a priest has measured it.'],
    ],
    bloom: [
      ['The First Fruit', 'Every harvest, the first turnip gets a tiny crown.'],
      ['The Petal Choir', 'The choir sneezes in perfect harmony every spring.'],
    ],
    smite: [
      ['The Flock of Thunder', 'The eldest sheep is consulted on matters of war.'],
      ['The Copper Hats', 'Everyone wears a copper hat to prayer. A terrible idea.'],
    ],
    flame: [
      ['The Eternal Ember', 'Newlyweds carry a coal from the beacon to their hearth.'],
      ['The Bucket Order', 'Babies receive a name, a blessing and a tiny fire bucket.'],
    ],
    hex: [
      ['The Green Choir', 'The high priest must catch a fly before giving a sermon.'],
      ['The Order of the Croak', 'The shepherd now counts his flock by listening.'],
    ],
  };
  function start() {
    return { ...saga.begin(), year: 1, events: [], phase: 'choose',
      villages: ['Honeybank', 'Pinewatch'].map((name, i) => ({
        ...saga.tribe(i), name, people: 18, love: 0, fear: 0, ignored: 0, prayer: requests[0][i], rite: null,
        ...worship.begin(i), faith: 0, food: 2, age: 0, harvest: null,
      })),
    };
  }
  function cast(s, i, power) {
    if (s.phase !== 'choose' || !s.villages[i] || !powers.some(p => p.id === power)) return false;
    const v = s.villages[i], other = s.villages[1-i];
    const before = s.villages.map(({people, love, fear}) => ({people, love, fear}));
    const [who, , thanks, need] = prayers[v.prayer];
    if(saga.blocked(v,power))return false;
    const divine = Object.hasOwn(rites,power);
    const rescue=saga.rescue(s,v,power);
    const saved = power === need || (v.prayer===2&&power==='heal') || Boolean(rescue);
    const founded = divine && !v.rite;
    const repeated = !founded && power === v.rite?.power;
    const tales=[];
    let line='', replies=[], fierce;
    v.ignored = 0;
    other.ignored++;
    if(!divine){
      const outcome = saga.act(s,i,power);
      replies=outcome.replies;
      line=outcome.line;
      fierce=outcome.hostile;
    }else{
      fierce = ['smite','flame','hex','plague','cult'].includes(power);
      if (founded) {
        const [name, custom] = rites[power][saved ? 0 : 1] || rites[power][0];
        v.rite = {power, name, custom};
      }
      if (saved) {
        v.people += 2;
        v.love += 3;
        replies[i] = rescue || thanks;
      } else if (fierce) {
        v.fear += power==='cult'?4:3;
        if(power!=='plague'&&power!=='cult')v.people = Math.max(2,v.people-(power==='hex'?1:2));
        replies[i] = power==='hex' ? 'Why is my sheep eating flies?' :
          power === 'smite' ? 'We’ll kneel! Please spare the flock!' : 'Our roof! Quick, to the boats!';
      } else {
        v.love++;
        replies[i] = power === 'bloom' ? 'Lovely flowers. Wrong prayer, though.' : 'A bath! Was that a hint?';
      }
      if (repeated) {
        if (saved || !fierce) v.love++;
        else v.fear++;
      }
      v.faith += (saved || fierce ? 4 : 2) + Number(repeated);
      if (fierce) {
        other.fear++;
        other.faith++;
        replies[1-i] = power==='hex' ? 'Our sheep are hiding in the woods.' :
          power === 'smite' ? 'That thunder was a warning to us.' : 'We saw the flames. We’ll behave.';
      } else {
        replies[1-i] = power === 'rain' ? 'The clouds passed right over us.' : 'They got flowers. We got pollen.';
      }
    }
    worship.answer(v,s.year,power,saved,replies,i,tales);
    saga.crossing(s,tales);
    // Refugees leave for the other shore after two unanswered years, if they can cross safely.
    const moved = other.ignored >= 2 && other.people>=4 && saga.open(s) && s.pact!=='war';
    if (moved) {
      other.people -= 2;
      v.people += 2;
      other.ignored = 0;
      replies[1-i] = 'Two of us sailed away to find you.';
    }
    for(const land of s.villages)worship.tend(land,tales);
    const upgrades = s.villages.map((tribe,n) => harvest(tribe,n,s.year,n===i && saved,
      n===i && fierce && !saved ? power : ''));
    saga.resolve(s,i,power,tales);
    s.villages.forEach((land,n)=>{
      if(land.site && (land.fear>land.love)!==(before[n].fear>before[n].love)){
        tales.push(land.name+' rededicated its shrines. '+worship.path(land)[land.site-1].name+' now stands.');
      }
      worship.build(land,n===i&&power==='sanctify',tales);
    });
    const changes = s.villages.map((v, n) => ({
      people: v.people - before[n].people, love: v.love - before[n].love, fear: v.fear - before[n].fear,
    }));
    s.events.push({ year: s.year, i, who, power, saved, moved, founded, repeated, replies, changes, upgrades, line, tales });
    s.phase = 'witness';
    return true;
  }
  function advance(s) {
    if (s.phase !== 'witness') return;
    if (s.year % requests.length === 0) { s.phase = 'end'; return; }
    nextYear(s);
  }
  function nextYear(s) {
    const season = Math.floor(s.year / requests.length);
    const pair = requests[(s.year+season*5)%requests.length];
    s.villages.forEach((v,i)=>{v.prayer=pair[(i+season)%2];});
    s.year++;
    s.villages.forEach(land=>{
      if(land.prayer===2&&s.year<=land.wardUntil)land.prayer=5;
      worship.newYear(land,s.year);
    });
    s.phase='choose';
  }
  function resume(s){
    if(s.phase==='end')nextYear(s);
  }
  // Replay validated choices. Text and rules always come from the installed game.
  function encode(s){
    return JSON.stringify({actions:s.events.map(e=>[e.i,e.power]),phase:s.phase});
  }
  function decode(data){
    const s=start();
    if(!data)return s;
    try{
      const {actions,phase}=JSON.parse(data);
      if(!Array.isArray(actions)||!['choose','witness','end'].includes(phase))return s;
      for(const [n,[i,power]] of actions.entries()){
        if((i!==0&&i!==1)||!cast(s,i,power))return start();
        if(n+1<actions.length||phase!=='witness')advance(s);
        if(n+1<actions.length||phase==='choose')resume(s);
      }
      return s.phase===phase?s:start();
    }catch{return start();}
  }
  function title(v) {
    if (!v.love && !v.fear) return 'The Silent Sky';
    if (Math.abs(v.love - v.fear) < 2) return 'The Trickster';
    if (v.fear > v.love) return v.fear >= 9 ? 'The Dread Sovereign' : 'The Storm Above';
    return v.love >= 9 ? 'The Hearthkeeper' : 'The Kindly One';
  }
  return { powers, prayers, years: requests.length, ages, settlement, start, cast, advance, resume, encode, decode, title };
})();
if (typeof module !== 'undefined') module.exports = Isles;

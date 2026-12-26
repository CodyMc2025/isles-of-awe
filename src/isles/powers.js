// Shared by the browser, the portable edition and Node. All entries are plain
// serializable data. IDs are part of the save format. List order sets hotkeys.
'use strict';
const PowerBook = (() => {
  const groups = ['Miracles','Wrath','Chaos','Legends'];
  // Each cast spends the year's one prayer. Health is measured in villagers:
  // negative values cause illness, "cureAll" clears it. Followers include arrivals.
  // These are direct effects, before ordinary harvests, migration and combat.
  const base = {crops:0,health:0,followers:0,fear:0,love:0,faith:4,people:0,food:0,otherFear:0,otherFaith:0};
  const miracle = {love:1,faith:2};
  const witness = {otherFear:1,otherFaith:1};
  const wrath = {...witness,fear:3};
  const hostile = {...witness,fear:2};
  const friendly = {love:2};
  const answered = {love:3,fear:0,followers:2,people:2,faith:4,harvestBonus:2};
  const powers = [
    {
      id:'rain', name:'Rain', group:'Miracles', art:0,
      hint:'End drought, fill troughs or put out fires. Add 3 crops for two harvests.',
      effects:{...miracle,crops:3,harvests:2}, answered,
      combinesWith:['bloom'], unlocks:'A second irrigated harvest while you tend the other shore.',
    },
    {
      id:'heal', name:'Heal', group:'Miracles', art:1,
      hint:'Cure everyone and block illness for two more years. Healing the sick draws converts.',
      effects:{...miracle,health:'cureAll',wardYears:2}, answered,
      whenSick:{followers:2}, alsoAnswers:['medicine'],
      combinesWith:['plague'], unlocks:'A ward against fever and Plague.',
    },
    {
      id:'followers', name:'Followers', group:'Miracles', art:2,
      hint:'Summon two pilgrims and convert up to four locals to build shrines.',
      effects:{...miracle,people:2,followers:6},
      combinesWith:['sanctify','prophet'], unlocks:'An altar at 2 believers, a church at 6 and a temple at 12.',
    },
    {
      id:'bloom', name:'Bloom', group:'Miracles', art:3,
      hint:'Answer pleas for food or fish. Cure the sick when asked for medicine.',
      effects:{...miracle}, answered, medicine:{health:'cureAll'},
      combinesWith:['rain'], unlocks:'A harvest bonus for food prayers or a cure without a ward.',
    },
    {
      id:'sanctify', name:'Sanctify', group:'Miracles', art:4,
      hint:'Convert up to two. Add 5 work at an eligible site or hold a temple feast.',
      effects:{...miracle,followers:2,work:5}, atTemple:{work:0,food:5,extraFaith:3},
      combinesWith:['followers','cult'], unlocks:'A feast worth 5 food and 3 extra faith at either temple.',
    },
    {
      id:'smite', name:'Smite', group:'Wrath', art:5,
      hint:'Drive off beasts or the kraken. Otherwise lose up to two villagers.',
      effects:{...wrath,people:-2}, answered, rescue:'kraken',
      combinesWith:['kraken','war','union'], unlocks:'Safe passage for ships when the kraken falls.',
    },
    {
      id:'flame', name:'Flame', group:'Wrath', art:6,
      hint:'Warm a hearth, light a beacon or clear zombies. Otherwise lose up to two villagers.',
      effects:{...wrath,people:-2}, answered, rescue:'zombies',
      combinesWith:['zombie'], unlocks:'A complete purge of the local horde.',
    },
    {
      id:'hex', name:'Hex', group:'Wrath', art:7,
      hint:'Send frogs after slugs. Otherwise lose a villager and this harvest’s milk.',
      effects:{...wrath,people:-1,milk:-1}, answered:{...answered,milk:0},
      combinesWith:['bloom'], unlocks:'The Green Choir when your first act answers a plea about slugs.',
    },
    {
      id:'plague', name:'Plague', group:'Wrath', art:8,
      hint:'Sicken up to six unless warded. Every four sick cost one food per harvest.',
      effects:{...wrath,health:-6}, whenWarded:{health:0},
      combinesWith:['heal','bloom'], unlocks:'A fever that can be treated by a church or healing power.',
    },
    {
      id:'cult', name:'Cult', group:'Wrath', art:null,
      hint:'Call two cultists, convert up to four locals and add 4 fear.',
      effects:{...wrath,fear:4,people:2,followers:6},
      combinesWith:['sanctify','war'], unlocks:'Blood altars, cult halls and dark temples when fear leads.',
    },
    {
      id:'vampire', name:'Vampires', group:'Chaos', art:3,
      hint:'Add two vampires. Every third year they can turn a villager into a guard.',
      effects:{...hostile,vampires:2,kin:'Vampire'}, ongoing:{interval:3,converts:1,strength:1},
      combinesWith:['rebirth','war'], unlocks:'A night court and a possible vampire body for a returning hero.',
    },
    {
      id:'zombie', name:'Zombies', group:'Chaos', art:4,
      hint:'Raise four undead. Flame, a bonded dragon or a hero can stop the horde.',
      effects:{...hostile,zombies:4}, ongoing:{converts:2},
      combinesWith:['flame','hero','dragon'], unlocks:'A spreading horde and a chance for a champion to train.',
    },
    {
      id:'orc', name:'Orcs', group:'Chaos', art:5,
      hint:'Add three villagers and two food. Smiths strengthen armies and build bridges early.',
      effects:{...friendly,people:3,food:2,orcs:1,kin:'Orc'}, ongoing:{strength:2,bridgeAge:1},
      combinesWith:['union','rebirth'], unlocks:'A bridge between united hamlets and a possible orc rebirth.',
    },
    {
      id:'dragon', name:'Dragon', group:'Chaos', art:6,
      hint:'A hero can ride it for +5 strength. A wild dragon eats two food a year.',
      effects:{...hostile,dragon:'wild'}, withHero:{...friendly,fear:0,otherFear:0,otherFaith:0,dragon:'bonded'},
      withRider:{levels:2}, ongoing:{food:-2,strength:5,tamingLevel:1},
      combinesWith:['hero','rebirth','zombie','kraken'], unlocks:'A dragon rider who can burn a horde and fight at sea.',
    },
    {
      id:'kraken', name:'Kraken', group:'Chaos', art:7, target:'strait',
      hint:'Block ships and take one food from each shore each year. Smite breaks the blockade.',
      effects:{...hostile,kraken:3}, ongoing:{food:-1,wakesIn:4},
      combinesWith:['smite','hero','dragon'], unlocks:'A blockade that a Skybridge can bypass.',
    },
    {
      id:'hero', name:'Bless hero', group:'Legends', art:0,
      hint:'Awaken a champion or add two levels. Heroes fight monsters and seek relics.',
      effects:{...friendly,levels:2,serviceYears:5}, requires:'noFallenHero',
      ongoing:{questAfter:2,questFood:3,relicStrength:2,hordeBonus:1,krakenLevels:2},
      combinesWith:['dragon','rebirth'], unlocks:'A guild expedition in the third year and a chance to win a relic.',
    },
    {
      id:'prophet', name:'Prophet', group:'Legends', art:2,
      hint:'Gain faith and converts each year. A prophet on each shore can unite them.',
      effects:{...friendly,prophet:1}, ongoing:{followers:1,faithPerRank:1,interval:3,food:1,people:1},
      combinesWith:['union','followers'], unlocks:'Peace when both shores have a prophet.',
    },
    {
      id:'rebirth', name:'Rebirth', group:'Legends', art:8, target:'fallen hero', requires:'fallenHero',
      hint:'Return a fallen hero in a new body. Keep their relic and gain two levels.',
      effects:{...friendly,levels:2,serviceYears:5,life:1},
      combinesWith:['hero','orc','vampire','dragon'], unlocks:'A new life with memories, relic and a possible reunion with a dragon.',
    },
    {
      id:'war', name:'War', group:'Legends', art:null, target:'attacking shore',
      hint:'Raid across an open route each year. The stronger army wins and takes up to two food.',
      effects:{...hostile,pact:'war'}, ongoing:{loot:2,casualties:2,loserFear:1,winnerFaith:1,heroDefeatMargin:4},
      combinesWith:['orc','vampire','dragon','kraken'], unlocks:'Annual battles while ships or a bridge can cross.',
    },
    {
      id:'union', name:'Unite', group:'Legends', art:null, target:'both shores',
      hint:'End war. Safe trade brings both shores two food and one faith each year.',
      effects:{...friendly,pact:'union'}, ongoing:{food:2,faith:1,bridgeAge:2},
      combinesWith:['orc','prophet','smite'], unlocks:'The Skybridge between two villages, or hamlets with orc smiths.',
    },
  ].map(p=>({
    cost:1, target:'shore', ...p, effects:{...base,...p.effects},
    school:groups.indexOf(p.group), divine:p.group==='Miracles'||p.group==='Wrath',
  }));
  const byId=Object.fromEntries(powers.map(p=>[p.id,p]));
  return {groups,powers,byId};
})();
if(typeof module!=='undefined')module.exports=PowerBook;

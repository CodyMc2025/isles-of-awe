// A congregation keeps working even when the player is looking at the other shore.
'use strict';
const Worship = (() => {
  const book = typeof module!=='undefined' ? require('./powers.js') : PowerBook;
  const sites = [
    {name:'Altar', followers:2, work:1, gift:'Adds 1 faith each year.'},
    {name:'Church', followers:6, work:4, gift:'Heals one sick villager each year.'},
    {name:'Temple', followers:12, work:8, gift:'Provides 2 food each year.'},
  ];
  const darkSites = [
    {name:'Blood Altar', followers:2, work:1, gift:'Adds 1 faith each year.'},
    {name:'Cult Hall', followers:6, work:4, gift:'Recruits one cultist each year.'},
    {name:'Dark Temple', followers:12, work:8, gift:'Grants 4 army strength.'},
  ];
  const path=v=>v.fear>v.love?darkSites:sites;
  function begin(i){
    return {followers:0, sick:i?3:0, wardUntil:0, rainUntil:0, site:0, work:0};
  }
  function newYear(v,year){
    if(v.prayer===2 && year>v.wardUntil)v.sick=Math.min(v.people,Math.max(3,v.sick));
  }
  function answer(v,year,power,e,replies,i,tales){
    const prior=v.sick;
    if(e.health==='cureAll')v.sick=0;
    else if(e.health)v.sick=Math.min(v.people,Math.max(0,v.sick-e.health));
    // Arrivals are already counted in people. Cap converts to the remaining population.
    const joined=Math.min(e.followers,Math.max(0,v.people-v.followers));
    v.followers+=joined;
    switch(power){
      case 'rain':
        v.rainUntil=year+e.harvests-1;
        tales.push('Rain adds '+e.crops+' crops per harvest through year '+v.rainUntil+'.');
        break;
      case 'heal':
        v.wardUntil=year+e.wardYears;
        replies[i]=prior?'The fever’s gone! Everyone is well.':'A green light guards our homes.';
        replies[1-i]='Our healers saw a star turn green.';
        tales.push((prior?prior+' healed. ':'')+'Protected from illness through year '+v.wardUntil+'.');
        break;
      case 'cult':
        replies[i]='We swear by the blood moon!';
        replies[1-i]='Their bells rang at midnight.';
        tales.push(joined+' cultists took the midnight oath.');
        break;
      case 'followers': {
        const local=joined-e.people;
        replies[i]='We’ll raise a sanctuary together!';
        replies[1-i]='Two pilgrims followed a golden star.';
        tales.push('Two pilgrims arrived.'+(local?' '+local+' locals joined them.':''));
        break;
      }
      case 'sanctify':
        replies[i]='Even the stones are singing!';
        replies[1-i]='We can hear bells across the water.';
        if(v.site===sites.length)tales.push('Temple feast! +'+e.food+' food and +'+e.extraFaith+' faith.');
        else if(v.followers>=sites[v.site].followers)tales.push('Sacred light grants up to '+e.work+' extra building work.');
        else tales.push('The builders still need '+(sites[v.site].followers-v.followers)+' more followers.');
        break;
      case 'plague':
        replies[i]=v.sick?'The fever has reached our homes!':'The green light held back the curse!';
        replies[1-i]='We’ve shut the gates to the sick.';
        tales.push(v.sick>prior?(v.sick-prior)+' fell sick. Cast Heal to cure them.':
          v.sick?'Everyone is already ill.':'The healing ward stopped the plague.');
        break;
    }
  }
  // Benefits start on the harvest after completion. A new site never replaces an older one.
  function tend(v,tales){
    if(v.site>=1)v.faith++;
    if(v.site>=2&&v.fear>v.love){
      if(v.followers<v.people){
        v.followers++;
        tales.push(v.name+'’s cult hall recruited one villager.');
      }
    }else if(v.site>=2&&v.sick){
      v.sick--;
      tales.push(v.name+'’s church healed a villager.');
    }
  }
  function build(v,extraWork,tales){
    v.sick=Math.min(v.people,v.sick);
    v.followers=Math.min(v.people,v.followers+(v.prophet?book.byId.prophet.ongoing.followers:0));
    const site=path(v)[v.site];
    if(!site||v.followers<site.followers)return;
    const workers=Math.min(v.followers,v.people-v.sick);
    v.work+=(workers?1+Math.floor(workers/6):0)+extraWork;
    if(v.work<site.work)return;
    v.site++;
    v.work=0;
    tales.unshift(v.name+' built '+(site.name==='Altar'?'an ':'a ')+site.name+'! '+site.gift);
  }
  return {sites,darkSites,path,begin,newYear,answer,tend,build};
})();
if(typeof module!=='undefined')module.exports=Worship;

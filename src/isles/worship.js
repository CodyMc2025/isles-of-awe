// A congregation keeps working even when the player is looking at the other shore.
'use strict';
const Worship = (() => {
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
  // The first pilgrims arrive from beyond the map. Other villagers convert locally.
  function answer(v,year,power,saved,replies,i,tales){
    const converts=(n)=>Math.min(n,v.people-v.followers);
    if(saved)v.followers+=converts(2);
    switch(power){
      case 'rain':
        v.rainUntil=year+1;
        tales.push('Rain adds 3 crops per harvest through year '+v.rainUntil+'.');
        break;
      case 'heal': {
        const cured=v.sick;
        v.wardUntil=year+2;
        v.sick=0;
        if(cured&&!saved)v.followers+=converts(2);
        replies[i]=cured?'The fever’s gone! Everyone is well.':'A green light guards our homes.';
        replies[1-i]='Our healers saw a star turn green.';
        tales.push((cured?cured+' healed. ':'')+'Protected from illness through year '+v.wardUntil+'.');
        break;
      }
      case 'cult':
      case 'followers': {
        const local=converts(4);
        v.people+=2;
        v.followers+=local+2;
        if(power==='cult'){
          replies[i]='We swear by the blood moon!';
          replies[1-i]='Their bells rang at midnight.';
          tales.push((local+2)+' cultists took the midnight oath.');
          break;
        }
        replies[i]='We’ll raise a sanctuary together!';
        replies[1-i]='Two pilgrims followed a golden star.';
        tales.push('Two pilgrims arrived.'+(local?' '+local+' locals joined them.':''));
        break;
      }
      case 'sanctify':
        v.followers+=converts(2);
        replies[i]='Even the stones are singing!';
        replies[1-i]='We can hear bells across the water.';
        if(v.site===sites.length){
          v.food+=5;
          v.faith+=3;
          tales.push('Temple feast! +5 food and +3 faith.');
        }else tales.push('Sacred light grants up to 5 extra building work.');
        break;
      case 'plague': {
        const prior=v.sick;
        if(v.wardUntil<year)v.sick=Math.min(v.people,v.sick+6);
        replies[i]=v.sick?'The fever has reached our homes!':'The green light held back the curse!';
        replies[1-i]='We’ve shut the gates to the sick.';
        tales.push(v.sick>prior?(v.sick-prior)+' fell sick. Cast Heal to cure them.':
          v.sick?'Everyone is already ill.':'The healing ward stopped the plague.');
        break;
      }
      case 'bloom':
        if(v.prayer===2)v.sick=0;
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
  function build(v,blessing,tales){
    v.sick=Math.min(v.people,v.sick);
    v.followers=Math.min(v.people,v.followers+Number(v.prophet>0));
    const site=path(v)[v.site];
    if(!site||v.followers<site.followers)return;
    const workers=Math.min(v.followers,v.people-v.sick);
    v.work+=(workers?1+Math.floor(workers/6):0)+(blessing?5:0);
    if(v.work<site.work)return;
    v.site++;
    v.work=0;
    tales.unshift(v.name+' built '+(site.name==='Altar'?'an ':'a ')+site.name+'! '+site.gift);
  }
  return {sites,darkSites,path,begin,newYear,answer,tend,build};
})();
if(typeof module!=='undefined')module.exports=Worship;

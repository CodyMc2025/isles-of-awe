'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const key = 'isles.saga.1';
  let state = Isles.start(), canSave = true;
  try { state = Isles.decode(localStorage.getItem(key)); } catch { canSave=false; }
  function save(){
    try { localStorage.setItem(key,Isles.encode(state)); } catch { canSave=false; }
  }
  const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  function face(n,size=''){
    const style = 'background-position:'+(n%3*50)+'% '+(Math.floor(n/3)*50)+'%';
    return '<span class="portrait '+size+'" style="'+style+'" aria-hidden="true"></span>';
  }
  function illustration(p,i){
    const n=p.id==='hero'?i:p.art;
    return n==null?icon(p.id):face(n,p.divine?'divine':'');
  }
  const colors=[['#81ebff','#176381'],['#b4ef7c','#256049'],['#f1ccff','#584190'],['#ff9968','#863829'],['#f6a5de','#83235d']];
  let miracle=null, target=null, sea, audio, sounding=false, school=0, focus=-1;
  function sound(kind){
    if(!sounding)return;
    audio ||= new AudioContext();
    if(audio.state==='suspended')audio.resume();
    if(kind==='rain'){
      const noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);
      const samples=noise.getChannelData(0);
      for(let j=0;j<samples.length;j++)samples[j]=(Math.random()*2-1)*.082*Math.sin(Math.PI*j/samples.length);
      const shower=audio.createBufferSource(),filter=audio.createBiquadFilter();
      shower.buffer=noise;filter.frequency.value=2200;
      shower.connect(filter).connect(audio.destination);shower.start();
    }
    const notes=({rain:[784,659,523,392],heal:[528,660,792,1056,1320],
      followers:[330,440,554,659,880],sanctify:[396,594,792,990,1188],plague:[196,185,98,92],cult:[139,196,233,131,69],bloom:[392,523,659,784],smite:[109,69,47],flame:[147,196,233],
      hex:[392,164,330,147],day:[523,784],vampire:[330,311,165],zombie:[83,53,59],orc:[98,147,196],
      kraken:[123,82,49],dragon:[165,98,73],hero:[293,440,587,880],prophet:[392,494,587],
      rebirth:[329,493,659,988,1318],war:[110,110,131,82],union:[261,329,392,523]})[kind]||[587];
    notes.forEach((hz,n)=>{
      const s=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+n*.107;
      s.type=hz<200?'triangle':'sine';
      s.frequency.setValueAtTime(hz,t);
      if(kind==='smite')s.frequency.exponentialRampToValueAtTime(32,t+.41);
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.exponentialRampToValueAtTime(.097,t+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.75);
      s.connect(gain).connect(audio.destination);s.start(t);s.stop(t+.76);
    });
  }
  $('audio').onclick=()=>{
    sounding=!sounding;
    $('audio').innerHTML=icon(sounding?'sound':'mute');
    $('audio').title='Turn sound '+(sounding?'off':'on');
    $('audio').setAttribute('aria-label',$('audio').title);sound('day');
  };
  const villages=state.villages.map((v,i)=>{
    const el=document.createElement('button');
    el.className='isle';
    el.innerHTML='<span class="crest"><span class="badge"></span><span class="name">'+v.name+'</span><span class="stats"></span><span class="growth"></span><span class="worship"></span></span>'+
      '<span class="land"></span><span class="note"></span>';
    $('islands').appendChild(el);
    el.onclick=()=>{target=target===i?null:i;choose();};
    return el;
  });
  for(const name of PowerBook.groups){
    const tab=document.createElement('button');
    tab.textContent=name;
    $('schools').appendChild(tab);
  }
  const schools=[...$('schools').children], pages=[...$('pages').children];
  const decks=schools.map((_,n)=>Isles.powers.filter(p=>p.school===n));
  const buttons=Isles.powers.map((p,i)=>{
    const b=document.createElement('button');
    b.style.setProperty('--ink',colors[i%5][0]);
    b.style.setProperty('--hue',colors[i%5][1]);
    b.className='spell';b.title=p.hint;b.dataset.power=p.id;b.dataset.school=p.school;
    b.onclick=()=>{miracle=miracle===p?null:p;choose();};
    $('spells').appendChild(b);return b;
  });
  function deck(n){
    if(state.phase!=='choose')return;
    school=n;miracle=null;show();
  }
  schools.forEach((b,i)=>b.onclick=()=>deck(i));
  function choose(){
    if(state.phase!=='choose')return;
    if(miracle&&target!==null){
      const error=Saga.blocked(state.villages[target],miracle.id);
      if(error){
        target=miracle=null;show();$('prompt').textContent=error;
        return;
      }
      if(!Isles.cast(state,target,miracle.id))return;
      sea?.act(state.events.at(-1));sound(miracle.id);
      save();miracle=target=null;
    }else sound('click');
    show();
  }
  function inspect(n){
    focus=n;
    $('islands').classList.toggle('focused',n>=0);
    villages.forEach((el,i)=>el.hidden=n>=0 && n!==i);
    $('zoom').title=['Inspect Honeybank','Inspect Pinewatch','View both continents'][n+1];
    $('zoom').setAttribute('aria-label',$('zoom').title);
    $('zoom').innerHTML=n===-1?icon('lens'):n===0?'→':'↺';
    target=null;show();
  }
  $('zoom').onclick=()=>inspect((focus+2)%3-1);
  const count=(n,unit)=>n+' '+unit+(n===1?'':'s');
  function details(v){
    const h=v.hero;
    if(!h)return '';
    return '<b>'+h.name+'</b> · '+(h.fallen?'Fallen':h.body+' Lv. '+h.level)+' · Life '+h.life;
  }
  function show(){
    const picking=state.phase==='choose', event=state.events.at(-1);
    $('day').textContent='Year '+state.year+' of '+Math.ceil(state.year/12)*12;
    $('ties').textContent=({neutral:'Free lands',war:'At war',union:'United'})[state.pact]+' · '+Saga.route(state);
    $('chart').dataset.state=state.pact;
    $('islands').classList.toggle('crossing',!!(state.bridge||state.kraken||state.pact==='war'));
    villages.forEach((el,i)=>{
      const v=state.villages[i],prayer=Isles.prayers[v.prayer];
      el.disabled=!picking;
      el.classList.toggle('selected',target===i);
      el.setAttribute('aria-pressed',target===i);
      function stat(svg,key,label){
        const val=!picking&&event.changes[i][key];
        const delta=val?'<em class="'+(val<0?'loss':'')+'">'+(val>0?'+':'')+val+'</em>':'';
        return '<span class="'+key+'" title="'+label+'">'+icon(svg)+v[key]+delta+'</span>';
      }
      const h=v.hero;
      el.querySelector('.badge').innerHTML=face(h?.fallen?8:i)+(h?'<small>'+(h.fallen?'Rebirth':'Lv. '+h.level)+'</small>':'');
      el.querySelector('.stats').innerHTML=stat('people','people','Villagers')+stat('heart','love','Love')+stat('fear','fear','Fear');
      const growth='<b>'+(!picking&&event.upgrades[i]?'↑ ':'')+Isles.settlement(v)+'</b> · '+v.faith+' faith · '+v.food+' food';
      el.querySelector('.growth').innerHTML=growth;
      const active=Worship.path(v)[v.site-1], next=Worship.path(v)[v.site];
      const status=[count(v.followers,v.fear>v.love?'cultist':'follower')];
      el.classList.toggle('dark',v.fear>v.love);
      if(v.sick)status.push('<b>'+v.sick+' sick</b>');
      if(v.wardUntil>=state.year)status.push('Warded');
      if(v.rainUntil>=state.year)status.push('Rain +3');
      if(v.work)status.push(next.name+' '+v.work+'/'+next.work);
      else if(active)status.push(active.name);
      const info=el.querySelector('.worship');
      info.innerHTML=status.join(' · ');
      info.title=next?next.name+' needs '+next.followers+' followers and '+next.work+' work.':active.gift;
      const phrase=picking?prayer[1]:event.replies[i];
      el.querySelector('.note').innerHTML='<b>'+prayer[0]+'</b>“'+phrase+'”';
      el.setAttribute('aria-label',v.name+', '+Isles.settlement(v)+', '+v.faith+' faith, '+v.food+' food, '+v.people+' villagers, '+v.love+' love, '+v.fear+' fear. '+info.textContent+'. '+prayer[0]+' says '+phrase);
    });
    schools.forEach((b,i)=>b.setAttribute('aria-pressed',school===i));
    buttons.forEach((b,i)=>{
      const p=Isles.powers[i];
      b.hidden=p.school!==school;
      b.setAttribute('aria-pressed',miracle===p);
      if(!b.hidden){
        const n=target??(focus===1?1:0);
        b.innerHTML='<kbd aria-hidden="true">'+(decks[school].indexOf(p)+1)+'</kbd>'+illustration(p,n)+'<span>'+p.name+'</span>';
      }
    });
    $('spells').hidden=$('schools').hidden=!picking;
    $('next').hidden=$('dispatch').hidden=picking;
    $('next').textContent=state.year%12===0?'Your legend  →':'Next year  →';
    const aim=focus===-1?'a continent':state.villages[focus].name;
    let line='Choose a power, then tap '+aim+'.';
    if(school===0&&state.year===1)line='Choose a miracle, then tap '+aim+'. Red crosses mark the sick.';
    if(school===1)line='Use Cult to gather worshippers. Fear turns temples dark.';
    if(state.kraken)line='Kraken in the strait! Use Smite or send a hero.';
    if(state.villages.some(v=>v.hero?.fallen))line='A hero has fallen. Choose Legends and Rebirth to bring them back.';
    if(miracle)line='<strong>'+miracle.name+'</strong> · '+miracle.hint+' Tap '+aim+'.';
    if(target!==null)line='<strong>'+state.villages[target].name+'</strong> · Choose a power for '+Isles.prayers[state.villages[target].prayer][0]+'.';
    if(!picking){
      const v=state.villages[event.i];
      const power=Isles.powers.find(p=>p.id===event.power);
      line=event.line||(event.saved?v.name+' celebrates an answered prayer.':event.changes[event.i].fear?v.name+' now kneels in terror.':v.name+' accepts a curious gift.');
      if(event.power==='heal')line='A healing ward protects '+v.name+' through year '+v.wardUntil+'.';
      if(event.power==='followers'||event.power==='cult')line=v.name+' now has '+count(v.followers,v.fear>v.love?'cultist':'follower')+'.';
      if(event.founded)line=v.name+' founded <strong>'+v.rite.name+'</strong>! '+v.rite.custom;
      if(event.repeated)line='<strong>'+v.rite.name+'</strong> remembers. '+line;
      const notes=event.tales;
      const keyMoment=notes.find(t=>t.includes('Rebirth is ready'))||notes.find(t=>t.includes('cleared')||t.includes('Skybridge'))||
        notes.find(t=>t.includes(' built '))||notes.find(t=>t.includes('battle'))||notes[0];
      const title=power.name+' · '+v.name;
      $('dispatch').innerHTML=illustration(power,event.i)+'<span><b>'+title+'</b>'+
        (keyMoment||'View chronicle')+(notes.length>1?' (+'+(notes.length-1)+')':'')+'</span>';
    }
    $('prompt').innerHTML=line;
    sea?.layout();
  }
  function record(v,i){
    const h=v.hero,next=Isles.ages[v.age+1];
    let text='<h3>'+v.name+' · '+Isles.settlement(v)+'</h3><b>'+Isles.title(v)+'</b> · '+v.people+' people · '+v.love+' love · '+v.fear+' fear';
    text+='<p>'+v.faith+' faith · '+v.food+' food · Army strength '+Saga.strength(v)+'</p>';
    if(next)text+='<p>Next settlement from year '+next.year+' · '+next.faith+' faith and '+next.food+' food.</p>';
    const pending=Worship.path(v)[v.site];
    text+='<p><b>'+count(v.followers,v.fear>v.love?'cultist':'follower')+'</b> · '+v.sick+' sick'+
      (v.wardUntil>=state.year?' · Protected through year '+v.wardUntil:'')+
      (v.rainUntil>=state.year?' · Rain through year '+v.rainUntil:'')+'</p>';
    if(pending)text+='<p>Next · '+pending.name+' · '+Math.min(v.followers,pending.followers)+'/'+pending.followers+' followers · '+v.work+'/'+pending.work+' work</p>';
    for(const site of Worship.path(v).slice(0,v.site))text+='<div><b>'+site.name+'</b> · '+site.gift+'</div>';
    const row=(art,label)=>'<div class="person">'+face(art)+'<span>'+label+'</span></div>';
    text+=row(h?.fallen?8:i,h?details(v)+'<br>'+(h.fallen?'Use Rebirth to return.':'Guards through year '+h.until+'.')+
      (h.relic?' Relic · '+h.relic+' (+2).':'')+' '+count(h.kills,'monster')+' slain.':'Choose Bless hero to awaken '+v.heroName+'.');
    if(v.prophet)text+=row(2,v.prophetName+' · Prophet rank '+v.prophet);
    if(v.orcs)text+=row(5,count(v.orcs,'orc clan')+' · Smiths and bridge builders');
    if(v.vampires)text+=row(3,count(v.vampires,'vampire')+' · Night court');
    if(v.zombies)text+=row(4,count(v.zombies,'zombie')+' · Cleanse with Flame');
    if(v.dragon!=='none')text+=row(6,v.dragon==='wild'?'Wild dragon · Bless a hero to tame it':'Dragon rider · +5 power');
    text+='<p>Guild quest · '+Saga.quest(v)[0]+' · '+v.clears+' cleared.</p>';
    return text+(v.rite?'<p><b>'+v.rite.name+'</b> · '+v.rite.custom+'</p>':'');
  }
  function journal(tab=0){
    const final=state.phase==='end';
    $('heading').textContent=final?'Your legend':['The two realms','The chronicle','Book of powers'][tab];
    pages.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab));
    let body='';
    if(tab===0){
      if(final)body+='<p>'+state.year+' years. '+count(state.events.filter(e=>e.saved).length,'prayer')+' answered. Keep ruling to start a new age.</p>';
      body+='<p><b>'+$('ties').textContent+'</b> · '+count(state.battles,'battle')+' · '+count(state.crossings,'crossing')+'</p>';
      if(state.kraken)body+='<div class="person">'+face(7)+'<span>Kraken · '+state.kraken+' strength. Smite either shore or call a hero.</span></div>';
      body+=state.villages.map(record).join('');
    }else if(tab===1){
      body=state.events.slice().reverse().map(e=>{
        const p=Isles.powers.find(p=>p.id===e.power);
        return '<div class="entry"><b>Year '+e.year+' · '+p.name+' over '+state.villages[e.i].name+'</b><br>'+e.who+' said “'+e.replies[e.i]+'”'+
          (e.moved?' Two villagers crossed the sea.':'')+e.upgrades.map((age,i)=>age?' '+state.villages[i].name+' grew into a '+age+'.':'').join('')+
          '<div>'+e.tales.join(' ')+'</div></div>';
      }).join('')||'Your first act will be recorded here.';
    }else{
      const cards=decks.map((deck,index)=>
        '<details><summary>'+PowerBook.groups[index]+' · '+'QWER'[index]+'</summary>'+
        deck.map((p,n)=>{
          const partners=p.combinesWith.map(id=>PowerBook.byId[id].name).join(', ');
          return '<div class="power-info" data-spell="'+p.id+'"><b>'+(n+1)+' · '+p.name+'</b> · '+p.target+
            '<p>'+p.hint+'</p><p>'+p.unlocks+'</p><span>Pairs with '+partners+'</span></div>';
        }).join('')+'</details>').join('');
      body='<p><b>One divine act each year.</b> Choose a power and a continent in either order. Tap a choice twice to cancel. Tap the year to inspect the world.</p>'+
        '<h3>Power reference</h3>'+cards+
        '<h3>Life on the shores</h3>'+
        '<p><b>Miracles.</b> Rain adds three crops for two harvests. Red crosses mark the sick. Heal cures everyone and protects the next two years. Bloom also answers a plea for medicine. Each four sick villagers cost one food per harvest.</p>'+
        '<p><b>Followers.</b> Call two pilgrims and convert up to four locals. Answering a prayer converts up to two. A prophet converts one per year. Followers work on both shores every year. Sanctify converts two and grants five extra work, or a feast at a temple.</p>'+
        Worship.sites.map(site=>'<div><b>'+site.name+'</b> · '+site.followers+' followers · '+site.work+' work. '+site.gift+'</div>').join('')+
        '<p><b>Wrath.</b> Answer prayers for love, food and population. A misused curse costs lives. Both build faith. Your first miracle shapes a tradition. Repeating it deepens love or fear.</p>'+
        '<p><b>Cult.</b> When fear exceeds love the same worshippers turn to the blood moon. Cast Cult to recruit them. Restore love to reconsecrate every shrine without losing work.</p>'+
        Worship.darkSites.map(site=>'<div><b>'+site.name+'</b> · '+site.followers+' cultists · '+site.work+' work. '+site.gift+'</div>').join('')+
        '<p><b>Chaos.</b> Release monsters or create clans. Fear makes fishers work harder. Vampires turn a mortal every third year. Zombies spread until stopped. A wild dragon eats two food a year.</p>'+
        '<p><b>Legends.</b> Bless a hero to fight the horde and tame a dragon. In their third year they quest for a relic. Heroes fall after five years of service or in battle. Rebirth keeps levels and relics. Their newest clan can shape the next body.</p>'+
        '<p><b>The sea.</b> Ships launch in year two with three faith on either shore, or by year three. The kraken wakes in year four unless summoned earlier. It eats fish and stops ships. Smite it or send a hero.</p>'+
        '<p><b>War or union.</b> War sends armies to raid each year. Unite for trade, or bless both prophets to make peace. Two united villages build a bridge. Orc smiths can do it with two hamlets. A bridge keeps even hostile armies moving.</p>'+
        '<p><b>Growth.</b> Crops, milk and fish pay for new homes. Two years of neglect send migrants across a safe route. Love leads to a Temple City. Fear builds an Iron Citadel.</p>'+
        '<p>Q W E R select a group. 1–5 select a power. Arrows choose a land. Enter advances, Z changes view and H opens this book.</p>'+
        '<p>'+(canSave?'Choices save in this browser when storage is available.':'Storage unavailable. This session will end when closed.')+'</p>';
    }
    $('story').innerHTML=body;
    $('reset').textContent='Start over';
    $('return').textContent=final?'Keep ruling':'Return';
    if(!$('journal').open)$('journal').showModal();
    $('journal').scrollTop=0;
  }
  pages.forEach((b,i)=>b.onclick=()=>journal(i));
  $('guide').onclick=()=>journal(2);
  $('chart').onclick=()=>journal(0);
  $('dispatch').onclick=()=>journal(1);
  $('close').onclick=()=>$('journal').close();
  $('return').onclick=()=>{
    if(state.phase==='end'){Isles.resume(state);save();show();}
    $('journal').close();
  };
  $('reset').onclick=()=>{
    if(state.events.length&&$('reset').textContent==='Start over'){
      $('reset').textContent='Confirm restart';return;
    }
    state=Isles.start();target=miracle=null;school=0;save();
    sea?.reset(state);$('journal').close();inspect(-1);
  };
  $('next').onclick=()=>{
    Isles.advance(state);save();sound('day');show();
    if(state.phase==='end')journal(0);
  };
  addEventListener('keydown',e=>{
    if(e.repeat||$('journal').open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='Escape'){target=miracle=null;show();}
    if(e.key==='?'||e.key==='h')$('guide').click();
    if(e.key==='z')$('zoom').click();
    if(state.phase==='choose'){
      if(/^[qwer]$/.test(e.key))deck('qwer'.indexOf(e.key));
      if(/^[1-5]$/.test(e.key))buttons.filter(b=>!b.hidden)[Number(e.key)-1]?.click();
      if(e.key.startsWith('Arrow')){
        const i=focus>=0?focus:Number(['ArrowRight','ArrowDown'].includes(e.key));
        villages[i].click();
      }
    }else if(e.key==='Enter'){e.preventDefault();$('next').click();}
  });
  show();
  if($('sea').getContext('webgl2',{alpha:true,antialias:true})||$('sea').getContext('webgl',{alpha:true,antialias:true})){
    sea=makeSea($('sea'));sea.play(state);
    document.fonts.ready.then(sea.layout);
  }else{
    document.querySelectorAll('.land').forEach(l=>{l.textContent='WebGL unavailable · text view';});
  }
  document.body.classList.add('ready');
})();

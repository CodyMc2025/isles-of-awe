'use strict';
// Small articulated models with the same palette and units as the settlements.
function createLegends({T,Batch,clay,paint,gem,scene,turn}){
  const crimson=0xee322e, gold=0xffc438, ink=0x25213b, bone=0xffedce, azure=0x319dea;
  function figure(parent,kind,index){
    const b=new Batch(), hero=kind==='hero', prophet=kind==='prophet', orc=kind==='orc';
    const coat={hero:index?azure:crimson,prophet:bone,orc:0x9e4321,vampire:0x552058,zombie:0x594785}[kind];
    const skin={hero:0xffad78,prophet:0xa85b41,orc:0x66a34f,vampire:0xead5ef,zombie:0x66dd9e}[kind];
    for(const j of [-1,1]){
      b.box(ink,j*.106,.135,0,.157,.27,.19);
      b.box(skin,j*.239,.417,.054,.129,.341,.14,0,j*.26,kind==='zombie'?-1.35:0);
    }
    b.tube(coat,0,.391,0,.26,.46,.182,7);
    b.tube(hero||prophet?gold:ink,0,.363,0,.252,.073,.236,7);
    b.box(skin,0,.796,0,.493,.482,.457);
    for(const j of [-1,1]){
      b.box(kind==='vampire'?crimson:ink,j*.117,.8,.237,.066,.095,.023);
      if(orc||kind==='vampire')b.tube(bone,j*.135,.639,.241,.041,.15,0,5);
      if(hero||prophet||kind==='vampire'){
        b.tri([0,.649,-.213],[j*.217,.61,-.164],[j*.414,.092,-.39],coat);
        b.tri([0,.649,-.213],[j*.414,.092,-.39],[0,.149,-.49],coat);
      }
    }
    const hair=hero?(index?0xdaebff:0xf75520):prophet?0x632675:ink;
    b.box(hair,0,1.017,-.048,.561,.198,.546);
    for(const j of [-1,0,1])b.add(gem,hair,j*.168,1.11,.019,.247,.385,.379,0,-j*.42);
    if(hero||orc){
      b.box(gold,.381,.585,.243,.384,.094,.134,0,-.22);
      b.box(orc?ink:0xccf8ff,.496,.994,.259,orc?.252:.102,.824,.088,0,-.27);
      b.add(gem,orc?gold:0xb4efff,.617,1.42,.257,.119,.251,.085,0,-.27);
      b.tube(gold,0,.995,0,.37,.059,.356,8);
    }
    if(prophet){
      b.box(gold,.355,.733,.132,.065,1.422,.07);
      b.add(gem,0x63ffff,.355,1.58,.132,.34,.54,.366);
      b.tube(gold,0,1.456,0,.313,.045,.291,12);
    }
    return b.mesh(parent,clay,false);
  }
  function dragon(group,rider){
    const body=new T.Group();
    group.add(body);
    body.add(rider);
    rider.position.set(0,.441,.127);
    rider.scale.setScalar(.86);
    const b=new Batch();
    b.stone(0xb92a27,0,0,0,.99,1.05,2.08);
    b.stone(0xffad37,0,-.169,.424,.75,.78,1.22);
    b.stone(crimson,0,.4,.763,.716,1.07,.821);
    b.stone(0xe8381f,0,.783,1.218,1.001,.921,1.09);
    b.box(0xc02625,0,.621,1.739,.679,.366,.733);
    b.box(0xff8a35,0,.427,1.696,.578,.129,.694,0,0,.081);
    for(const j of [-1,1]){
      b.add(gem,0xffe349,.347*j,.891,1.505,.259,.154,.284,0,-.394*j);
      b.add(gem,bone,.338*j,1.271,.947,.26,.922,.249,0,-.337*j,-.534);
      b.box(0x861939,.27*j,-.431,-.192,.253,.535,.275,0,j*.36);
      b.stone(ink,.187*j,.804,1.975,.085);
      b.tube(bone,.297*j,.47,1.877,.07,.129,.026,5);
    }
    for(let k=0;k<6;k++)b.tube(0xffae22,0,.627-k*.059,.429-k*.249,.146,.441,0,5);
    b.mesh(body,clay,false);
    const wings=[-1,1].map(j=>{
      const b=new Batch();
      const a=[0,0,0], tip=[j*2.331,.38,.88], elbow=[j*1.238,.564,1.11];
      b.tri(a,elbow,tip,0xf44024);
      const edges=[[0,.02,-.77],[.74*j,.067,-1.287],[1.09*j,.112,-.578],[1.91*j,.218,-.68],[1.83*j,.311,.052],tip];
      for(let k=0;k<edges.length-1;k++){
        b.tri(a,edges[k],edges[k+1],k%2?0xcf251f:0x961836);
        if(k%2)b.tri(a,edges[k],[edges[k][0]+.095*j,edges[k][1],edges[k][2]],0xf7671a);
      }
      const m=b.mesh(body,clay,false);m.position.set(j*.28,.21,0);return m;
    });
    const tail=Array.from({length:7},(_,k)=>{
      const b=new Batch();
      b.stone(k===6?gold:crimson,0,0,0,.582-k*.061,.621-k*.067,.61);
      return b.mesh(body,clay,false);
    });
    return (t,v,index)=>{
      body.visible=v.dragon!=='none';
      rider.visible=v.dragon==='bonded';
      if(!body.visible)return;
      const a=t*.384+index*Math.PI;
      body.position.set(4.97*Math.sin(a),3.045+.457*Math.cos(2*t),3.501*Math.cos(a)+.67);
      body.rotation.y=Math.atan2(4.97*Math.cos(a),-3.501*Math.sin(a));
      body.rotation.z=.157*Math.cos(t*.66);
      for(let k=0;k<2;k++)wings[k].rotation.z=(k===0?-1:1)*(.22+.67*Math.sin(4.3*t));
      tail.forEach((m,k)=>m.position.set(.064*k*Math.sin(t*3-k*.4),.07*k-.162,-.926-k*.289));
    };
  }
  function realm(group,i){
    const side=i?-1:1;
    const moveDragon=dragon(group,figure(group,'hero',i));
    const hero=figure(group,'hero',i), prophet=figure(group,'prophet',i);
    // A visible golden halo identifies a soul on a later life.
    const halo=new T.Mesh(new T.TorusGeometry(.384,.046,5,18),
      new T.MeshBasicMaterial({color:0xffe984}));
    halo.rotation.x=Math.PI/2;halo.position.y=1.567;hero.add(halo);
    const shrine=new Batch();
    shrine.add(gem,0x55eeff,0,1,0,.473,.935,.451);
    shrine.tube(0x7164ac,0,.39,0,.54,.66,.264,6);
    const spirit=shrine.mesh(group,paint,false);
    const people=['orc','zombie','vampire'].map(kind=>Array.from({length:4},()=>figure(group,kind,i)));
    const spire=new Batch();
    spire.tube(0x50204a,0,1,0,.704,2,.545,7);
    spire.tube(0xaa154a,0,2.637,0,.83,1.556,0,7);
    for(let j=0;j<6;j++)spire.box(0xff4890,.601*Math.sin(j*turn/6),1.468,.601*Math.cos(j*turn/6),.184,.657,.11,j*turn/6);
    const keep=spire.mesh(group,clay,false);keep.position.set(-4.71*side,.59,-1.58);
    const forge=new Batch();
    forge.box(0x74515b,0,.528,0,1.1,1.114,1.05);
    forge.box(0xff6b12,0,.39,.537,.646,.66,.05);
    forge.tube(ink,0,1.377,0,.722,.68,.226,6);
    forge.tube(0xd35727,0,1.812,0,.301,.242);
    const workshop=forge.mesh(group,clay,false);workshop.position.set(4.97*side,.585,-1.129);
    return (t,v)=>{
      moveDragon(t,v,i);
      keep.visible=v.vampires>0;workshop.visible=v.orcs>0;
      hero.visible=Saga.alive(v)&&v.dragon!=='bonded';
      halo.visible=v.hero?.life>1;prophet.visible=v.prophet>0;
      hero.position.set(side*.642,.632,2.147+.52*Math.sin(t*1.37));
      hero.rotation.y=-side*.329;
      hero.scale.setScalar(1+Math.min(v.hero?.level||0,9)*.056);
      prophet.position.set(-side*.734,.691+.063*Math.sin(3*t),2.14);
      prophet.rotation.y=side*.479;
      spirit.visible=!!v.hero?.fallen;
      spirit.position.set(side*.683,.583,2.217);
      spirit.rotation.y=t;
      people.forEach((line,k)=>line.forEach((m,n)=>{
        m.visible=n<[v.orcs*2,v.zombies,v.vampires][k];
        const a=t*(.46+n*.09)+n*1.5;
        m.position.set([4.86*side,.1,-4.77*side][k]+Math.sin(a)*1.061,
          .59+Math.abs(Math.cos(t*4+n))*.104,[.441,4.402,-.039][k]+Math.cos(a)*.524);
        m.rotation.y=Math.cos(a)*1.177;
        m.scale.setScalar(k===1?.68:.874);
      }));
    };
  }
  const seaBeast=new T.Group();scene.add(seaBeast);
  const b=new Batch();
  b.stone(0x553293,0,.648,0,2.15,2.54,1.75);
  b.stone(0x351565,0,.595,.51,1.94,1.654,1.53);
  for(const j of [-1,1]){
    b.add(gem,0x41fbff,.427*j,.882,1.172,.642,.31,.332,0,.38*j);
    b.tube(0x9a60d7,.6*j,1.633,0,.228,.788,0,5);
  }
  b.add(gem,0xff4aa2,0,1.412,.867,.319,.552,.267);
  b.mesh(seaBeast,clay,false);
  const arms=Array.from({length:8},(_,j)=>{
    const b=new Batch();
    for(let k=0;k<8;k++){
      const f=k/7, r=.491-.258*f;
      b.stone(k===7?0xc056ca:0x6734ad,.156*Math.sin(f*6),f*f*1.321,1.472*f,r,r*1.318,r);
      if(k%2)b.stone(0xf687e2,.148,f*f*1.321,1.47*f,.136);
    }
    const m=b.mesh(seaBeast,clay,false);
    const a=j*turn/8;
    m.rotation.order='YXZ';m.rotation.y=a;
    m.position.set(.684*Math.sin(a),.161,.684*Math.cos(a));return m;
  });
  // Model the crossing along local X. Its length follows both camera layouts.
  const span=new T.Group();scene.add(span);
  const deck=new Batch();
  for(let k=0;k<30;k++){
    const x=k/29-.5,h=.673+.438*Math.sin(k*Math.PI/29);
    deck.box(k%2?0xb56a39:0xc2834a,x,h,0,.034,.123,.942);
    for(const j of [-1,1]){
      deck.box(0x9e4124,x,h+.361,.432*j,.036,.092,.102);
      if(k%3===0)deck.box(gold,x,h+.167,.438*j,.011,.524,.142);
    }
    if(k%5===2)deck.box(0x80778c,x,h*.44,0,.042,h,.78);
  }
  const bridge=deck.mesh(span,clay,false);
  const squads=[0,1].map(i=>Array.from({length:3},()=>figure(span,'hero',i)));
  const barges=[0,1].map(i=>{
    const hull=new Batch(),color=i?azure:crimson;
    hull.box(ink,0,.071,0,1.959,.257,.846);
    for(const j of [-1,1]){
      hull.box(color,0,.262,.426*j,1.988,.21,.08);
      hull.box(0xac6335,j*1.056,.255,0,.329,.138,.852,0,.593*j);
    }
    hull.box(gold,0,.936,-.316,.049,1.543,.064);
    hull.tri([0,1.71,-.32],[0,.645,-.32],[i?-.816:.816,.67,-.32],color);
    return hull.mesh(span,clay,false);
  });
  function water(t,s,a,b,vertical,boat,hidden){
    span.visible=!hidden;
    seaBeast.visible=!hidden&&s.kraken>0;
    boat.visible=!hidden&&s.fleet&&!s.kraken;
    if(hidden)return;
    span.position.lerpVectors(a,b,.5);
    const [left,right]=Geography.shores;
    const length=vertical ? b.z+right.bridgeZ-a.z-left.bridgeZ : b.x+right.bridgeX-a.x-left.bridgeX;
    span.position.z+=vertical?(left.bridgeZ+right.bridgeZ)/2:.34;
    span.position.x+=vertical?7.93:(left.bridgeX+right.bridgeX)/2;
    span.rotation.y=vertical?-Math.PI/2:0;
    bridge.visible=s.bridge;bridge.scale.x=length;
    seaBeast.position.copy(span.position);
    seaBeast.position.z+=vertical?0:2.517;
    seaBeast.position.x+=vertical?1.2:0;
    seaBeast.position.y=.062+.117*Math.sin(t*2);
    seaBeast.scale.setScalar(vertical?.84:.923);
    arms.forEach((m,j)=>m.rotation.x=.19+.479*Math.sin(2.67*t+j));
    const war=s.pact==='war'&&Saga.open(s);
    barges.forEach((hull,i)=>{
      hull.visible=war&&!s.bridge;
      hull.position.x=(i?1:-1)*(1.51+.399*Math.cos(t*1.86));
      hull.position.y=.059+.081*Math.cos(t*2.4+i);
    });
    squads.forEach((team,i)=>team.forEach((m,n)=>{
      m.visible=war||(s.bridge&&s.pact==='union'&&n===0);
      if(!m.visible)return;
      const f=war?(i?-1:1)*(.114+.079*n+.075*Math.cos(t*2+n)):.46*Math.sin(t*.7+i*Math.PI);
      m.position.set(length*f, (s.bridge?.736+.438*Math.cos(f*Math.PI):.15)+.147*Math.abs(Math.sin(4*t+n)),i?.112:-.112);
      if(!s.bridge){
        m.position.x=barges[i].position.x+(n-1)*.628;
        m.position.y=.214+barges[i].position.y;
      }
      m.scale.setScalar(.653);m.rotation.y=i?.852:-.852;
    }));
    if(war&&!s.bridge)boat.visible=false;
  }
  return {realm,water};
}

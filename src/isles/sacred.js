// Landmarks sit on the road to the plaza. The congregation carries on building
// between miracles. All meshes are made once, including the two work sites.
'use strict';
function createSacred({T,Batch,clay,paint,gem,turn},group,side){
  const cream=0xfff0d2, marble=0xffe3b2, jade=0x108f86, gold=0xffb62c,
    blue=0x2957a8, night=0x26325a, oak=0x804036, glow=0x9ffcf3;
  const root=new T.Group();
  group.add(root);
  const sites=[[0,0],[side*4.97,1.43],[-side*4.97,1.43]];
  const place=(b,n,mat=clay)=>{
    const m=b.mesh(root,mat,mat===clay);
    m.position.set(sites[n][0],.588,sites[n][1]);
    m.rotation.y=-Math.sign(m.position.x)*.31;
    return m;
  };
  const pit=new Batch();
  for(let n=0;n<9;n++){
    const a=n*turn/9;
    pit.tube(0x75606a,Math.cos(a)*.36,.123,Math.sin(a)*.36,.131,.21,.104,6);
  }
  for(const j of [-1,1]){
    pit.box(oak,j*.079,.217,0,.133,.176,.768,j*.87);
    pit.add(gem,0xff7121,j*.111,.48,0,.384,.75,.41,0,-j*.21);
  }
  pit.add(gem,0xffdf6e,0,.544,.085,.32,.784,.326);
  const fire=place(pit,0);

  // Stepped limestone nave, stained glass, belfry and lapis spire.
  const church=new Batch();
  for(let n=0;n<3;n++)church.box(n===1?0xc4a68d:cream,0,.062+n*.119,0,1.94-n*.14,.129,2.32-n*.17);
  church.box(marble,0,1.008,-.071,1.434,1.33,1.667);
  church.box(cream,0,1.69,-.071,1,1,1.656,0,Math.PI/4);
  for(const j of [-1,1]){
    church.box(blue,j*.389,1.988,-.071,1.294,.14,2.048,0,-j*.866);
    church.box(gold,j*.812,1.522,-.071,.074,.109,2.07);
    church.box(0xffd169,j*.389,1.98,.95,1.3,.075,.095,0,-j*.866);
    for(const z of [-.67,-.12,.434]){
      church.box(cream,j*.74,.999,z-.186,.154,1.298,.091);
      church.box(night,j*.72,1.032,z+.075,.065,.778,.277);
      church.box(glow,j*.76,1.032,z+.075,.04,.615,.155);
      church.box(gold,j*.78,1.051,z+.075,.031,.052,.213);
    }
    church.box(night,j*.48,1.234,.79,.206,.699,.057);
    church.box(glow,j*.48,1.226,.829,.129,.531,.037);
    church.tube(cream,j*.696,.977,.79,.104,1.327,.098,6);
  }
  church.box(gold,0,2.488,-.09,.099,.105,2.044);
  church.box(cream,0,1.45,.655,.682,2.264,.719);
  church.box(oak,0,.801,1.023,.432,.9,.073);
  church.box(gold,0,.805,1.069,.034,.882,.024);
  church.add(gem,blue,0,1.739,1.021,.573,.677,.169);
  church.add(gem,glow,0,1.739,1.093,.342,.394,.129);
  church.box(night,0,2.801,.655,.574,.592,.576);
  for(const j of [-1,1])for(const k of [-1,1])
    church.box(cream,j*.268,2.819,.655+k*.262,.095,.548,.095);
  church.tube(gold,0,2.813,.976,.148,.264,.086,8);
  for(const h of [2.54,3.069])church.box(gold,0,h,.655,.78,.115,.78);
  church.tube(blue,0,3.671,.655,.664,1.141,.056,4,Math.PI/4);
  church.tube(gold,0,4.25,.655,.079,.287,.035);
  church.box(gold,0,4.521,.655,.083,.527,.099);
  church.box(gold,0,4.562,.655,.349,.078,.11);
  const chapel=place(church,1);

  // The temple has open colonnades, three flared jade roofs and a floating sun.
  const temple=new Batch();
  for(let j=0;j<3;j++){
    temple.box(j===1?gold:marble,0,.108+j*.162,0,2.235-j*.182,.178,2.123-j*.19);
  }
  temple.box(0x933142,0,1.093,-.3,1.62,1.28,.9);
  temple.box(night,0,1.114,.206,.698,1.237,.154);
  temple.add(gem,gold,0,1.085,.332,.502,.819,.196);
  for(const j of [-1,1])for(const k of [-1,1]){
    const x=j*.738,z=k*.707;
    temple.tube(cream,x,1.127,z,.122,1.345,.103,9);
    for(const h of [.576,1.657])temple.tube(gold,x,h,z,.168,.152);
    temple.tube(0xff6030,x,1.429,z+.209,.136,.343,.133);
  }
  for(let tier=0;tier<3;tier++){
    const w=1.17-.222*tier,h=1.755+tier*.728;
    temple.box(0x793d38,0,h,0,w*1.795,.199,w*1.795);
    temple.tube(gold,0,h+.168,0,w*1.49,.136,w*1.357,4,Math.PI/4);
    temple.tube(jade,0,h+.406,0,w*1.426,.417,w*.666,4,Math.PI/4);
    temple.box(tier===2?gold:0xb73833,0,h+.657,0,w,.32,w);
    for(const j of [-1,1])for(const k of [-1,1]){
      temple.tube(gold,j*w,h+.336,k*w,.097,.407,0,6);
      temple.box(jade,j*w*.902,h+.271,k*w*.902,.48,.111,.21,-k*j*.785,j*.32);
    }
  }
  temple.tube(gold,0,4.065,0,.269,.524,.033);
  const pagoda=place(temple,2);
  const sun=new Batch();
  sun.add(gem,0xfff09f,0,0,0,.536,.739,.536);
  for(let n=0;n<12;n++){
    const a=turn*n/12;
    sun.box(0xffda63,.479*Math.sin(a),.479*Math.cos(a),0,.054,n%2?.123:.257,.08,0,-a);
  }
  const crown=place(sun,2,paint);
  // The midnight cult has a horned meeting hall and a basalt ziggurat.
  const black=0x27213d, basalt=0x463258, ruby=0xca124a, fireRed=0xff3a42;
  const hall=new Batch(),spire=new Batch(),eclipse=new Batch();
  hall.tube(basalt,0,.138,0,1.27,.28,1.18,8);
  hall.tube(ruby,0,.324,0,1.22,.091,1.22,8);
  hall.tube(black,0,.994,0,1.008,1.31,.916,8);
  hall.tube(ruby,0,1.719,0,1.264,.21,1.143,8);
  hall.tube(basalt,0,2.22,0,1.194,.889,.39,8);
  hall.tube(black,0,2.989,0,.576,.946,.064,8);
  hall.add(gem,fireRed,0,3.589,0,.426,.745,.422);
  hall.box(0x160e29,0,.91,.957,.504,1.062,.17);
  hall.add(gem,0xff8362,0,1.171,1.078,.266,.479,.109);
  for(const j of [-1,1]){
    hall.box(ruby,.461*j,1.04,.916,.203,1.288,.121);
    hall.box(gold,.461*j,.471,.976,.221,.104,.119);
    hall.box(0xffe1b3,.83*j,1.998,.613,.231,1.186,.256,0,-j*.907);
    hall.box(0xffe1b3,1.281*j,2.666,.614,.198,.798,.217,0,-j*.101);
    hall.tube(0xffedbf,1.323*j,3.201,.614,.154,.416,0);
    hall.tube(black,.792*j,.736,.875,.179,.891,.126,6);
    hall.add(gem,fireRed,.792*j,1.329,.875,.26,.606,.263);
  }
  for(let n=0;n<5;n++){
    const w=2.275-.245*n;
    spire.box(n%2?black:basalt,0,.163+.32*n,0,w,.333,w);
    spire.box(ruby,0,.274+.32*n,0,w+.02,.069,w+.02);
    spire.box(0x85647a,0,.186+.32*n,w*.5,.523,.21,.335);
  }
  spire.tube(black,0,2.138,0,.762,1.147,.469,4,.786);
  spire.tube(ruby,0,2.801,0,.799,.166,.799,4,.786);
  spire.add(gem,0xffb051,0,2.182,.492,.368,.766,.279);
  for(const j of [-1,1])for(const k of [-1,1]){
    const h=k>0?2.31:3.45;
    spire.tube(black,.793*j,h/2,.76*k,.238,h,.193,5);
    spire.tube(ruby,.793*j,h,.76*k,.243,.187,.241,5);
    spire.tube(0xa8407e,.793*j,h+.688,.76*k,.236,1.229,0,5);
    spire.add(gem,0xff4177,.793*j,h+1.326,.76*k,.175,.301,.173);
  }
  for(let n=0;n<24;n++){
    const a=turn*n/24;
    eclipse.box(n%3?0xff363d:0xff9470,.727*Math.sin(a),.727*Math.cos(a),0,.199,n%3?.086:.354,.089,0,-a);
  }
  for(let n=0;n<24;n++){
    const a=turn*n/24,b=a+turn/24;
    eclipse.tri([0,0,0],[Math.sin(a)*.638,Math.cos(a)*.638,0],[Math.sin(b)*.638,Math.cos(b)*.638,0],0x120c25);
  }
  eclipse.add(gem,0xff2d6e,0,0,.094,1.13,.538,.162);
  eclipse.add(gem,0xffecae,0,0,.203,.178,.405,.084);
  const cult=place(hall,1),tower=place(spire,2),moon=place(eclipse,2,paint);
  const scaffold=new Batch();
  scaffold.box(0xd4ad89,0,.076,0,2.043,.15,1.959);
  for(const j of [-1,1]){
    for(const k of [-1,1])scaffold.box(oak,j*.898,.878,k*.79,.096,1.737,.106);
    for(const h of [.429,1.427])scaffold.box(0xb16d38,0,h,j*.791,1.92,.144,.103);
    scaffold.box(oak,0,.899,j*.79,2.054,.095,.084,0,j*.536);
    scaffold.box(gold,j*.62,1.417,.833,.288,.627,.044);
    scaffold.box(oak,j*.897,1.43,0,.124,.177,1.72);
  }
  const frame=place(scaffold,1);
  const sparks=new Batch();
  for(let k=0;k<15;k++){
    const a=turn*k/15;
    sparks.add(gem,0xffffb6,1.073*Math.sin(a),.74+k%5*.281,1.05*Math.cos(a),.091,.183,.083);
  }
  const motes=place(sparks,1,paint);
  return (v,t)=>{
    fire.visible=!v.site;
    fire.scale.y=1+.079*Math.cos(t*17);
    const dark=v.fear>v.love;
    chapel.visible=v.site>=2&&!dark;
    pagoda.visible=crown.visible=v.site>=3&&!dark;
    cult.visible=v.site>=2&&dark;
    tower.visible=moon.visible=v.site>=3&&dark;
    moon.position.y=4.624+Math.sin(t*2)*.112;
    moon.rotation.x=-.612;
    moon.rotation.y=0;
    crown.position.y=5.362+Math.sin(t*2)*.112;
    crown.rotation.z=t*.38;
    frame.visible=motes.visible=v.work>0;
    if(!frame.visible)return null;
    const dest=sites[v.site];
    frame.position.x=motes.position.x=dest[0];
    frame.rotation.y=-Math.sign(dest[0])*.31;
    frame.scale.y=.48+.74*v.work/Worship.sites[v.site].work;
    motes.rotation.y=t;
    motes.position.y=.42+.37*Math.sin(t*2);
    return dest;
  };
}

// A cloud sheds three staggered curtains of rain. The blessing uses the same
// ground coordinates as the crops, even when the player switches to a close view.
function createBlessings({T,Batch,paint,clay,gem},group,fieldX){
  const clouds=new Batch(), drops=new Batch(), glints=new Batch();
  const storm=new T.Group();
  group.add(storm);
  for(let n=0;n<14;n++){
    const x=(n%7-3)*.83, h=Math.cos(x*.55);
    clouds.stone(n<7?0x6085bc:0xb4e4ff,x,n<7?.412*h:.821*h+.235,
      Math.cos(n*2)*.425,2+n%3*.21,n<7?.895:1.106+h*.37,1.722);
  }
  const puff=clouds.mesh(storm,clay,false);
  for(let n=0;n<99;n++){
    const x=Math.sin(n*357)*2.458,z=Math.cos(n*13)*1.474;
    drops.box(n%3?0x9cffff:0xe0ffff,x,(n%17)*.093,z,.036,.247+n%5*.052,.037,0,-.193);
    glints.add(gem,0xc4ffff,x,.123*Math.sin(n),z,.101,.161,.103);
  }
  const showers=[0,1,2].map(()=>drops.mesh(storm,paint,false));
  const splash=glints.mesh(storm,paint,false);
  const heal=new Batch(),light=new Batch();
  for(let n=0;n<22;n++){
    const a=n*2.402,r=1+n%7*.46,x=r*Math.sin(a),z=r*Math.cos(a),h=.24+(n%9)*.39;
    heal.box(0x56ffb2,x,h,z,.132,.619,.089);
    heal.box(0xf2ffea,x,h,z,.451,.144,.091);
    light.add(gem,0xffe376,x,h,z,.234,.485,.198);
    light.add(gem,0xfff6c6,x,h,z,.466,.178,.188);
  }
  const mint=heal.mesh(group,paint,false),stars=light.mesh(group,paint,false);
  const shaft=new T.CylinderGeometry(1.34,.52,9,24,8,true);
  const fade=[];
  for(let j=0;j<shaft.attributes.position.count;j++){
    const k=(.5-shaft.attributes.position.getY(j)/9)**1.43;
    fade.push(k,k,k);
  }
  shaft.setAttribute('color',new T.Float32BufferAttribute(fade,3));
  const rays=new T.Mesh(shaft,new T.MeshBasicMaterial({
    vertexColors:true,
    transparent:true,opacity:.24,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  }));
  rays.position.y=4.99;
  group.add(rays);
  return (power,dt)=>{
    const casting=dt>=0&&dt<3.1;
    const heal=power==='heal',rain=power==='rain',prayer=power==='followers'||power==='sanctify'||power==='cult';
    storm.visible=casting&&rain;
    stars.visible=casting&&prayer;
    mint.visible=casting&&heal;
    rays.visible=mint.visible||stars.visible;
    if(!casting)return;
    const size=Math.max(.01,Math.min(1,dt*4,(3.1-dt)*1.93));
    if(rain){
      storm.position.set(fieldX*.78,.699,1.63);
      puff.position.set(Math.sin(dt*2)*.271,4.88,0);
      puff.scale.set(size,size,size);
      showers.forEach((m,j)=>{
        const h=((j+3-(dt*3)%3)%3)*1.522;
        m.position.set(-h*.188,h,0);
        m.scale.x=m.scale.z=size;
        m.visible=dt>.14&&dt<2.93;
      });
      splash.scale.y=.816+Math.cos(dt*27)*.642;
      splash.visible=dt>.27&&dt<2.95;
    }
    if(rays.visible){
      const m=heal?mint:stars;
      m.position.y=.61+dt*.58;
      m.rotation.y=dt*.66;
      m.scale.setScalar(size*(heal?1:1.3-.291*dt));
      rays.material.color.set(heal?0x29f69a:power==='cult'?0xff1634:0xffbc30);
      rays.material.opacity=size*(.264+Math.sin(dt*10)*.061);
      rays.scale.x=rays.scale.z=1.07+.524*Math.sin(dt*2);
    }
  };
}

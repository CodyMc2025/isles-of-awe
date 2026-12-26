'use strict';
// The display clock controls rendering only. The simulation still advances on a prayer.
function frameBudget(){
  const period=1000/60;
  let due=0,last=null,frames=0,elapsed=0,light=false;
  function pause(){
    due=frames=elapsed=0;
    last=null;
  }
  function tick(ms){
    if(ms+.75<due)return false;
    due=(ms>due+period?ms:due)+period;
    const gap=last===null?0:ms-last;
    last=ms;
    if(gap>0&&gap<500){
      elapsed+=gap;
      frames++;
      // Drop detail after a sustained slowdown. Wait longer before restoring it.
      if(frames>=(light?240:48)){
        const average=elapsed/frames;
        if(average>20.5)light=true;
        else if(average<17.2)light=false;
        frames=elapsed=0;
      }
    }
    return true;
  }
  return {tick,pause,get light(){return light;}};
}
if(typeof module!=='undefined')module.exports={frameBudget};

function makeSea(canvas) {
  const T = THREE, turn = Math.PI * 2, pitch = .68, sn = Math.sin(pitch), cs = Math.cos(pitch);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-15,15,9,-9,.1,260);
  camera.position.set(0,100*sn,100*cs);
  camera.lookAt(0,0,0);
  const renderer = new T.WebGLRenderer({ canvas, antialias:true, alpha:true });
  const sun = new T.DirectionalLight(0xffedc9, 2.35);
  sun.position.set(-13,24,9);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:1,far:65});
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.bias = -.0005;
  sun.shadow.normalBias = .026;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene.add(sun, new T.HemisphereLight(0xfffaff,0xa4a5ee,1.81));
  let seed = 457;
  function rand(){seed = (Math.imul(1664525,seed) + 1013904223)>>>0; return seed/4294967296;}
  const between = (a,b)=>a+(b-a)*rand();
  const choose = a=>a[Math.floor(rand()*a.length)];
  const clay = new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
  const paint = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const cube = new T.BoxGeometry(), rock = new T.DodecahedronGeometry(.5), gem = new T.OctahedronGeometry(.5);
  const leavesShape = new T.IcosahedronGeometry(.5);
  const shapes = new Map();
  const xyz = (x,y,z)=>new T.Vector3(x,y,z);
  // Bake local geometry into a shared mesh per island. Mobile pieces have their own pivots.
  class Batch {
    p=[]; c=[];
    add(shape,col,x,y,z,w,h,d,ry=0,rz=0,rx=0){
      const matrix = new T.Matrix4().compose(xyz(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),xyz(w,h,d));
      const pos = shape.attributes.position, idx = shape.index, rgb = new T.Color(col), v = new T.Vector3();
      for(let i=0;i<(idx?idx.count:pos.count);i++){
        v.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(matrix);
        this.p.push(v.x,v.y,v.z); this.c.push(rgb.r,rgb.g,rgb.b);
      }
    }
    tri(a,b,c,col){
      this.p.push(...a,...b,...c);
      const color = new T.Color(col).toArray();
      this.c.push(...color,...color,...color);
    }
    box(...args){ this.add(cube,...args); }
    stone(col,x,y,z,w,h=w,d=w){this.add(rock,col,x,y,z,w,h,d,rand()*turn,rand());}
    tube(col,x,y,z,r,h,top=r,n=9,ry=0){
      const ratio=top/r, key=n+','+ratio;
      if(!shapes.has(key)) shapes.set(key,new T.CylinderGeometry(ratio,1,1,n));
      this.add(shapes.get(key),col,x,y,z,r,h,r,ry);
    }
    mesh(parent,mat=clay,casts=true){
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
      g.computeVertexNormals();
      const mesh = new T.Mesh(g,mat);
      mesh.receiveShadow = mat===clay;
      mesh.castShadow = casts;
      parent.add(mesh);
      return mesh;
    }
  }
  const bark=0x754233, dark=0x422c34, sand=0xffd88a, cream=0xffedbd, gold=0xffbe33;
  const tides=createTides(T,scene);
  const material={T,Batch,clay,paint,gem,turn};
  const legends=createLegends({T,Batch,clay,paint,gem,scene,turn});
  function island(i) {
    const group = new T.Group();
    scene.add(group);
    const base = new Batch(), land = new Batch(), sea = new Batch(), foam = new Batch(), crops = new Batch();
    const grass = i ? 0x53b489 : 0x99c651;
    const shade=new Batch(), foliage=new Batch(), canopy=new Batch(), close=new Batch();
    function shadow(x,z,w){
      for(let j=0;j<2;j++)shade.tube(0x182a49,x,.592+j*.003,z,w*(1-j*.364),.001,w*(1-j*.364),10);
    }
    const coast=Geography.shores[i], outline=coast.rim, n=outline.length;
    function ring(batch,r,y,next,ny,color,jitter=0){
      const pt=(k,rad,height)=>{
        const [x,z]=outline[k%n];
        return [x*rad,height,z*rad];
      };
      for(let j=0;j<n;j++){
        const a=pt(j,r,y),b=pt(j+1,r,y),c=pt(j+1,next,ny),d=pt(j,next,ny);
        const tint=()=>new T.Color(color).multiplyScalar(between(1-jitter,1+jitter));
        batch.tri(a,b,c,tint());
        if(next)batch.tri(a,c,d,tint());
      }
    }
    ring(sea,1.169,-.08,1.089,-.07,0x3bded1,.22);
    ring(sea,1.089,-.07,.87,-.06,0x69ffde,.18);
    ring(foam,1.031,-.025,.976,-.016,0xd3ffea,.18);
    for(let j=0;j<n;j+=2){
      const a=j/n*turn,r=1.041+.061*Math.sin(j*4.17)**2;
      foam.box(0xe1fffc,outline[j][0]*r,.014,outline[j][1]*r,.078,.032,.13+.55*Math.sin(j*87)**2,-a);
    }
    ring(base,1.01,0,.92,.23,sand,.14);
    ring(base,.92,.23,.87,.29,0xdba65a,.12);
    ring(base,.87,.29,.84,.51,0x889d3a,.15);
    ring(base,.84,.51,.79,.58,grass,.09);
    ring(base,.79,.58,0,.58,grass,.038);
    sea.mesh(group,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide}),false);
    const surf=foam.mesh(group,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide}),false);
    base.mesh(group,clay,false);
    const y=.58;
    // From the world view a faceted silhouette replaces dozens of branch faces.
    function crown(x,z,h,col){
      const tip=[x,y+h,z];
      const rim=k=>[x+Math.cos(k*turn/5)*h*.33,y+h*.27,z+Math.sin(k*turn/5)*h*.33];
      for(let k=0;k<5;k++)canopy.tri(rim(k),rim(k+1),tip,col);
    }
    function pine(x,z,h){
      shadow(x,z,.31*h);
      const leaves=choose(i?[0x14655a,0x137360,0x338353]:[0x2e8345,0x528832,0x126d4c]);
      crown(x,z,h,leaves);
      foliage.tube(bark,x,y+h*.22,z,h*.067,h*.46,h*.04,6);
      for(let j=0;j<3;j++) foliage.tube(new T.Color(leaves).multiplyScalar(.81+.28*j),
        x,y+h*(.43+j*.205),z,h*(.33-j*.052),h*.5,0,7,j*.4);
    }
    function peak(x,z,w,h){
      const top=[x-.22,y+h,z-.14], foot=[], snow=[];
      for(let j=0;j<8;j++){
        const a=j*turn/8;
        const v=[x+w*Math.cos(a)*between(.86,1.04),.38,z+w*.68*Math.sin(a)];
        foot.push(v);
        const t=between(.23,.46);
        snow.push(v.map((k,n)=>top[n]+(k-top[n])*t));
      }
      for(let j=0;j<8;j++){
        const k=(j+1)%8;
        land.tri(foot[j],foot[k],top,choose([0x869599,0x879399,0x958f88,0x717985]));
        const lift=q=>[q[0],q[1]+.04,q[2]];
        if(i||h>2.85)land.tri(lift(snow[j]),lift(snow[k]),lift(top),i?0xf6fbff:0xfff0df);
      }
    }
    peak(i?1.3:-1.6,-2.52,1.48,i?3.15:2.45);
    peak(i?2.57:-2.65,-2.13,1.05,i?2:1.72);
    peak(i?.1:-.44,-2.95,1.05,i?1.87:1.46);
    for(let k=0;k<123;k++){
      const idx=Math.floor(rand()*n),r=between(.953,1.104),w=between(.13,.56);
      const x=outline[idx][0]*r,z=outline[idx][1]*r;
      if(Math.abs(x)>.5||z<0)(k%4?close:land).stone(choose([0x8c827c,0xb1a491,0x76767d]),x,.064,z,w,w*.82,w*.86);
    }
    for(let [x,z] of [[-3.55,-1.3],[-3.7,.4],[3.54,-1.1],[3.85,.28],[-2.83,2.09],[2.87,2.03],[0,-2.55],[1.86,-2.53],[-1.94,-2.5]]){
      for(let k=0;k<5;k++)pine(x+between(-.47,.47),z+between(-.42,.42),between(.65,1.81));
    }
    // The outer provinces include ridges, a guild hall, sacred woods and a dungeon.
    const side=i?-1:1;
    for(const [x,z,w,h] of [[-4.47,-3.03,1.53,2.54],[-3.11,-4.31,1.57,2.71],
      [-1.38,-4.34,1.83,3.77],[.05,-5.02,1.51,2.77],[2.211,-4.32,1.67,2.54],[4.1,-3.03,1.39,2.17]]){
      peak(side*x,z,w,h*(i?1:.89));
    }
    function sacredTree(x,z,h){
      shadow(x,z,.43*h);
      foliage.tube(bark,x,.58+h*.33,z,.109,h*.688,.068,6);
      const palettes=i?[0x2795b0,0x62d3d6,0x96f7e7]:[0xd84978,0xff8199,0xffc1bc];
      canopy.add(gem,bark,x,y+h*.21,z,.185,h*.63,.16);
      canopy.add(leavesShape,palettes[0],x,y+h*.62,z,h*.88,h*.77,h*.84);
      canopy.add(leavesShape,palettes[1],x-.13,y+h*.83,z,h*.715,h*.57,h*.69);
      for(let k=0;k<3;k++){
        const size=(.78-k*.095)*h;
        foliage.stone(palettes[k],x+.204*Math.sin(4*k),.58+h*(.537+.142*k),z,size,size*.738,size*.88);
      }
    }
    for(let [u,z] of [[-5.85,-.04],[5.87,-.707],[-6.01,2.779],[6.01,2.779],[-2.72,-3.45],
      [1.38,-4.11],[-.45,-4.235],[4.91,-2.37],[-2.16,4.867]]){
      for(let k=0;k<6;k++){
        const x=side*(u+between(-.55,.55)),f=z+between(-.53,.53);
        if(k<2)sacredTree(x,f,between(1.36,2.428));
        else pine(x,f,between(1.05,2.276));
      }
    }
    for(const sign of [-1,1]){
      for(let j=0;j<14;j++){
        const x=sign*(4.08+.103*j),z=2.816+.285*Math.sin(j);
        close.stone(i?0x329e75:0x649b38,x,.709,z,.267,.264,.3);
        close.stone(j%3===0?0xffba4c:0xfff1cd,x,.846,z,.147);
      }
      shadow(2.6*sign,-.58,.74);
      shadow(1.08*sign,-1.43,.698);
    }
    // The outer ridge drops in basalt steps to a spring and a river mouth.
    const stone=i?[0x375575,0x597695,0x8c9eb5]:[0x865149,0xbb7560,0xe5af74];
    for(let j=0;j<11;j++){
      const x=side*(-8.31+j*.55),z=-3.51-.46*Math.sin(j*.66);
      const h=1.38+1.3*Math.sin(j*.37+.38)+.53*Math.cos(j*1.32);
      const col=stone[j%2];
      land.tube(col,x,h/2+.46,z,.899,h,.706,6);
      land.tube(stone[2],x,h+.441,z,.74,.188,.723,6);
      land.tube(i?0xabdfd8:0x9ebd48,x,h+.576,z,.739,.123,.68,6);
      if(j%2===0)land.tube(i?0x185266:0x427339,x,h+1.05,z,.35,.91,0,6);
    }
    // A broad ribbon of water connects the spring to the tidal inlet.
    const falls=new Batch();
    const spring=-side*7.45;
    const stream=[[spring,-3.44,1.03],[spring,-1.92,.91],[-side*7.97,-.87,1.42],
      [-side*7.41,.39,1.02],[-side*7.75,1.91,1.17]];
    // Follow the sand terraces down to sea level to avoid disappearing under the bank.
    const mouth=[[.84,.55],[.87,.33],[.92,.268],[1.01,.041],[1.05,.011]];
    for(let j=1;j<stream.length+mouth.length;j++){
      const segment=(n,k)=>{
        if(n<stream.length){
          const [x,z,w]=stream[n];
          return [x+side*k*w*.5,.608,z];
        }
        const [scale,level]=mouth[n-stream.length];
        const z=4.18+k*.653;
        return [coast.edge(0,z,-side)*scale,level,z*scale];
      };
      for(const [lo,hi,color] of [[-1,-.74,0xacf5ec],[-.74,.76,0x32c8cb],[.76,1,0x92f4f6]]){
        const a=segment(j-1,lo),b=segment(j-1,hi),c=segment(j,hi),d=segment(j,lo);
        land.tri(a,b,c,color);land.tri(a,c,d,color);
      }
    }
    // A timber footpath crosses the stream below the falls.
    for(let k=-4;k<=4;k++){
      land.box(k%2?0xb56532:0xe09347,-side*7.53+k*.196,.79-.008*k*k,.31,.179,.096,.57,0,-.078*k);
    }
    for(const u of [-1,1]){
      land.box(bark,-side*7.53,.965,.31+u*.252,1.76,.074,.078);
      for(const j of [-1,0,1])land.box(bark,-side*7.53+j*.778,.861,.31+u*.252,.075,.426,.075);
    }
    for(let k=0;k<19;k++){
      const z=-1.93+k*.291;
      const u=k%2?-1:1, x=-side*(7.71+.311*Math.sin(z*2.3)+u*.72);
      const size=.26+Math.sin(k*3.842)**2*.32;
      if(Math.abs(z-.31)>.36)land.add(gem,stone[k%3],x,z>2.2?.46:.624,z,size,.63*size,size,k);
    }
    for(let k=0;k<15;k++){
      const z=3.61+k*.081;
      const u=coast.edge(0,z,-side)+side*(.211*Math.sin(k*1.92)-.08);
      land.add(gem,k%4?0xacf9f9:0x72b6bf,u,.085,z,.42,.221,.254,k);
    }
    for(let j=-2;j<=2;j++){
      const x=spring+j*.173,h=2.69-.13*Math.abs(j);
      falls.box(j%2?0x62e2fa:0xb2ffff,x,.64+h/2,-2.755,.19,h,.16,0,0,-.107);
      falls.stone(0xeafffc,x,.717,-2.489,.363,.306,.439);
    }
    const cascade=falls.mesh(group,paint,false);
    for(const [u,z,r] of [[-6,-5.91,1.04],[-3.5,-6.55,.95],[.43,-6.33,.93],
      [3.54,-5.38,.86],[6.37,-3.21,.89],[7.21,-1.86,.8],[7.46,1.96,.92],[-6.54,1.15,.52]]){
      for(let k=0;k<9;k++){
        const a=k*2.4, d=r*Math.sqrt(k/8);
        const x=side*(u+Math.cos(a)*d), f=z+Math.sin(a)*d;
        if((k+Math.round(u))%6===1)sacredTree(x,f,between(1.51,2.27));
        else pine(x,f,between(.94,2.12));
      }
    }
    // The riverbanks have different silhouettes in the two climates.
    if(i){
      for(const [x,z,h] of [[8.79,-1.12,1.89],[8.94,-.5,1.42],[8.86,1.12,1.27],[8.61,1.72,.92]])pine(x,z,h);
    }else{
      sacredTree(-8.73,1.33,1.64);
      pine(-8.52,-1.87,.927);
    }
    const trees=foliage.mesh(group), silhouettes=canopy.mesh(group);
    const shadeMesh=shade.mesh(group,new T.MeshBasicMaterial({vertexColors:true,opacity:.107,transparent:true,depthWrite:false}),false);
    // A violet gate in the stone is the guild's first expedition.
    for(const j of [-1,1]){
      land.stone(0x726386,side*4.925+j*.511,.967,-3.097,.79,1.81,1.386);
      land.tube(0x38334f,side*4.925+j*.501,1.343,-2.414,.138,1.793,.104,6);
      land.add(gem,0xe0abff,side*4.925+j*.501,2.354,-2.414,.24,.491,.251);
    }
    land.stone(0x524270,side*4.925,1.985,-2.97,1.82,.772,1.41);
    land.box(0x5629ad,side*4.925,1.189,-2.505,.961,1.24,.165);
    land.add(gem,0xeaa2ff,side*4.925,1.331,-2.394,.475,1.036,.273);
    for(let k=0;k<210;k++){
      const a=rand()*turn,r=between(4.44,6.113);
      const x=Math.cos(a)*r,z=Math.sin(a)*r*.911;
      if(Math.abs(x)<.47||Math.abs(z)<.49||z>3.81)continue;
      if(k%6===0)close.stone(i?0x95ffff:0xffe6ab,x,.706,z,.145);
      else close.tube(i?0x248555:0x81a73c,x,.703,z,.117,.225,0,4);
    }
    // Roads to the altar, orchard and quay.
    for(const [x,z] of [[0,coast.pier*.86],[-2.68,-.72],[2.59,-.94],[4.664,3.468],[-4.714,3.391],[coast.bridgeX,.34],[-side*5.6,.24]]){
      const l=Math.hypot(x,z);
      land.box(0xe7bc69,x/2,.586+rand()*.006,z/2,.38,.004,l,Math.atan2(x,z));
    }
    const upgrades=new Batch(), town=new Batch(), farm=new Batch(), lodge=new Batch();
    for(let k=0;k<14;k++){
      upgrades.box(k%2?0xb97841:0xd98d4b,0,.36,coast.pier*.78+k*.224,.974,.105,.216);
      if(k%3===0) for(const side of [-1,1])upgrades.tube(bark,side*.39,.29,coast.pier*.78+k*.224,.049,.57);
    }
    land.tube(0xe2b460,0,.603,0,1.1,.033,1.04,16);
    for(let k=0;k<12;k++){
      let a=k*turn/12;
      land.box(0xffdb8f,.72*Math.sin(a),.641,.72*Math.cos(a),.34,.07,.23,a);
    }
    // Houses face the village square. The frame and the gables use the same local rotation.
    function house(batch,x,z,a,size,tone){
      function piece(col,u,v,w,l,h,d,roll=0){
        batch.box(col,x+(u*Math.cos(a)+w*Math.sin(a))*size,y+v*size,z+(w*Math.cos(a)-u*Math.sin(a))*size,
          l*size,h*size,d*size,a,roll);
      }
      piece(cream,0,.4,0,1.07,.8,.94);
      piece(0xf2c784,0,.79,0,.65,.65,.91,.785);
      piece(bark,0,.075,0,1.13,.14,.99);
      for(const s of [-1,1]){
        piece(tone,.31*s,.989,0,.84,.14,1.25,-.638*s);
        piece(dark,.33*s,.91,.6,.84,.08,.09,-.638*s);
        piece(bark,.46*s,.42,.48,.079,.81,.06);
        piece(0x442f34,-.31*s,.49,.484,.186,.26,.04);
        piece(0xffc74f,-.31*s,.5,.509,.117,.173,.024);
        piece(dark,.54*s,.48,0,.035,.24,.35);
        piece(0xffca62,.56*s,.49,0,.025,.17,.28);
      }
      piece(bark,0,.309,.493,.278,.61,.054);
      piece(0x9e573e,.314,1.24,-.247,.179,.64,.19);
      piece(dark,.314,1.55,-.247,.23,.09,.24);
      piece(0xffb835,0,1.264,0,.107,.114,1.29);
      piece(0xf9d695,0,.687,.513,1.16,.068,.069);
    }
    const tile=i?0x2a708c:0xca3924;
    house(upgrades,-2.6,-.56,.57,1.05,tile);
    house(town,-1.22,-1.46,.29,.88,i?0x344d80:0xea5924);
    house(town,1.32,-1.24,-.29,1.08,tile);
    house(upgrades,2.67,-.47,-.64,.81,i?0x445d86:0xdb6327);
    house(town,i?-1.97:2.1,1.24,i?.65:-.43,.85,tile);
    house(upgrades,3.314*side,3.583,-side*.398,1.047,i?0x4483b1:0xd65226);
    house(town,-3.272*side,3.518,side*.451,1.003,tile);
    house(town,2.161*side,4.43,-side*.654,.84,tile);
    for(const j of [-1,1]){
      const xx=side*3.303+j*.854;
      upgrades.tube(bark,xx,1.506,3.68,.041,1.889);
      upgrades.box(j===1?0xe25825:0xffdb55,xx+.172,2.14,3.68,.351,.56,.063);
    }
    // Woven roundhouses give way to timber and then stone.
    function hut(batch,x,z,a){
      const straw=i?0xbd7539:0xe4882c;
      batch.tube(0xe8b270,x,.963,z,.538,.76,.506,10);
      for(let j=0;j<10;j++){
        const angle=a+j*turn/10;
        batch.tube(bark,x+.515*Math.sin(angle),.987,z+.515*Math.cos(angle),.033,.79,.029,5);
      }
      batch.tube(straw,x,1.721,z,.783,.918,.067,10,a);
      batch.tube(0xf2bd54,x,1.893,z,.561,.618,.058,10,a);
      batch.tube(bark,x,2.18,z,.112,.118);
      batch.tube(tile,x,1.397,z,.707,.079,.63,10,a);
      batch.box(dark,x+.53*Math.sin(a),.865,z+.53*Math.cos(a),.338,.592,.087,a);
      batch.box(0xd7542f,x+.58*Math.sin(a),1.184,z+.58*Math.cos(a),.41,.065,.11,a);
    }
    hut(farm,-2.55,-.64,.49);
    hut(farm,2.58,-.68,-.54);
    hut(lodge,-1.13,-1.49,.21);
    hut(lodge,1.02,-1.48,-.24);
    // A second community shares the shore's settlers, prayers and building age.
    // Low thatch is replaced by glazed roof tiles as the main town grows.
    const marketX=-side*4.54,marketZ=5.53;
    function path(x,z,u,w){
      land.box(0xeab962,(x+u)/2,.596,(z+w)/2,.31,.008,Math.hypot(u-x,w-z),Math.atan2(u-x,w-z));
    }
    path(0,6.07,marketX,marketZ);
    path(marketX,marketZ,-side*4.6,3.31);
    path(0,4.7,side*5.66,3.81);
    land.tube(0xeac47a,marketX,.598,marketZ,.72,.021,.72,10);
    for(const [n,[x,z,a]] of coast.cottages.entries()){
      lodge.tube(0xffd79d,x,.867,z,.46,.55,.44,8);
      lodge.tube(i?0xb14f3e:0xffa426,x,1.414,z,.635,.667,.085,8,a);
      lodge.tube(cream,x,1.718,z,.205,.14,.113,7);
      lodge.box(dark,x+.425*Math.sin(a),.799,z+.425*Math.cos(a),.209,.42,.075,a);
      house(town,x,z,a,n%2?.78:.87,n%2?tile:(i?0x4095a2:0xf07622));
    }
    // A striped fish stall, crates and two landing flags make the quay easy to spot.
    for(const j of [-1,1]){
      land.tube(bark,marketX+j*.4,1.059,marketZ,.039,.97,.039,5);
      land.box(0xb27543,marketX+j*.26,.744,marketZ,.49,.313,.433);
    }
    for(let j=-2;j<=2;j++)land.box(j%2?cream:(i?0x1f8eab:0xe74232),
      marketX+j*.215,1.469,marketZ,.216,.099,.685,0,0,.16);
    for(const j of [-1,1]){
      land.tube(bark,j*.463,1.382,coast.pier*.79,.045,1.69,.031,5);
      land.box(i?0x197ba1:0xed5037,j*.463+.211,2.009,coast.pier*.79,.424,.34,.064);
    }
    // A windmill on the grain island, a watch beacon over the sheep.
    const tx=i?-2.82:2.62, tz=-1.89;
    town.tube(cream,tx,y+1.055,tz,.603,2.1,.4,10);
    for (const h of [.14,1.34,2])town.tube(i?tile:bark,tx,y+h,tz,.655-h*.1,.164);
    town.tube(i?0xffbb48:tile,tx,y+2.48,tz,.69,.9,0,10);
    if(i)town.tube(0xff7229,tx,y+1.82,tz,.49,.38);
    const huts=farm.mesh(group), longhouses=lodge.mesh(group);
    const hamlet=upgrades.mesh(group), village=town.mesh(group);
    const cities=[false,true].map(fear=>{
      const b=new Batch(), stone=fear?0x4d435c:0xffe4ac;
      const accent=fear?0xc82133:0xffb611,roof=fear?0x29223c:0x169691;
      for(const sign of [-1,1]){
        const x=sign*3.28;
        b.tube(stone,x,1.336,.79,.414,1.67,.388,8);
        b.tube(accent,x,2.17,.79,.49,.159);
        b.tube(roof,x,2.695,.79,.53,1,0,8);
        b.tube(dark,x,3.365,.79,.027,.54);
        b.box(accent,x+.235,3.47,.79,.457,.246,.067);
        b.box(accent,x,1.75,1.193,.172,.455,.036);
        for(let j=0;j<6;j++){
          const u=sign*(3.18-j*.405),z=1.45+j*.31;
          b.box(stone,u,.89,z,.56,.71,.344,sign*.653);
          b.box(roof,u,1.316,z,.29,.189,.344,sign*.653);
        }
      }
      for(let j=0;j<3;j++)b.box(stone,0,.78+j*.29,-1.67,1.95-j*.15,.3,1.63-j*.127);
      for(const x of [-.64,-.218,.218,.64]){
        b.tube(stone,x,2.159,-1.13,.128,1.641,.124,8);
        b.tube(accent,x,2.92,-1.13,.16,.236);
      }
      b.box(roof,0,2.24,-1.68,1.38,1.51,.531);
      b.box(accent,0,3.072,-1.671,1.997,.173,1.79);
      b.tube(roof,0,3.606,-1.671,1.449,1.062,.06,4,Math.PI/4);
      b.add(gem,accent,0,4.274,-1.671,.45,.8,.47);
      return b.mesh(group);
    });
    // A hollow log canoe and line fisher work the shallows.
    const skiff=new Batch();
    skiff.box(bark,0,.102,0,1.34,.192,.38);
    for(const n of [-1,1]){
      skiff.box(0xab5f34,0,.233,n*.181,1.41,.142,.069);
      skiff.box(0xcd8047,n*.76,.227,0,.336,.127,.38,0,n*.54);
    }
    skiff.tube(tile,0,.425,0,.161,.384,.106);
    skiff.stone(0xda916b,0,.736,0,.295);
    skiff.tube(gold,0,.863,0,.242,.16,.048);
    skiff.box(bark,.412,.751,0,.028,1.13,.028,0,-.907);
    skiff.box(cream,.86,.624,0,.017,1.019,.017);
    const canoe=skiff.mesh(group,clay,false);
    canoe.position.set(coast.fishing[0],.02,coast.fishing[1]);
    canoe.rotation.y=-side*.32;
    const catchFish=new Batch();
    catchFish.add(gem,0x87e4f8,0,0,0,.397,.166,.125);
    catchFish.tri([-.137,0,0],[-.27,.119,0],[-.27,-.121,0],0x35add2);
    const fish=catchFish.mesh(group,paint,false);
    const rotor=new Batch();
    if(!i){
      for(let k=0;k<4;k++){
        const a=k*turn/4;
        rotor.box(bark,-.67*Math.sin(a),.67*Math.cos(a),0,.055,1.41,.08,0,a);
        rotor.box(0xfff4dc,-.887*Math.sin(a)+.123*Math.cos(a),.887*Math.cos(a)+.123*Math.sin(a),.015,.2,1,.05,0,a);
      }
      rotor.stone(gold,0,0,.057,.29);
    }else{
      rotor.add(gem,0xffce44,0,0,0,.38,.77,.38);
    }
    const spin=rotor.mesh(group,clay,false);
    spin.position.set(tx,y+(i?3.22:1.86),tz+(i?0:.62));
    const fieldX=i?1.76:-1.66;
    for(let k=0;k<5;k++){
      const x=fieldX-.68+k*.34;
      land.box(0x97542c,x,.6,1.63,.32,.05,1.57);
      for (let j=0;j<7;j++){
        const z=1.03+j*.19;
        crops.box(choose([0xffb627,0xffda4e,0xffea70]),x+between(-.04,.04),.82,z,.2,between(.28,.55),.13);
      }
    }
    // The two outlying plots share the central harvest's drought and rain response.
    for(const [plot,[x,z]] of coast.fields.entries()){
      land.box(0x97542c,x,.604,z,1.58,.049,1.36);
      for(let row=-2;row<=2;row++){
        const col=plot?[0x8cbe39,0xb4df55]:[0xffb32b,0xffda56];
        crops.box(col[(row+2)%2],x+row*.303,.782,z,.231,.325,1.26);
        for(let k=-2;k<=2;k++)crops.add(gem,plot?0xf76a22:0xfff69f,x+row*.303,.923,z+k*.248,.215,.272,.234);
      }
      for(const end of [-1,1]){
        land.box(bark,x,.777,z+end*.68,1.62,.081,.071);
        for(const j of [-1,1])land.box(bark,x+.76*j,.755,z+end*.68,.064,.41,.067);
      }
    }
    const details=close.mesh(group,clay,false);
    const grain=crops.mesh(group,clay,false);
    for(const side of [-1,1]){
      for(let k=0;k<5;k++)land.box(bark,fieldX+side*.9,.808,.9+k*.37,.064,.46,.075);
      land.box(0xc68036,fieldX+side*.9,.891,1.63,.07,.113,1.56);
    }
    for(let k=0;k<159;k++){
      let x=between(-4,4),z=between(-3.2,3.51);
      if(Math.hypot(x,z*1.15)>3.96||Math.abs(x)<.32||Math.hypot(x,z)<1.15)continue;
      if(k%4===0)close.stone(choose([0xfff7aa,0xff7950,0xfff2e0]),x,.704,z,.108);
      else close.tube(choose([0x74a436,0x598f32,0x95b836]),x,.687,z,.072,.213,0,4);
    }
    const flock=new Batch(), frogs=[];
    for(let n=0;n<3;n++){
      const x=(i?-1.16:1.13)+between(-.17,.17),z=1.98+n*.409;
      const frog=new Batch();
      frog.stone(0x6dd623,0,.19,0,.412,.287,.437);
      for(const s of [-1,1]){
        frog.stone(cream,s*.118,.321,.117,.145);
        frog.stone(dark,s*.118,.334,.169,.084);
        frog.stone(0x599d15,s*.195,.107,-.05,.129,.155,.35);
      }
      const m=frog.mesh(group,clay,false);
      m.position.set(x,y,z);frogs.push(m);
      flock.stone(0xfff4d9,x,.875,z,.42,.39,.54);
      flock.stone(dark,x+.179,.9,z+.135,.2);
      for(const q of [-1,1])flock.box(dark,x+q*.11,.719,z,.072,.232,.12);
    }
    const sheep=flock.mesh(group,clay,false);
    land.mesh(group);
    // Statues remember the two religions even on the same day.
    const altars=[0xf5dfac,0xffbd29,0x932646].map((col,k)=>{
      const b = new Batch();
      b.tube(0x615369,0,.743,0,.5,.19,.434);
      b.tube(col,0,1.034,0,.341,.51,.29,6);
      b.tube(gold,0,1.341,0,.39,.12);
      if(k===2)for(const side of [-1,1]){
        b.tube(0x331b39,.369*side,1.68,0,.192,.94,0,6);
        b.tube(0xc51250,.369*side,1.554,0,.134,.126,.095,6);
        b.box(0x481431,.552*side,1.75,0,.129,.689,.154,0,-side*.493);
      }
      if(k===1)for(let j=0;j<8;j++){
        let a=turn*j/8;
        b.box(col,Math.sin(a)*.551,1.92+Math.cos(a)*.551,0,.081,.31,.127,0,-a);
      }
      b.add(gem,k===2?0xff503a:0xffda52,0,k?1.89:1.78,0,.55,.77,.55);
      const m=b.mesh(group,clay,false); m.visible=k===0; return m;
    });
    const shrine=createSacred(material,group,side);
    const bless=createBlessings(material,group,fieldX);
    const sign=new Batch();
    for(const k of [0,1]){
      sign.box(k?0xff3857:0xfff7de,0,0,k*.061,k?.166:.24,k?.537:.63,.076);
      sign.box(k?0xff3857:0xfff7de,0,0,k*.061,k?.537:.63,k?.166:.24,.076);
    }
    const band=new Batch();
    band.tube(0xfff2a5,0,.261,0,.139,.065,.125,7);
    band.add(gem,0xffdf5c,0,.731,0,.135,.228,.143);
    const blood=new Batch();
    blood.tube(0xbd1344,0,.264,0,.141,.115,.126,7);
    blood.add(gem,0xff1445,0,.736,0,.155,.249,.174);
    const people=[];
    for(let n=0;n<18;n++){
      const b = new Batch();
      b.tube(choose([0xdb4223,0x1892a0,0x683ca7,0xff9731,0xeb2852]),0,.179,0,.125,.266,.083,6);
      b.box(choose([0x8c4633,0xd78150,0xfec08f]),0,.365,0,.196,.201,.197);
      b.box(dark,0,.463,-.019,.214,.103,.222);
      if(n%3===0)b.tube(0xffd050,0,.492,0,.194,.13,.058);
      const m=b.mesh(group,clay,false);
      const badge=sign.mesh(group,paint,false);
      badge.rotation.x=-pitch;
      const halo=band.mesh(m,paint,false),hood=blood.mesh(m,paint,false);
      people.push({m,badge,halo,hood,angle:n*2.4,dist:between(1.01,1.62),speed:between(.49,1.03)});
    }
    function animal(boar){
      const b=new Batch(), fur=boar?0x794331:0x505262;
      b.box(fur,0,.274,0,.35,.344,.737);
      b.box(fur,0,.474,.312,.399,.352,.365);
      b.box(dark,0,.443,.56,.218,.143,.189);
      b.box(fur,0,.347,-.46,.082,.102,.314,0,0,.56);
      for(const j of [-1,1]){
        b.box(dark,.121*j,.147,0,.071,.295,.093);
        b.tube(dark,.128*j,.684,.276,.091,.235,0,4);
        b.box(gold,.099*j,.545,.498,.062,.05,.044);
        if(boar)b.tube(cream,.134*j,.477,.549,.058,.166,0,4);
      }
      return b.mesh(group,clay,false);
    }
    const animals = [animal(false),animal(true)];
    const flame = new Batch();
    for(let j=0;j<7;j++)flame.add(gem,j%2?0xff4123:0xffb415,between(-.3,.3),between(.1,.44),0,.44,between(.64,1.42),.41);
    const blaze=flame.mesh(group,paint,false);
    blaze.position.set(tx,2.54,tz+.29);
    // Drifting whorls, sparks, and a lightning fork share no external textures.
    const fx = new T.Group(); group.add(fx);
    const pulses=[];
    const bits=Array.from({length:5},(_,k)=>{
      const b=new Batch(),col=[0x98edff,0xffec6f,0xfff2aa,0xff742e,0xe76fff][k];
      for(let j=0;j<100;j++){
        const a=rand()*turn,r=between(.2,3.3),h=between(0,4);
        b.add(k===0?cube:gem,col,Math.cos(a)*r,h,Math.sin(a)*r,k?.124:.031,k?.18:.456,k?.118:.04,0,k?rand():-.24);
      }
      return b.mesh(fx,paint,false);
    });
    const bolt = new Batch();
    let bottom=[0,1.4,0];
    for(let k=1;k<=13;k++){
      const next=[between(-.69,.69),1.4+k*.63,0];
      const pt=([x,y,z],n)=>[x+n,y,z];
      bolt.tri(pt(bottom,-.07),pt(bottom,.07),pt(next,.084),0xffffff);
      bolt.tri(pt(bottom,-.07),pt(next,-.084),pt(next,.084),0xffed91);
      bottom=next;
    }
    const thunder=bolt.mesh(fx,paint,false);
    for(let j=0;j<2;j++){
      const mesh=new T.Mesh(new T.RingGeometry(.942,1,48),
        new T.MeshBasicMaterial({color:gold,transparent:true,depthWrite:false,side:T.DoubleSide}));
      mesh.rotation.x=-Math.PI/2;mesh.position.y=.827;fx.add(mesh);pulses.push(mesh);
    }
    fx.visible=false;
    let start=-9, kind=0, happy=false, lastSpell='';
    function miracle(id,saved,time){
      lastSpell=id;
      kind=['rain','bloom','smite','flame','hex'].indexOf(id);
      if(kind<0)kind=({plague:4,cult:3,hero:1,prophet:1,rebirth:1,war:3,union:1,orc:1,dragon:3,zombie:4,vampire:4,kraken:0})[id]??1;
      start=time;happy=saved||['heal','followers','sanctify','rain'].includes(id);
      pulses.forEach(m=>m.material.color.set([0xafffff,id==='heal'?0x65ffba:0xffde73,0xffe398,0xff6230,0xe786ff][kind]));
    }
    const animateLegend=legends.realm(group,i);
    let silhouette;
    function animate(t,v,phase,event,year){
      animateLegend(t,v);
      const building=shrine(v,t);
      const landmark=v.age+(v.fear>v.love?4:0)+v.site*8+v.work*32;
      if(silhouette!==landmark){
        huts.visible=v.age===0;longhouses.visible=v.age<2;
        hamlet.visible=v.age>=1;
        spin.visible=village.visible=v.age>=2;
        cities.forEach((m,k)=>m.visible=v.age===3 && Number(v.fear>v.love)===k);
        renderer.shadowMap.needsUpdate=true;
        silhouette=landmark;
      }
      const croaking=phase!=='choose'&&event?.i===i&&event.power==='hex';
      sheep.visible=!croaking||event?.saved;
      frogs.forEach((m,n)=>{
        m.visible=croaking;
        m.position.y=y+.481*Math.abs(Math.sin(t*4+n));
        m.position.x=(i?-1.16:1.16)*(event?.saved?-1:1)+Math.sin(t*2+n)*.227;
      });
      canoe.position.y=.075+.046*Math.sin(2*t+i);
      canoe.rotation.z=.056*Math.cos(2*t+i);
      const wave=t*2.3+i*1.9;
      fish.position.set(canoe.position.x+.79+.277*Math.cos(wave),.07+.637*Math.sin(wave),canoe.position.z+.26);
      fish.rotation.z=-Math.cos(wave);
      fish.visible=fish.position.y>.055;
      const dt=phase==='witness'&&event.i===i?t-start:10;
      bless(lastSpell,dt);
      const live=phase==='choose'||(event && event.i!==i);
      altars.forEach((m,k)=>m.visible=!!v.site&&k===(v.love===v.fear?0:v.love>v.fear?1:2));
      animals.forEach((m,k)=>{
        m.visible=live&&v.prayer===(k?6:1);
        m.position.set((i?-2.05:2.05)+.2*Math.cos(t*1.5),.601,2.477+.29*Math.sin(t*1.5));
        m.rotation.y=i?1.14:-1.14;
      });
      blaze.visible=(v.prayer===4&&live)||(phase==='witness'&&event.i===i&&event.power==='flame');
      if(v.age<2)blaze.position.set(2.55,1.765,-.53);
      else blaze.position.set(tx,2.54,tz+.29);
      blaze.scale.y=1+Math.sin(t*14)*.149;
      grain.visible = true;
      const grown=v.rainUntil>=year||(!live&&(event?.power==='rain'||event?.power==='bloom'));
      grain.scale.y=grown?1.39:(v.prayer===0||v.prayer===9)?.72:1;
      grain.position.y=.61*(1-grain.scale.y);
      const ripple=Math.sin(t*5.5+i);
      cascade.scale.y=1+.029*ripple;
      cascade.position.y=.65*(1-cascade.scale.y);
      surf.scale.setScalar(1+Math.sin(t*1.78)*.012);
      if(!i)spin.rotation.z=t*.56;else spin.rotation.y=t*1.34;
      people.forEach(({m,badge,halo,hood,angle,dist,speed},n)=>{
        m.visible=n<v.people;
        const faithful=n<v.followers;
        const ill=n<v.sick;
        halo.visible=faithful&&!ill&&v.love>=v.fear;
        hood.visible=faithful&&!ill&&v.love<v.fear;
        const a=angle+Math.sin(t*.37*speed+angle*7)*.97;
        const r=dist+(dt<2&&!happy?.69:0);
        m.position.set(Math.sin(a)*r,.625+Math.abs(Math.sin(t*(dt<2?9:5)*speed))*(dt<2&&happy?.38:.066),Math.cos(a)*r*.65+.346);
        if(n%4===0)m.position.set(.38*Math.sin(a),m.position.y,3.822+Math.cos(a)*2.366);
        if(n%4===1)m.position.set(i?-3.2:3.2,m.position.y,3.007+Math.sin(a)*.739);
        if(n===7||n===11||n===15){
          m.position.x=marketX+Math.cos(a)*.77;
          m.position.z=marketZ+.58+Math.sin(a)*.27;
        }
        if(n===6||n===10)m.position.set(side*(2.6+Math.cos(a)*1.1),m.position.y,4.441+.22*Math.sin(a));
        if(ill){
          m.position.set((n%3-1)*.738+.106*Math.sin(a),.634,3.486+.519*Math.floor(n/3));
        }else if(building&&faithful&&n<6){
          const [x,z]=building;
          m.position.set(x+(n%3-1)*.62+.131*Math.sin(t*2+n),.628+.09*Math.abs(Math.cos(t*6+n)),z+1.066+n%2*.383);
        }else if(faithful&&dt<3&&(lastSpell==='followers'||lastSpell==='cult')){
          const r=1.083+Math.max(0,2.04-dt)*.934;
          m.position.x=Math.sin(angle)*r;
          m.position.z=Math.cos(angle)*r;
        }
        m.rotation.y=a+Math.PI;
        badge.visible=ill&&m.visible;
        if(ill)badge.position.set(m.position.x,1.637+.072*Math.sin(t*3+n),m.position.z);
      });
      fx.visible=dt>=0&&dt<2.55;
      if(fx.visible){
        thunder.visible=kind===2&&(dt<.39||(dt>.52&&dt<.78));
        bits.forEach((mesh,k)=>{
          mesh.visible=k===kind&&!['rain','heal','followers','sanctify'].includes(lastSpell);
          mesh.position.y=k===0?4-dt*3.66:dt*1.55;
          mesh.scale.setScalar(Math.min(1,(2.55-dt)*2.6));
          mesh.rotation.y=dt*.675;
        });
        pulses.forEach((m,j)=>{
          const a=(dt-j*.43)/1.69;
          m.visible=a>0&&a<1;
          m.scale.setScalar(Math.max(.1,a*5.41));m.material.opacity=.98-a;
        });
      }
    }
    function detail(high){
      trees.visible=shadeMesh.visible=details.visible=high;
      silhouettes.visible=!high;
    }
    return {group,animate,miracle,detail};
  }
  const lands=[island(0),island(1)];
  const wake = new Batch();
  for(let i=0;i<1800;i++){
    const x=between(-40,40),z=between(-40,40),w=between(.036,.37);
    wake.tri([x,-.17,z],[x+w,-.17,z],[x+w*.4,-.17,z+.045],choose([0x68ceca,0xcdfdf0,0x8ce6d9]));
  }
  const surface=wake.mesh(scene,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.44}),false);
  const ship=new Batch();
  ship.tube(0x9e4c29,0,.086,0,.34,.29,.56,7);
  ship.tube(bark,0,.695,0,.033,1.33);
  ship.tri([-.013,1.36,0],[-.013,.419,0],[-.698,.407,0],cream);
  ship.tri([.082,1.26,0],[.09,.394,0],[.52,.424,0],0xff953c);
  ship.tri([0,1.46,0],[0,1.24,0],[-.319,1.45,0],0xcf3f25);
  const boat=ship.mesh(scene,clay,false);
  const gull=new Batch();
  gull.tri([0,0,0],[-.295,.162,0],[-.099,0,.11],0xfff9d6);
  gull.tri([0,0,0],[.295,.162,0],[.099,0,.11],0xffffff);
  const birds=Array.from({length:6},()=>gull.mesh(scene,paint,false));
  const budget=frameBudget();
  let reduced=false;
  let width, height, zoomed=false, t=0, last=0, state, flight=null, framing;
  function layout(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const rects=[...document.querySelectorAll('.land')].map(el=>el.getBoundingClientRect());
    zoomed=rects.some(r=>!r.width);
    const frame=zoomed?Geography.inspect:Geography.overview;
    const scale=Math.max(1,...rects.map(r=>Math.min(r.width/frame.width,r.height/frame.height)));
    width=w/scale;height=h/scale;
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2});
    camera.updateProjectionMatrix();
    const small=Math.min(w,h)<600;
    const ratio=Math.min(reduced?1:small?1.36:1.65,devicePixelRatio);
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setSize(w,h,false);
    lands.forEach(({group,detail},i)=>{
      const r=rects[i];
      group.visible=!!r.width;
      detail(!reduced&&(zoomed||scale>=19));
      group.position.set((r.left+r.width/2-w/2)/scale,0,((r.top+r.height/2-h/2)/scale-.13)/sn);
    });
    const newFrame=rects.map(r=>[r.left,r.top,r.width,r.height].join(',')).join('/');
    if(newFrame!==framing)renderer.shadowMap.needsUpdate=true;
    framing=newFrame;
  }
  function act(event){
    lands[event.i].miracle(event.power,event.saved,t);
    if(event.moved)flight={start:t,i:event.i};
  }
  function draw(ms){
    requestAnimationFrame(draw);
    if(document.hidden||document.getElementById('journal').open){
      budget.pause();
      last=ms;
      return;
    }
    if(!budget.tick(ms))return;
    if(reduced!==budget.light){
      reduced=budget.light;
      renderer.shadowMap.needsUpdate=true;
      layout();
    }
    t+=Math.min(.085,(ms-last)/1000);last=ms;
    lands.forEach((l,i)=>{
      if(l.group.visible)l.animate(t,state.villages[i],state.phase,state.events.at(-1),state.year);
    });
    tides(t,width,height,lands,sn,reduced);
    surface.position.x=Math.sin(t*.717)*.239;
    surface.material.opacity=.43+.12*Math.cos(t*1.27);
    const [a,b]=lands.map(l=>l.group.position);
    const vertical=Math.abs(a.x-b.x)<2;
    boat.position.lerpVectors(a,b,.5);
    boat.position.x+=vertical?8.72:Math.sin(t*.48)*.767;
    boat.position.z+=vertical?0:-.19+Math.cos(t*.653)*3.956;
    if(flight&&t-flight.start>3.17)flight=null;
    if(flight&&!zoomed){
      const q=Math.min(1,(t-flight.start)/3.17);
      const travel=flight.i?q:1-q;
      const [left,right]=Geography.shores;
      if(vertical){
        boat.position.x=a.x+8.72;
        boat.position.z=T.MathUtils.lerp(a.z+left.boatZ,b.z+right.boatZ,travel);
      }else{
        boat.position.z=a.z+2.94;
        boat.position.x=T.MathUtils.lerp(a.x+left.boatX,b.x+right.boatX,travel);
      }
    }
    boat.scale.set(1,.89,.536);
    boat.rotation.y=Math.cos(t*.3)*.431;
    boat.rotation.z=.096*Math.cos(t*2.18);
    legends.water(t,state,a,b,vertical,boat,zoomed);
    birds.forEach((m,n)=>{
      const a=t*.18+n*.137+(n>2?Math.PI:0);
      m.position.set(Math.sin(a)*(width*.42+n%3*.6),3.3+.3*Math.cos(t*2+n),Math.cos(a)*(height*.35+n%3*.9));
      m.rotation.y=a;
      m.scale.y=.085+Math.cos(t*5+n);
    });
    renderer.render(scene,camera);
  }
  layout();
  new ResizeObserver(layout).observe(document.querySelector('main'));
  return { act, layout, play(world){state=world;requestAnimationFrame(draw);}, reset(world){state=world;flight=null;lands.forEach(l=>l.miracle('',false,t-10));} };
}

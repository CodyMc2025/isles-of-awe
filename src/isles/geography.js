// Local coordinates in the island plane. Positive z points toward the viewer.
// Rendering uses the same shoreline for beaches, docks and the two bridge layouts.
'use strict';
const Geography = (() => {
  const turn = 2*Math.PI;
  const overview = {width:28.4,height:14.6};
  const inspect = {width:21.8,height:11.5};
  const rx=10.85, rz=9.32;
  function shore(i) {
    const side=i?-1:1;
    const rim=Array.from({length:144},(_,k)=>{
      const a=k*turn/144;
      const bay=(angle,width)=>Math.exp((Math.cos(a-angle)-1)/width);
      // Two sheltered coves leave a broad shelf for the southern farmsteads.
      const r=1+.057*Math.cos(3*a+i*2.8)+.046*Math.sin(5*a+i)
        +.032*Math.sin(9*a+.65*i)+.013*Math.sin(23*a+i)+.008*Math.cos(51*a)
        -.112*bay(i?Math.PI:0,.125)+.097*bay(i?5.56:3.86,.14)
        -.115*bay(i?.43:2.7,.017)-.09*bay(i?4.17:5.14,.023)+.056*bay(1.57,.29);
      return [rx*r*Math.cos(a),rz*r*Math.sin(a)];
    });
    // Intersect a line with the actual polygon. axis 0 traverses x, 1 traverses z.
    function edge(axis,offset,sign,scale=1) {
      let far=-Infinity;
      const cross=1-axis;
      for(let k=0;k<rim.length;k++){
        const a=rim[k], b=rim[(k+1)%rim.length];
        const t=offset/scale;
        if((a[cross]>t)===(b[cross]>t))continue;
        const ratio=(t-a[cross])/(b[cross]-a[cross]);
        far=Math.max(far,sign*(a[axis]+(b[axis]-a[axis])*ratio));
      }
      if(!Number.isFinite(far))throw new RangeError('No coast at '+offset);
      return sign*far*scale;
    }
    const cottages=[[-4.79,4.42,.23],[-5.65,5.48,.68],[-3.52,5.44,-.54],[-4.34,6.52,-.1]]
      .map(([x,z,angle])=>[x*side,z,side*angle]);
    const fields=[[3.22*side,5.63],[5.08*side,4.81]];
    return {rim,edge,cottages,fields,
      pier:edge(1,0,1),
      fishing:[-side*6.54,edge(1,-side*6.54,1)+.96],
      // The bridge feet rest inland. Boats stop just outside the waterline.
      bridgeX:edge(0,.34,side,.828), bridgeZ:edge(1,7.93,side,.9),
      boatX:edge(0,2.94,side,1.09), boatZ:edge(1,8.72,side,1.09)};
  }
  return {shores:[shore(0),shore(1)],overview,inspect};
})();
if(typeof module!=='undefined')module.exports=Geography;

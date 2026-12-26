// Shallow water follows the two shores as the camera fits a portrait or wide screen.
'use strict';
function createTides(T,scene){
  const uniforms={
    frame:{value:new T.Vector2()}, a:{value:new T.Vector2()}, b:{value:new T.Vector2()},
    clock:{value:0}, light:{value:false},
  };
  const mat=new T.ShaderMaterial({
    uniforms, depthWrite:false, depthTest:false,
    vertexShader:`
      varying vec2 pos;
      uniform vec2 frame;
      void main(){
        pos=position.xy*frame*.5;
        gl_Position=vec4(position.xy,.99999,1.);
      }`,
    fragmentShader:`
      uniform vec2 frame,a,b;
      uniform float clock;
      uniform bool light;
      varying vec2 pos;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 cell=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
                   mix(hash(cell+vec2(0,1)),hash(cell+vec2(1)),f.x),f.y);
      }
      void main(){
        float t=clock*.37;
        vec2 p=pos*vec2(1.,1.8);
        float shoal=min(length((pos-a)*vec2(1.,1.73)),length((pos-b)*vec2(1.,1.73)));
        float swell=noise(p*.43+vec2(t*.16,0.));
        float shore=1.-smoothstep(8.5,16.6,shoal+swell*1.5);
        float sky=smoothstep(.05,.52,abs(pos.y/frame.y));
        vec2 lines=p*vec2(.92,2.84)+swell;
        float ripples=noise(lines+vec2(t,-t*.48));
        float crossWave=light ? swell : noise(lines*1.49+vec2(-t*.81,t*.63));
        float caustic=abs(ripples+crossWave-1.);
        vec3 water=mix(vec3(.06,.325,.528),vec3(.07,.55,.677),swell*.83+pos.y/frame.y*.4);
        water=mix(water,vec3(.132,.76,.768),shore);
        water+=(ripples-.5)*.061+(crossWave-.5)*.038;
        water+=vec3(.15,.26,.19)*shore*(1.-smoothstep(.013,.099,caustic))*.52;
        water+=vec3(.54,.60,.54)*smoothstep(.805,.988,ripples)*smoothstep(.33,.75,crossWave);
        water=mix(water,vec3(.043,.098,.232),sky*(1.-shore*.71));
        gl_FragColor=vec4(water,1.);
      }`,
  });
  const ocean=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  ocean.frustumCulled=false;
  ocean.renderOrder=-10;
  scene.add(ocean);
  return (t,w,h,lands,sn,light)=>{
    uniforms.light.value=light;
    uniforms.clock.value=t;
    uniforms.frame.value.set(w,h);
    [uniforms.a,uniforms.b].forEach(({value},i)=>{
      const g=lands[i].group;
      value.set(g.visible?g.position.x:500,-g.position.z*sn);
    });
  };
}

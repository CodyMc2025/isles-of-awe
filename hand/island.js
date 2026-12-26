'use strict';
// The island: one height grid shared by the picture, the physics and the water's edge.
const Island = (() => {
  const SIZE = 264, N = 176, CELL = SIZE / N, HALF = SIZE / 2, FLOOR = -9;
  const { smoothstep, lerp } = THREE.MathUtils;
  const VILLAGE = { x: 4, z: 18, r: 23, y: 4 };
  const PEAK = { x: -40, z: -38 };

  let seed = 20261;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const between = (a, b) => a + rand() * (b - a);
  const pick = list => list[Math.floor(rand() * list.length)];

  const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  function noise(x, z) {
    const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
    const p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v);
    return lerp(lerp(hash(i, j), hash(i + 1, j), p), lerp(hash(i, j + 1), hash(i + 1, j + 1), p), q) * 2 - 1;
  }
  function shape(x, z) {
    const r = Math.hypot(x, z), way = Math.atan2(z, x);
    const coast = 92 + 9 * Math.sin(way * 3 + .8) + 6 * Math.sin(way * 5 - 1) + 7 * noise(x * .05 + 9, z * .05);
    const inland = coast - r;
    if (inland < 0) return Math.max(FLOOR, inland * .32 - .1);
    let y = 2.6 * smoothstep(inland, 3, 20) + inland * .06;
    y += (noise(x * .035, z * .035) + 1) * 2.4 * smoothstep(inland, 14, 45);
    const m = Math.hypot(x - PEAK.x, z - PEAK.z);
    y += 27 * Math.pow(Math.max(0, 1 - m / 44), 1.45) + (m < 40 ? noise(x * .16, z * .16) * 2.4 * (1 - m / 40) : 0);
    y += 11 * smoothstep(34 - Math.hypot(x - 52, z + 22), 0, 24);
    const v = smoothstep(Math.hypot(x - VILLAGE.x, z - VILLAGE.z), VILLAGE.r, VILLAGE.r + 16);
    return lerp(VILLAGE.y, y, v);
  }
  const grid = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) grid[j * (N + 1) + i] = shape(i * CELL - HALF, j * CELL - HALF);

  // Matches the drawn triangles exactly, so nothing hovers or sinks.
  function height(x, z) {
    const u = (x + HALF) / CELL, v = (z + HALF) / CELL, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= N || j >= N) return FLOOR;
    const p = u - i, q = v - j, k = j * (N + 1) + i;
    const a = grid[k], b = grid[k + 1], c = grid[k + N + 1], d = grid[k + N + 2];
    return p + q < 1 ? a + (b - a) * p + (c - a) * q : d + (c - d) * (1 - p) + (b - d) * (1 - q);
  }
  function normal(x, z, out) {
    const e = .55;
    return out.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize();
  }

  // Merge coloured primitives into one flat-shaded mesh.
  class Kit {
    constructor() { this.at = []; this.ink = []; }
    add(geo, color, [x = 0, y = 0, z = 0] = [], scale = 1, [rx = 0, ry = 0, rz = 0] = [], rough = 0) {
      const s = typeof scale === 'number' ? [scale, scale, scale] : scale;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s));
      const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Color(color);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        if (rough) v.multiplyScalar(1 + rough * (hash(Math.round(v.x * 50) + x * 7, Math.round(v.y * 50) + Math.round(v.z * 50) * 3 + z) - .5));
        v.applyMatrix4(m);
        this.at.push(v.x, v.y, v.z); this.ink.push(c.r, c.g, c.b);
      }
      return this;
    }
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.ink, 3));
      g.computeVertexNormals(); return g;
    }
  }
  const clay = new THREE.MeshLambertMaterial({ vertexColors: true });

  function terrain() {
    const at = [], ink = [], c = new THREE.Color(), n = new THREE.Vector3();
    const P = (i, j) => [i * CELL - HALF, grid[j * (N + 1) + i], j * CELL - HALF];
    const face = (...pts) => {
      const [x, y, z] = [0, 1, 2].map(k => (pts[0][k] + pts[1][k] + pts[2][k]) / 3);
      normal(x, z, n);
      const wild = noise(x * .07, z * .07), lawn = Math.hypot(x - VILLAGE.x, z - VILLAGE.z);
      if (y < 1.5 + wild * .35) c.set(y < -.2 ? 0xd9bb7c : 0xf4d793);
      else if (n.y < .74) c.set(0x8d7a74);
      else if (y > 25) c.set(0xfaf6ee);
      else if (y > 17 + wild * 2) c.set(0xa3968c);
      else c.set(wild > .25 ? 0x79b83f : wild < -.3 ? 0x5da63f : 0x6bb03e);
      if (lawn < 5.2 || (Math.abs(Math.abs(x - VILLAGE.x) - 0) < 1.5 && z > VILLAGE.z && y > 1.4) ) c.set(0xe2bd78);
      c.offsetHSL(0, 0, (hash(x, z) - .5) * .035);
      for (const p of pts) { at.push(...p); ink.push(c.r, c.g, c.b); }
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1);
      face(a, d, b); face(b, d, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(ink, 3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, clay);
    mesh.receiveShadow = mesh.castShadow = true;
    return mesh;
  }

  function water(fog) {
    const depth = new Float32Array(grid);
    const map = new THREE.DataTexture(depth, N + 1, N + 1, THREE.RedFormat, THREE.FloatType);
    map.needsUpdate = true;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: { value: 0 }, land: { value: map }, fogInk: { value: fog }, sun: { value: new THREE.Vector3(.5, .75, .35).normalize() } },
      vertexShader: 'varying vec3 at; void main(){ vec4 w=modelMatrix*vec4(position,1.); at=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `
        varying vec3 at; uniform float time; uniform sampler2D land; uniform vec3 fogInk, sun;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
        // Bilinear by hand: linear filtering of float textures is optional on phones.
        float bed(vec2 p){
          vec2 g=(p+${HALF.toFixed(1)})/${CELL.toFixed(5)};
          if(g.x<0.||g.y<0.||g.x>=${N}.||g.y>=${N}.) return ${FLOOR.toFixed(1)};
          ivec2 i=ivec2(floor(g)); vec2 f=fract(g);
          return mix(mix(texelFetch(land,i,0).r,texelFetch(land,i+ivec2(1,0),0).r,f.x),
                     mix(texelFetch(land,i+ivec2(0,1),0).r,texelFetch(land,i+ivec2(1,1),0).r,f.x),f.y); }
        void main(){
          vec2 p=at.xz; float d=-bed(p);
          float w=noise(p*.21+time*.33)+.5*noise(p*.53-time*.4);
          float e=.22;
          vec2 slope=vec2(noise((p+vec2(e,0))*.8+time*.6)-noise((p-vec2(e,0))*.8+time*.6),
                          noise((p+vec2(0,e))*.8+time*.6)-noise((p-vec2(0,e))*.8+time*.6));
          vec3 n=normalize(vec3(slope.x*.6,1.,slope.y*.6)), eye=normalize(cameraPosition-at);
          vec3 ink=mix(vec3(.10,.62,.62),vec3(.008,.15,.32),smoothstep(.2,8.,d+w*.8));
          float rim=pow(1.-max(dot(n,eye),0.),4.);
          ink=mix(ink,vec3(.42,.68,.85),rim*.6);
          ink+=vec3(1.,.9,.65)*pow(max(dot(n,normalize(sun+eye)),0.),260.)*.9;
          float lap=d-.35-.28*sin(time*.9+w*3.);
          float foam=smoothstep(.22,.0,abs(lap))*.75+smoothstep(.12,.0,abs(d-1.5-w*.7-.5*sin(time*.5)))*.35;
          ink=mix(ink,vec3(1.),clamp(foam,0.,1.));
          float far=length(cameraPosition-at);
          ink=mix(ink,fogInk,1.-exp(-far*far*.0000028));
          gl_FragColor=vec4(ink,clamp(mix(.5,.96,smoothstep(0.,5.,d))+foam,0.,1.));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(1100, 64).rotateX(-Math.PI / 2), mat);
    mesh.renderOrder = 1;
    return mesh;
  }

  // Grass and flowers. Purely to give the ground scale up close.
  function meadow() {
    const blade = new Kit(), cone = new THREE.ConeGeometry(.09, .55, 3);
    for (const [x, z, r] of [[0, 0, .1], [.17, .06, -.3], [-.13, .1, .32]]) blade.add(cone, 0x8fcc4a, [x, .24, z], 1, [r, 0, r]);
    const bloom = new Kit().add(new THREE.CylinderGeometry(.025, .025, .4, 3), 0x5da63f, [0, .2, 0])
      .add(new THREE.IcosahedronGeometry(.12, 0), 0xffffff, [0, .43, 0]);
    const group = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const [kit, count] of [[blade, 2600], [bloom, 420]]) {
      const mesh = new THREE.InstancedMesh(kit.build(), clay, count);
      const n = new THREE.Vector3();
      for (let k = 0; k < count;) {
        const x = between(-95, 95), z = between(-95, 95), y = height(x, z);
        normal(x, z, n);
        if (y < 2 || y > 15 || n.y < .8 || Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 6) continue;
        const s = between(.6, 1.3);
        mesh.setMatrixAt(k, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, rand() * 6), new THREE.Vector3(s, s, s)));
        if (kit === bloom) mesh.setColorAt(k, new THREE.Color(pick([0xffffff, 0xffd84d, 0xff8fb8, 0xc7a5ff])));
        k++;
      }
      mesh.receiveShadow = true; group.add(mesh);
    }
    return group;
  }
  return { height, normal, terrain, water, meadow, Kit, clay, rand, between, pick, hash, VILLAGE, PEAK, HALF };
})();

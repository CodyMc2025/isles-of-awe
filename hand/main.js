'use strict';
(() => {
  const T = THREE, V = T.Vector3, { clamp, damp } = T.MathUtils;
  const $ = id => document.getElementById(id), canvas = $('world');
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch { $('hint').textContent = 'This prototype needs WebGL, and this browser could not start it.'; return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(46, 1, .3, 2400);
  const haze = new T.Color(0xbfe3ee);
  scene.fog = new T.FogExp2(haze, .00165);
  const sky = new T.Mesh(new T.SphereGeometry(1500, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { low: { value: haze }, high: { value: new T.Color(0x2f86d6) } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; uniform vec3 low,high; void main(){ gl_FragColor=vec4(mix(low,high,smoothstep(0.,.55,normalize(d).y)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  scene.add(sky, new T.HemisphereLight(0xcfeaff, 0x7d8a4c, 1.55));
  const sun = new T.DirectionalLight(0xfff0d2, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .08; sun.shadow.camera.near = 1; sun.shadow.camera.far = 420;
  scene.add(sun, sun.target);
  const sea = Island.water(haze); scene.add(Island.terrain(), sea, Island.meadow());
  const clouds = new T.Group(); scene.add(clouds);
  { const kit = new Island.Kit(), g = new T.IcosahedronGeometry(1, 1);
    for (const [x, y, z, r] of [[0, 0, 0, 7], [8, -1, 2, 5], [-8, -1, -1, 5.4], [3, 2, -3, 5], [14, -2, 0, 3]]) kit.add(g, 0xffffff, [x, y, z], [r, r * .62, r]);
    const geo = kit.build(), mat = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x8aa4b4, emissiveIntensity: .45 });
    for (let i = 0; i < 9; i++) { const m = new T.Mesh(geo, mat), a = i * .7; m.position.set(Math.cos(a) * (175 + i * 9), 46 + i % 3 * 12, Math.sin(a) * (175 + i * 9)); m.rotation.y = i * 2; m.scale.setScalar(1 + i % 3 * .35); clouds.add(m); } }

  // ---- camera: pull the land, orbit, zoom to the pointer ----
  const view = { at: new V(4, 4, 18), yaw: .5, pitch: .62, dist: 46, slide: new V() };
  const goal = { at: view.at.clone(), yaw: view.yaw, pitch: view.pitch, dist: 170 }; view.dist = 230; goal.dist = 46;
  const caster = new T.Raycaster(), ndc = new T.Vector2(), v = new V();
  view.ray = p => { ndc.set(p.x / innerWidth * 2 - 1, 1 - p.y / innerHeight * 2); caster.setFromCamera(ndc, camera); return caster.ray; };
  // March to the terrain or the water. Pointing at the sky still gives a useful far point.
  view.ground = (ray, out, seabed) => {
    const o = ray.origin, d = ray.direction, floor = (x, z) => seabed ? Island.height(x, z) : Math.max(0, Island.height(x, z));
    let t = 0, was = 0;
    const reach = view.dist * 1.6 + 90;
    while (t < reach) {
      const gap = o.y + d.y * t - floor(o.x + d.x * t, o.z + d.z * t);
      if (gap < 0) { let a = was, b = t; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; o.y + d.y * m < floor(o.x + d.x * m, o.z + d.z * m) ? b = m : a = m; } t = b; break; }
      was = t; t += Math.max(.25, gap * .4);
    }
    t = Math.min(t, reach);
    out.copy(o).addScaledVector(d, t);
    const far = Math.hypot(out.x, out.z); if (far > 150) { out.x *= 150 / far; out.z *= 150 / far; }
    out.y = floor(out.x, out.z);
    return t;
  };
  function keepNear(p) { const r = Math.hypot(p.x, p.z); if (r > 112) { p.x *= 112 / r; p.z *= 112 / r; } }
  function setCamera() {
    camera.position.set(Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch)).multiplyScalar(view.dist).add(view.at);
    const low = Math.max(0, Island.height(camera.position.x, camera.position.z)) + 1.3;
    if (camera.position.y < low) camera.position.y = low;
    camera.lookAt(view.at);
    if (fx.shakeNow > .01) { const k = fx.shakeNow * fx.shakeNow * .035 * (calm ? 0 : 1); camera.rotation.x += Math.sin(fx.now() * 71) * k; camera.rotation.z += Math.sin(fx.now() * 57) * k; }
    camera.updateMatrixWorld();
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const world = new Physics.World(Island), fx = makeEffects(scene, camera), life = makeThings(scene, world, fx);
  const hand = makeHand(scene, view, world, life, fx);
  life.populate();

  // ---- input ----
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, on: false };
  let pulling = null, orbit = null, moved = 0, tapped = 0;
  const keys = new Set(), plane = new T.Plane(), hit = new V();
  const onPlane = y => { plane.set(new V(0, 1, 0), -y); return view.ray(pointer).intersectPlane(plane, hit); };
  function down() {
    fx.wakeAudio(); moved = 0;
    hand.frame(0, pointer, false);
    if (hand.press(pointer)) return;
    pulling = hand.aim.clone(); view.slide.set(0, 0, 0);
  }
  if (matchMedia('(pointer: coarse)').matches) $('hint').innerHTML = $('touch-text').innerHTML;
  let used = 0;
  function up() {
    if (hand.body && ++used === 2) $('hint').classList.add('gone');
    hand.release(); 
    if (pulling && moved < 6) {
      if (performance.now() - tapped < 340) { goal.at.copy(hand.aim); goal.dist = Math.min(goal.dist, 26); tapped = 0; } else tapped = performance.now();
    }
    pulling = null;
  }
  function pull(dt) {
    if (!pulling) return;
    if (moved < 4 || !onPlane(pulling.y)) return;
    v.copy(pulling).sub(hit).setY(0).clampLength(0, view.dist * .5);
    view.at.add(v); keepNear(view.at); goal.at.x = view.at.x; goal.at.z = view.at.z;
    if (dt > 0) view.slide.lerp(v.divideScalar(dt).clampLength(0, view.dist * 3), .35);
    setCamera();
  }
  function zoom(k, centre = true) {
    const old = goal.dist; goal.dist = clamp(goal.dist * k, 6, 240);
    if (centre && !hand.body) { goal.at.lerp(v.copy(hand.aim), clamp(1 - goal.dist / old, -.35, .5)); keepNear(goal.at); }
  }
  function move(x, y) {
    if (orbit) { goal.yaw -= (x - orbit.x) * .0055; goal.pitch = clamp(goal.pitch + (y - orbit.y) * .0045, .1, 1.5); orbit = { x, y }; }
    moved += Math.abs(x - pointer.x) + Math.abs(y - pointer.y); pointer.x = x; pointer.y = y; pointer.on = true;
  }
  canvas.addEventListener('mousedown', e => { move(e.clientX, e.clientY); if (e.button === 0) down(); else orbit = { x: e.clientX, y: e.clientY }; e.preventDefault(); });
  addEventListener('mousemove', e => {
    move(e.clientX, e.clientY);
    if (!(e.buttons & 1) && (hand.body || hand.tug || pulling)) up();
    if (!(e.buttons & 6)) orbit = null;
  });
  addEventListener('mouseup', e => { if (e.button === 0) up(); else orbit = null; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * .0016)); }, { passive: false });
  document.addEventListener('mouseleave', () => { if (!hand.body) pointer.on = false; });
  let pinch = null;
  const spread = e => { const [a, b] = e.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), a: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX), y: (a.clientY + b.clientY) / 2 }; };
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    if (e.touches.length === 1) { move(e.touches[0].clientX, e.touches[0].clientY); down(); }
    else if (!hand.body) { hand.tug = null; pulling = null; pinch = spread(e); }
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    if (pinch && e.touches.length > 1) {
      const p = spread(e), turn = p.a - pinch.a;
      zoom(pinch.d / p.d, false); goal.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)); goal.pitch = clamp(goal.pitch + (p.y - pinch.y) * .005, .1, 1.5); pinch = p;
    } else if (!pinch) move(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: false });
  for (const type of ['touchend', 'touchcancel']) canvas.addEventListener(type, e => { if (!e.touches.length) { if (!pinch) up(); pinch = null; pointer.on = false; } });
  const MOVES = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (MOVES.includes(e.code)) { keys.add(e.code); e.preventDefault(); } if (e.code === 'KeyM' && !e.repeat) $('sound').click(); });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); orbit = null; if (hand.body || hand.tug || pulling) up(); });
  $('sound').onclick = () => { fx.wakeAudio(); fx.mute(!fx.muted); $('sound').textContent = fx.muted ? 'Sound off' : 'Sound on'; $('sound').setAttribute('aria-pressed', !fx.muted); $('sound').blur(); };
  $('reset').onclick = () => { hand.drop(); life.clearAll(); life.populate(); $('reset').blur(); };
  $('help').onclick = () => { $('hint').classList.toggle('gone'); $('help').blur(); };

  function drive(dt) {
    const k = (a, b) => Number(keys.has(a) || keys.has(b));
    const x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'), s = Math.sin(goal.yaw), c = Math.cos(goal.yaw), speed = goal.dist * 1.1 * dt;
    goal.at.x += (x * c + z * s) * speed; goal.at.z += (z * c - x * s) * speed;
    goal.yaw += (Number(keys.has('KeyE')) - Number(keys.has('KeyQ'))) * dt * 1.7;
    if (!pulling) { goal.at.addScaledVector(view.slide, dt); view.slide.multiplyScalar(Math.exp(-5 * dt)); }
    keepNear(goal.at); goal.at.y = Math.max(0, Island.height(goal.at.x, goal.at.z)) + .8;
    for (const a of ['x', 'z']) view.at[a] = damp(view.at[a], goal.at[a], 11, dt);
    view.at.y = damp(view.at.y, goal.at.y, 5, dt);
    view.yaw = damp(view.yaw, goal.yaw, 14, dt); view.pitch = damp(view.pitch, goal.pitch, 14, dt);
    view.dist = Math.exp(damp(Math.log(view.dist), Math.log(goal.dist), intro > 0 ? 2.4 : 9, dt)); intro -= dt;
  }
  let intro = 2.5, span = 0;
  function light() {
    const want = clamp(view.dist * 1.05, 26, 135);
    if (Math.abs(want - span) > span * .12) { span = want; Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = span * .0018; }
    const texel = span / 1024 * 4;
    sun.target.position.set(Math.round(view.at.x / texel) * texel, 0, Math.round(view.at.z / texel) * texel);
    sun.position.copy(sun.target.position).add(v.set(95, 150, 70));
  }
  function step(dt) {
    drive(dt); setCamera(); pull(dt);
    hand.frame(dt, pointer, !!pulling);
    world.advance(dt); life.frame(dt, hand); fx.frame(dt); light();
    sea.material.uniforms.time.value = fx.now(); clouds.rotation.y += dt * .004; sky.position.copy(camera.position);
  }
  let ratio = Math.min(devicePixelRatio, 1.75), slow = 0;
  function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  let before = performance.now();
  function loop(ms) {
    requestAnimationFrame(loop);
    const raw = (ms - before) / 1000; before = ms;
    if (raw <= 0) return;
    // Trade sharpness for speed when a machine cannot keep up.
    slow = raw > .024 && raw < .3 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 50 && ratio > .8) { ratio *= .8; slow = 0; resize(); }
    step(Math.min(raw, .05)); renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
  window.game = { step, view, goal, hand, life, world, fx, pointer, renderer, scene, camera, down, up, move, draw: () => renderer.render(scene, camera) };
})();

'use strict';
// Dust, splashes, speech and synthesised sound.
function makeEffects(scene, camera) {
  const T = THREE, V = T.Vector3, MAX = 700;
  let clock = 0, shake = 0;
  const bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial(), MAX);
  bits.frustumCulled = false; bits.castShadow = false;
  const parts = Array.from({ length: MAX }, () => ({ at: new V(), v: new V(), life: 0, full: 1, r: .1 }));
  const m = new T.Matrix4(), q = new T.Quaternion(), s = new V(), ink = new T.Color();
  for (let i = 0; i < MAX; i++) { bits.setMatrixAt(i, m.makeScale(0, 0, 0)); bits.setColorAt(i, ink); }
  scene.add(bits);
  let next = 0;
  function burst(at, count, color, speed) {
    for (let i = 0; i < count; i++) {
      const p = parts[next], a = Math.random() * 6.283, k = Math.random();
      p.at.copy(at); p.v.set(Math.cos(a) * speed * k, speed * (.35 + Math.random() * .8), Math.sin(a) * speed * k);
      p.full = p.life = .5 + Math.random() * .7; p.r = .1 + Math.random() * .2 + speed * .012;
      bits.setColorAt(next, ink.set(color).offsetHSL(0, 0, (Math.random() - .5) * .12));
      next = (next + 1) % MAX;
    }
    bits.instanceColor.needsUpdate = true;
  }
  const rings = Array.from({ length: 6 }, () => {
    const r = new T.Mesh(new T.RingGeometry(.86, 1, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
    r.visible = false; r.renderOrder = 2; r.userData = { life: 0, size: 1 }; scene.add(r); return r;
  });
  let ringAt = 0;
  function ring(at, size) { const r = rings[ringAt++ % rings.length]; r.position.copy(at).setY(.12); r.userData = { life: 1, size }; r.visible = true; }

  // Dizzy stars circle a tumbled head.
  const starGeo = new T.OctahedronGeometry(.13), starMat = new T.MeshBasicMaterial({ color: 0xffd84d });
  const halos = [];
  function stars(b) {
    const g = new T.Group();
    for (let i = 0; i < 4; i++) { const p = new T.Mesh(starGeo, starMat); p.position.set(Math.cos(i * 1.571) * .5, 0, Math.sin(i * 1.571) * .5); g.add(p); }
    scene.add(g); halos.push({ g, b, life: 1.3 });
  }

  const bubble = document.getElementById('bubble');
  let speaker = null, talk = 0;
  function say(b, text) {
    if (talk > 1 && speaker !== b) return;
    speaker = b; talk = 2.4; bubble.textContent = '“' + text + '”';
  }
  const at = new V();

  // ---- sound ----
  let audio, master, noise, muted = false;
  function wakeAudio() {
    if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    audio = new Context(); master = audio.createGain(); master.gain.value = muted ? 0 : .8;
    const press = audio.createDynamicsCompressor(); master.connect(press).connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Surf: filtered noise breathing in and out.
    const surf = audio.createBufferSource(), low = audio.createBiquadFilter(), g = audio.createGain(), lfo = audio.createOscillator(), depth = audio.createGain();
    surf.buffer = noise; surf.loop = true; low.type = 'lowpass'; low.frequency.value = 520; g.gain.value = .035;
    lfo.frequency.value = .13; depth.gain.value = .02; lfo.connect(depth).connect(g.gain);
    surf.connect(low).connect(g).connect(master); surf.start(); lfo.start();
  }
  function mute(on) { muted = on; if (master) master.gain.setTargetAtTime(on ? 0 : .8, audio.currentTime, .03); }
  function hiss(freq, len, vol, type = 'lowpass', to = freq) {
    const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(), t = audio.currentTime;
    n.buffer = noise; n.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    n.connect(f).connect(g).connect(master); n.start(t, Math.random()); n.stop(t + len);
  }
  function tone(from, to, len, vol, type = 'sine', wait = 0) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + wait;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(master); o.start(t); o.stop(t + len + .02); return o;
  }
  function sound(name, power = 1, where, mass = 5) {
    if (!audio || muted || audio.state !== 'running') return;
    if (where) power *= Math.min(1, 45 / (20 + camera.position.distanceTo(where)));
    if (power < .015) return;
    const p = power, low = Math.pow(mass, -.28);
    if (name === 'rock') { tone(170 * low, 42 * low, .16 + p * .25, p * .9, 'triangle'); hiss(900 * low, .1 + p * .2, p * .5); }
    else if (name === 'wood') { tone(420 * low, 130 * low, .11, p * .7, 'triangle'); hiss(1700 * low, .07, p * .3, 'bandpass'); }
    else if (name === 'soft') { tone(190 * low, 65, .13, p * .6); hiss(600, .1, p * .3); }
    else if (name === 'crash') { for (let i = 0; i < 6; i++) setTimeout(() => sound('wood', p * .8, null, 2 + Math.random() * 12), i * 48); hiss(1300, .5, p * .6, 'lowpass', 180); }
    else if (name === 'splash') { hiss(2600, .35 + p * .7, p * .7, 'lowpass', 260); tone(260 * low, 70, .3, p * .4); }
    else if (name === 'root') { hiss(420, .3, .55, 'lowpass', 1500); tone(85, 210, .16, .55, 'triangle'); }
    else if (name === 'creak') hiss(300 + Math.random() * 350, .07, .16, 'bandpass');
    else if (name === 'lift') tone(260, 390, .09, .2);
    else if (name === 'whoosh') hiss(320, .22 + p * .3, p * .5, 'bandpass', 1500);
    else if (name === 'yelp') { const f = 480 + Math.random() * 300; tone(f, f * 1.7, .13, p * .2, 'triangle'); tone(f * 1.7, f * .8, .22, p * .2, 'triangle', .12); }
    else if (name === 'baa') { const f = 290 + Math.random() * 90, o = tone(f, f * .82, .5, p * .13, 'sawtooth'), l = audio.createOscillator(), g = audio.createGain(); l.frequency.value = 11; g.gain.value = 34; l.connect(g).connect(o.frequency); l.start(); l.stop(audio.currentTime + .6); }
  }

  function frame(dt) {
    clock += dt; shake *= Math.exp(-6 * dt); talk -= dt;
    parts.forEach((p, i) => {
      if (p.life <= 0) return;
      p.life -= dt; p.v.y -= 17 * dt; p.at.addScaledVector(p.v, dt);
      const floor = Math.max(0, Island.height(p.at.x, p.at.z)) + .05;
      if (p.at.y < floor) { p.at.y = floor; p.v.multiplyScalar(.3); }
      const k = p.life > 0 ? p.r * Math.min(1, p.life / p.full * 1.6) : 0;
      bits.setMatrixAt(i, m.compose(p.at, q, s.set(k, k, k)));
    });
    bits.instanceMatrix.needsUpdate = true;
    for (const r of rings) if (r.visible) {
      const u = r.userData; u.life -= dt * .8; r.visible = u.life > 0;
      r.scale.setScalar(u.size * (1 + (1 - u.life) * 3.5)); r.material.opacity = Math.max(0, u.life) * .7;
    }
    for (const h of halos.slice()) {
      h.life -= dt; h.g.rotation.y += dt * 7; h.g.position.copy(h.b.pos); h.g.position.y += 1.15;
      if (h.life < 0 || h.b.gone || h.b.mode === 'held') { scene.remove(h.g); halos.splice(halos.indexOf(h), 1); }
    }
    const on = talk > 0 && speaker && !speaker.gone;
    if (on) {
      at.copy(speaker.pos); at.y += speaker.mode === 'held' ? 1.2 + camera.position.distanceTo(speaker.pos) * .075 : 1.5; at.project(camera);
      bubble.style.transform = `translate(-50%,-100%) translate(${((at.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - at.y) / 2 * innerHeight).toFixed(1)}px)`;
    }
    bubble.classList.toggle('on', !!on && at.z < 1);
  }
  return {
    burst, ring, stars, say, sound, wakeAudio, mute, frame, now: () => clock, get muted() { return muted; }, get shakeNow() { return shake; },
    shake(p, where) { shake = Math.min(1, shake + p * Math.min(1, 40 / (12 + camera.position.distanceTo(where)))); },
  };
}

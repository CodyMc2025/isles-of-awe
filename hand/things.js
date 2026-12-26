'use strict';
// Everything the hand can pick up, and the small lives of villagers and sheep.
function makeThings(scene, world, fx) {
  const T = THREE, { Kit, clay, height, normal, rand, between, pick, VILLAGE, PEAK } = Island;
  const V = T.Vector3, UP = new V(0, 1, 0), q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new V(), v2 = new V();
  const box = new T.BoxGeometry(1, 1, 1), rock = new T.IcosahedronGeometry(1, 1), gem = new T.IcosahedronGeometry(1, 0);
  const tube = (a, b, h, n = 7) => new T.CylinderGeometry(a, b, h, n);
  const things = [];

  // kinds: geometry is drawn from the ground up; c is the height of the centre of mass.
  const kinds = {};
  function kind(name, o) { kinds[name] = o; o.geos = o.draw.map(f => { const k = new Kit(); f(k); return k.build().translate(0, -o.c, 0); }); }

  const BARK = 0x7a4a30, STRAW = 0xf0b545, WOOD = 0xa8693a;
  const blossom = ink => k => {
    k.add(tube(.24, .42, 3), BARK, [0, 1.4, 0]).add(tube(.1, .17, 1.8, 5), BARK, [.55, 2.6, 0], 1, [0, 0, -.75]);
    for (const [x, y, z, r] of [[0, 4.4, 0, 1.65], [1.15, 3.8, .3, 1.15], [-1, 4, -.35, 1.25], [.1, 3.9, 1, 1.05], [.2, 4.2, -1.05, 1.05]]) k.add(gem, ink, [x, y, z], r, [x, z, 0], .2);
  };
  const pine = ink => k => {
    k.add(tube(.2, .36, 2), BARK, [0, 1, 0]);
    [[2.3, 1.75, 2.3], [3.8, 1.35, 2.1], [5.2, .9, 2]].forEach(([y, r, h], i) => k.add(new T.ConeGeometry(r, h, 7), ink, [0, y, 0], 1, [0, i, 0]));
  };
  const trunk = { rooted: true, upright: true, c: 1.9, top: 5.8, mass: 9, size: [1, 2.8, 1], density: .55, draft: .8, hold: 34, tug: 55, bounce: .2,
    balls: [[0, -1.55, 0, .35], [0, -.4, 0, .35], [0, 2.2, 0, 1.5]], sound: 'wood' };
  kind('blossom', { ...trunk, leaf: 0xff9fc0, draw: [blossom(0xf58bb0), blossom(0xff9fc0), blossom(0xffb7c9)] });
  kind('leafy', { ...trunk, leaf: 0x86c440, draw: [blossom(0x7dbb3c), blossom(0x5fa53a)] });
  kind('pine', { ...trunk, top: 6.2, leaf: 0x2f8059, draw: [pine(0x2a7552), pine(0x358a56)], balls: [[0, -1.55, 0, .35], [0, .5, 0, 1.2], [0, 2.1, 0, .9], [0, 3.6, 0, .4]] });
  kind('stone', { c: .62, top: 1.3, mass: 7, size: [.6, .5, .6], density: 2.6, draft: .7, bounce: .3, sound: 'rock', balls: [[0, 0, 0, .68]],
    draw: [0xa59b98, 0x8f878c].map(c => k => k.add(rock, c, [0, .62, 0], [.78, .66, .72], [0, 0, 0], .3)) });
  kind('boulder', { c: 2, top: 4, mass: 70, size: [1.6, 1.6, 1.6], density: 2.6, draft: 2, bounce: .15, roll: .16, sound: 'rock', balls: [[0, 0, 0, 2]],
    draw: [0x958b8b, 0xa89a90].map(c => k => k.add(rock, c, [0, 2, 0], 2.08, [0, 0, 0], .2)) });
  kind('monolith', { rooted: true, c: 2.5, top: 5, mass: 26, size: [.8, 2.4, .45], density: 2.6, draft: 1, hold: 12, tug: 70, bounce: .05, sound: 'rock',
    balls: [-1, 1].flatMap(x => [-2.1, 0, 2.05].map(y => [x * .4, y, 0, .45])),
    draw: [k => { k.add(box, 0xb1a69f, [0, 2.4, 0], [1.6, 4.9, .85], [0, 0, 0], .1); k.add(gem, 0x55d7cf, [0, 3.5, .42], [.3, .42, .1]); k.add(gem, 0x55d7cf, [0, 3.5, -.42], [.3, .42, .1]); }] });
  kind('crate', { c: .55, top: 1.1, mass: 4, size: [.55, .55, .55], density: .5, draft: .55, bounce: .25, sound: 'wood',
    balls: [[0, 0, 0, .55], ...[-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x * .39, y * .39, z * .39, .16])))],
    draw: [k => { k.add(box, 0xc78845, [0, .55, 0], 1); for (const y of [.1, 1]) for (const s of [-1, 1]) { k.add(box, WOOD, [0, y, s * .5], [1.1, .16, .12]); k.add(box, WOOD, [s * .5, y, 0], [.12, .16, 1.1]); } }] });
  kind('barrel', { c: .65, top: 1.3, mass: 5, size: [.5, .6, .5], density: .5, draft: .55, roll: .3, bounce: .3, sound: 'wood', balls: [[0, -.2, 0, .47], [0, .2, 0, .47]],
    draw: [k => { k.add(tube(.42, .5, .65, 9), 0xb87338, [0, .97, 0]).add(tube(.5, .42, .65, 9), 0xb87338, [0, .33, 0]); for (const y of [.32, .98]) k.add(tube(.5, .5, .1, 9), 0x5b5560, [0, y, 0]); }] });
  kind('hay', { c: .85, top: 1.7, mass: 6, size: [.8, .8, .8], density: .4, draft: .8, roll: .25, bounce: .4, grip: .9, sound: 'soft', balls: [[-.4, 0, 0, .85], [.4, 0, 0, .85]],
    draw: [k => { k.add(tube(.87, .87, 1.6, 11), STRAW, [0, .85, 0], 1, [0, 0, Math.PI / 2]); for (const x of [-.45, .45]) k.add(tube(.9, .9, .1, 11), 0xc4822c, [x, .85, 0], 1, [0, 0, Math.PI / 2]); }] });
  kind('pumpkin', { c: .42, top: .95, mass: 2.5, size: [.45, .4, .45], density: .6, draft: .4, roll: .4, bounce: .45, sound: 'soft', balls: [[0, 0, 0, .47]],
    draw: [k => { for (let i = 0; i < 6; i++) k.add(gem, i % 2 ? 0xf5822a : 0xe96f1f, [Math.cos(i * 1.047) * .2, .42, Math.sin(i * 1.047) * .2], [.34, .42, .34]); k.add(tube(.05, .09, .3, 5), 0x5a8a35, [0, .9, 0], 1, [0, 0, .3]); }] });
  kind('plank', { c: .16, top: .32, mass: 3, size: [1.3, .14, .3], density: .5, draft: .25, bounce: .25, sound: 'wood', balls: [[-1.1, 0, 0, .18], [0, 0, 0, .18], [1.1, 0, 0, .18], [0, 0, .28, .15], [0, 0, -.28, .15]],
    draw: [0xf0d4a2, WOOD].map(c => k => k.add(box, c, [0, .16, 0], [2.6, .22, .7])) });
  kind('roof', { c: .9, top: 2.2, mass: 12, size: [1.8, .8, 1.8], density: .35, draft: .6, bounce: .2, sound: 'soft', balls: [[0, .45, 0, .8], ...[0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.047) * 2, -.55, Math.sin(i * 1.047) * 2, .32])],
    draw: [k => k.add(new T.ConeGeometry(2.75, 2.2, 9), STRAW, [0, 1.1, 0])] });
  kind('hut', { rooted: true, upright: true, c: 1.6, top: 4.2, mass: 45, size: [1.9, 1.8, 1.9], density: .5, draft: 1.4, hold: 75, tug: 110, breaks: 9.5, sound: 'wood',
    balls: [[0, -.2, 0, 1.45], [0, 1.4, 0, .9], ...[-1, 1].flatMap(x => [-1, 1].map(z => [x * 1.15, -1.2, z * 1.15, .4]))],
    draw: [k => { k.add(tube(1.8, 1.9, 2.1, 9), 0xf0d4a2, [0, 1.05, 0]).add(new T.ConeGeometry(2.75, 2.2, 9), STRAW, [0, 3, 0]).add(tube(.45, 1.1, .5, 7), 0xd9922f, [0, 3.75, 0])
      .add(box, 0x5b3527, [0, .75, 1.75], [.95, 1.5, .3]).add(box, 0x5b3527, [-1.68, 1.3, .5], [.25, .5, .6]).add(gem, 0xffd45e, [.3, .75, 1.93], .08); }] });
  kind('boat', { c: .42, top: 2.9, mass: 14, size: [.9, .5, 2], density: .33, draft: .42, bounce: .15, roll: 1.5, sound: 'wood', balls: [[0, 0, 0, .42], [0, 0, 1.3, .4], [0, 0, -1.3, .4], [.6, .15, 0, .25], [-.6, .15, 0, .25]],
    draw: [k => { k.add(tube(1, .6, .7, 8), 0xa54f2c, [0, .4, 0], [.9, 1, 2.1]).add(tube(.8, .8, .1, 8), 0x673722, [0, .72, 0], [.95, 1, 2.15]).add(tube(.06, .08, 2.4, 5), BARK, [0, 1.7, 0]).add(box, 0xfff2d5, [0, 1.95, .5], [.07, 1.3, 1]).add(box, 0xff7f45, [0, 1.95, .5], [.09, .28, 1.01]); }] });
  kind('well', { rooted: true, c: .8, top: 2.9, mass: 40, size: [1.1, 1, 1.1], density: 2, draft: 1, hold: 110, tug: 100, sound: 'rock', balls: [[0, 0, 0, 1], [0, 1.4, 0, .8]],
    draw: [k => { k.add(tube(1.15, 1.25, .95, 9), 0xaba09c, [0, .47, 0]).add(tube(.9, .9, .04, 9), 0x2f94b8, [0, .96, 0]); for (const x of [-.95, .95]) k.add(box, WOOD, [x, 1.4, 0], [.16, 1.6, .16]); k.add(new T.ConeGeometry(1.5, .9, 4), 0xdb4f33, [0, 2.5, 0], 1, [0, .785, 0]); }] });
  kind('sheep', { live: true, upright: true, c: .7, top: 1.35, mass: 3, size: [.4, .4, .6], density: .5, draft: .55, bounce: .5, roll: 1.2, sound: 'soft', balls: [[0, 0, .1, .55], [0, 0, -.35, .5]],
    draw: [k => { for (const [x, y, z, r] of [[0, .78, -.1, .5], [.2, .85, .2, .38], [-.2, .82, -.35, .38], [0, 1, .05, .38]]) k.add(gem, 0xfff8ea, [x, y, z], r);
      k.add(box, 0x40343c, [0, .9, .62], [.3, .34, .38]).add(box, 0x40343c, [.22, .98, .52], [.22, .09, .12]).add(box, 0x40343c, [-.22, .98, .52], [.22, .09, .12]);
      for (const x of [-.2, .2]) for (const z of [-.38, .28]) k.add(box, 0x40343c, [x, .2, z], [.12, .42, .12]); }] });
  const TUNICS = [0xdb4a35, 0x1b98a5, 0x7446ad, 0xff9a36, 0xe8407a, 0x3f7fd0], SKINS = [0x8c4f36, 0xc98153, 0xf2c096], HAIR = [0x33231f, 0x8c4422, 0xe9bd59, 0x4c3c52];
  kind('villager', { live: true, person: true, upright: true, c: .8, top: 1.75, mass: 2.2, size: [.3, .75, .3], density: .7, draft: .55, bounce: .35, roll: 1, sound: 'soft', balls: [[0, -.45, 0, .32], [0, .05, 0, .32], [0, .55, 0, .3]],
    draw: Array.from({ length: 12 }, (_, i) => k => { const skin = SKINS[i % 3];
      k.add(tube(.17, .34, .75), TUNICS[i % 6], [0, .72, 0]).add(tube(.36, .36, .07), 0xf7dfa0, [0, .4, 0]).add(gem, skin, [0, 1.33, 0], [.27, .29, .27]).add(gem, HAIR[i % 4], [0, 1.47, -.07], [.3, .22, .29]);
      for (const x of [-.1, .1]) k.add(box, 0x2b2028, [x, 1.36, .24], [.055, .08, .04]);
      if (i % 4 === 1) k.add(new T.ConeGeometry(.52, .3, 8), 0xf0c566, [0, 1.62, 0]); }) });
  const limb = (ink, len) => new Kit().add(box, ink, [0, -len / 2, 0], [.12, len, .13]).build();
  const legGeo = limb(0x4b3638, .42), armGeos = SKINS.map(s => limb(s, .5));

  function add(name, x, z, { yaw = rand() * 6.28, y, scale } = {}) {
    const k = kinds[name], look = Math.floor(rand() * k.geos.length);
    const mesh = new T.Mesh(k.geos[look], clay);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    const b = new Physics.Body({ ...k, kind: name, mesh });
    b.base = new V(x, y ?? height(x, z), z); b.yaw = yaw;
    b.lean = new V(); b.leanV = new V(); b.squash = 0; b.squashV = 0;
    b.mode = k.live ? 'actor' : k.rooted ? 'rooted' : 'free';
    b.pos.copy(b.base).y += k.c;
    b.quat.setFromAxisAngle(UP, yaw);
    b.onLoose = () => {
      if (k.leaf) fx.burst(b.base, 10, 0x7a5236, 4);
      if (k.live) { b.mind = 'tumble'; startle(b); }
    };
    if (k.live) {
      b.mind = 'idle'; b.timer = rand() * 4; b.goal = new V(x, 0, z); b.phase = rand() * 9; b.home = new V(x, 0, z);
      if (k.person) {
        b.limbs = [[-.12, .42, legGeo], [.12, .42, legGeo], [-.27, 1.02, armGeos[look % 3]], [.27, 1.02, armGeos[look % 3]]].map(([lx, ly, g]) => {
          const m = new T.Mesh(g, clay); m.position.set(lx, ly - k.c, 0); m.castShadow = true; mesh.add(m); return m;
        });
      }
    }
    b.place(); world.add(b); things.push(b);
    return b;
  }
  function remove(b) { b.gone = true; world.remove(b); scene.remove(b.mesh); things.splice(things.indexOf(b), 1); }

  // ---- populate -------------------------------------------------------------
  const taken = [];
  const clear = (x, z, r) => taken.every(([a, b, c]) => Math.hypot(a - x, b - z) > c + r);
  const claim = (x, z, r) => taken.push([x, z, r]);
  function populate() {
    const { x: vx, z: vz } = VILLAGE;
    add('well', vx, vz); claim(vx, vz, 4);
    for (let i = 0; i < 7; i++) {
      const a = i / 8 * 6.283 + 2.35, x = vx + Math.cos(a) * 13, z = vz + Math.sin(a) * 13;
      add('hut', x, z, { yaw: Math.atan2(vx - x, vz - z) }); claim(x, z, 4);
      add(pick(['crate', 'barrel']), vx + Math.cos(a + .27) * 12, vz + Math.sin(a + .27) * 12);
    }
    for (const [name, n, x, z, gap] of [['hay', 5, vx + 24, vz + 3, 3], ['pumpkin', 10, vx - 23, vz + 5, 1.7]])
      for (let i = 0; i < n; i++) { const a = x + (i % 3 - 1) * gap, b = z + (Math.floor(i / 3) - 1) * gap; add(name, a, b); claim(a, b, 2); }
    // Dominoes. Nobody mentions them, but somebody will push one.
    const row = (x, z, turn) => Array.from({ length: 13 }, (_, i) => { const a = turn + i * .088; return [x + Math.cos(a) * 25, z + Math.sin(a) * 25, -a]; });
    let line = null, flattest = Infinity;
    for (let i = 0; i < 1500; i++) {
      const spots = row(between(-75, 75), between(-75, 75), rand() * 6.283), ys = spots.map(([x, z]) => height(x, z));
      const bend = Math.max(...ys.slice(1).map((y, k) => Math.abs(y - ys[k])));
      if (Math.min(...ys) > 2.5 && bend < flattest && spots.every(([x, z]) => clear(x, z, 3) && Math.hypot(x - vx, z - vz) > 20 && Math.hypot(x - vx, z - vz) < 60)) { flattest = bend; line = spots; }
    }
    for (const [x, z, yaw] of line || []) { add('monolith', x, z, { yaw }); claim(x, z, 2.5); }
    for (const [x, z] of [[4, 7], [8, 3], [1, 11], [-6, 9], [9, 9]]) { add('boulder', PEAK.x + x, PEAK.z + z); claim(PEAK.x + x, PEAK.z + z, 2.5); }
    claim(PEAK.x + 14, PEAK.z + 20, 8);
    for (let i = 0; i < 3; i++) {
      const a = [1.35, 1.62, .3][i];
      let r = 60; while (height(Math.cos(a) * r, Math.sin(a) * r) > .5 && r < 125) r += .5;
      add('boat', Math.cos(a) * r, Math.sin(a) * r, { yaw: -a + 1.57 }); claim(Math.cos(a) * r, Math.sin(a) * r, 4);
    }
    const n = new V();
    const scatter = (count, gap, low, high, make) => {
      for (let tries = 0; count && tries < 4000; tries++) {
        const x = between(-92, 92), z = between(-92, 92), y = height(x, z);
        normal(x, z, n);
        if (y < low || y > high || n.y < .82 || !clear(x, z, gap) || Math.hypot(x - vx, z - vz) < 18 || (Math.abs(x - vx) < 4 && z > vz)) continue;
        make(x, z, y); claim(x, z, gap); count--;
      }
    };
    scatter(105, 1.9, 2.3, 17, (x, z, y) => add(Island.hash(Math.round(x / 22), Math.round(z / 22)) > .52 || y > 9 ? 'pine' : rand() > .35 ? 'blossom' : 'leafy', x, z));
    scatter(6, 3, 4, 15, (x, z) => add('boulder', x, z));
    scatter(26, 1, 1.2, 20, (x, z) => add('stone', x, z));
    for (let i = 0; i < 14; i++) { const a = rand() * 6.283, r = between(4, 9); add('villager', vx + Math.cos(a) * r, vz + Math.sin(a) * r); }
    for (let i = 0; i < 9; i++) add('sheep', vx + 27 + between(-5, 5), vz + 16 + between(-5, 5));
  }

  // ---- reactions ------------------------------------------------------------
  const LINES = {
    held: ['I can see my house from here!', 'Is this about the turnips?', 'Not the sea. Not the sea.', 'Oh. Hello.', 'I left soup on!', 'Bigger hand than I pictured.'],
    thrown: ['Again!', 'The ground broke my fall.', 'Did anyone see that?', 'I counted three hills.', 'I’m telling my mother.'],
    gentle: ['Very smooth.', 'Thank you?', 'I walked here once. This is better.', 'Bless you. I think.'],
    swim: ['It’s freezing!', 'I’ve swallowed a fish!', 'Which way is home?'],
    scare: ['Run!', 'It’s angry!', 'Mind the hat!'],
  };
  const say = (b, set) => { if (b.person) fx.say(b, pick(LINES[set])); };
  function startle(b) { b.person ? fx.sound('yelp', 1, b.pos) : fx.sound('baa', 1, b.pos); }
  function alarm(at, power) {
    let spoke = false;
    for (const b of things) {
      if (b.mode !== 'actor' || b.mind === 'rise' || b.mind === 'swim') continue;
      const far = b.pos.distanceTo(at);
      if (far > 5 + power * .8) continue;
      v1.copy(b.pos).sub(at).setY(0).normalize();
      b.goal.copy(b.pos).addScaledVector(v1, 11 + rand() * 7);
      b.mind = 'flee'; b.timer = 2.5 + rand() * 2;
      if (!spoke && b.person && rand() < .5) { say(b, 'scare'); spoke = true; }
    }
  }
  function shatter(b) {
    const { pos, vel } = b, spill = (name, dx, dy, dz) => {
      const p = add(name, 0, 0);
      p.mode = 'free'; p.pos.set(pos.x + dx, pos.y + dy, pos.z + dz);
      p.vel.copy(vel).multiplyScalar(.55).add(v1.set(dx * 2.4, 3 + rand() * 4, dz * 2.4));
      p.spin.set(between(-5, 5), between(-5, 5), between(-5, 5)); p.wake(); p.place();
    };
    remove(b);
    spill('roof', 0, 1.6, 0);
    for (let i = 0; i < 7; i++) spill('plank', Math.cos(i * .9) * 1.6, -.6 + (i % 3) * .8, Math.sin(i * .9) * 1.6);
    spill('crate', .3, -.4, 0); spill('pumpkin', -.5, -.4, .4);
    fx.burst(pos, 34, 0xf0d4a2, 9); fx.sound('crash', 1, pos); fx.shake(.7, pos);
    alarm(pos, 14);
  }
  world.onHit = (b, speed, at, other) => {
    if (b.gone) return;
    const now = fx.now(), force = speed * Math.sqrt(other ? Math.min(other.mass, b.mass) : b.mass);
    if (b.breaks && (b.mode === 'free' || b.mode === 'rooted') && force > b.breaks * Math.sqrt(b.mass)) { shatter(b); return; }
    if (now - (b.lastHit || -9) < .12) return;
    b.lastHit = now;
    fx.sound(b.sound, Math.min(1, force / 60), at, b.mass);
    if (b.live && speed > 6) startle(b);
    if (!other && at.y > -.1) fx.burst(at, Math.min(22, 2 + force * .22), at.y < 1.6 ? 0xf4d793 : 0x9c7a4c, Math.min(8, 1 + force * .08));
    if (b.leaf && speed > 6) fx.burst(b.balls.at(-1).world, 12, b.leaf, 5);
    if (force > 35) fx.shake(Math.min(1, force / 190), at);
    if (force > 22) alarm(at, Math.min(22, force * .13));
  };
  world.onSplash = (b, speed) => {
    v1.copy(b.pos).setY(.1);
    fx.burst(v1, Math.min(46, 8 + speed * b.reach), 0xe8ffff, Math.min(13, 3 + speed * .4));
    fx.ring(v1, b.reach * 2.2); fx.sound('splash', Math.min(1, speed * Math.sqrt(b.mass) / 60), b.pos);
  };

  // ---- each frame -----------------------------------------------------------
  function walk(b, dt, pace, hop) {
    v1.copy(b.goal).sub(b.pos).setY(0);
    const far = v1.length();
    if (far < .5) return true;
    v1.divideScalar(far);
    const x = b.pos.x + v1.x * pace * dt, z = b.pos.z + v1.z * pace * dt;
    if (height(x, z) < .45 && b.mind !== 'swim') return true;
    let turn = Math.atan2(v1.x, v1.z) - b.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    b.yaw += turn * Math.min(1, dt * 9);
    b.phase += dt * pace * 3.2;
    b.pos.set(x, height(x, z) + b.c + Math.abs(Math.sin(b.phase)) * hop, z);
    b.quat.setFromAxisAngle(UP, b.yaw);
    return false;
  }
  function limbs(b, dt, hand) {
    if (!b.limbs) return;
    const [l, r, al, ar] = b.limbs, s = Math.sin(b.phase);
    const wild = b.mode === 'held' || b.mind === 'tumble' || b.mind === 'swim', t = fx.now() * 17;
    if (wild && !b.asleep || b.mode === 'held') {
      l.rotation.x = Math.sin(t) * .9; r.rotation.x = -Math.sin(t) * .9;
      al.rotation.set(0, 0, -2.4 + Math.sin(t * 1.1) * .5); ar.rotation.set(0, 0, 2.4 + Math.cos(t) * .5);
    } else if (b.mind === 'flee') {
      l.rotation.x = s; r.rotation.x = -s; al.rotation.set(0, 0, -2.7 + s * .3); ar.rotation.set(0, 0, 2.7 + s * .3);
    } else {
      const k = b.mind === 'walk' ? .6 : 0;
      l.rotation.x = s * k; r.rotation.x = -s * k; al.rotation.set(-s * k, 0, 0); ar.rotation.set(s * k, 0, 0);
      if (b.mind === 'wave') ar.rotation.set(0, 0, 2.5 + Math.sin(t * .6) * .4);
    }
  }
  function live(b, dt, hand) {
    if (b.mode === 'free') {
      const slow = b.vel.length() < 1.6 + (b.wet > .1 ? 3 : 0);
      b.calm = slow && (b.grounded || b.wet > .1 || b.asleep) ? (b.calm || 0) + dt : 0;
      if (b.calm > .55) {
        b.calm = 0; b.mode = 'actor'; b.vel.set(0, 0, 0); b.spin.set(0, 0, 0);
        v1.set(0, 0, 1).applyQuaternion(b.quat); b.yaw = Math.atan2(v1.x, v1.z);
        if (height(b.pos.x, b.pos.z) < .1) { b.mind = 'swim'; say(b, 'swim'); }
        else { b.mind = 'rise'; b.timer = b.person ? 1.15 : .7; fx.stars(b); if (rand() < .7) say(b, 'thrown'); }
      }
      return;
    }
    if (b.mode !== 'actor') return;
    b.timer -= dt;
    if (b.mind === 'tumble') b.mind = 'idle';
    if (b.mind === 'swim') {
      const r = Math.hypot(b.pos.x, b.pos.z), k = 3.4 * dt / r;
      b.pos.x -= b.pos.x * k; b.pos.z -= b.pos.z * k;
      b.yaw = Math.atan2(-b.pos.x, -b.pos.z);
      const y = height(b.pos.x, b.pos.z);
      b.pos.y = Math.max(y + b.c, -.15 + Math.sin(fx.now() * 4 + b.phase) * .12);
      b.quat.slerp(q1.setFromAxisAngle(UP, b.yaw), Math.min(1, dt * 6));
      if (y > .5) { b.mind = 'walk'; b.goal.copy(b.home); }
    } else if (b.mind === 'rise') {
      const y = height(b.pos.x, b.pos.z) + b.c;
      if (b.timer < .45) {
        b.quat.slerp(q1.setFromAxisAngle(UP, b.yaw), Math.min(1, dt * 11));
        b.pos.y += (y - b.pos.y) * Math.min(1, dt * 11);
      }
      if (b.timer < 0) { b.mind = 'walk'; b.goal.copy(b.home); }
    } else if (b.mind === 'flee') {
      if (walk(b, dt, b.person ? 6.5 : 7.5, .22) || b.timer < 0) { b.mind = 'idle'; b.timer = 1 + rand(); }
    } else if (b.mind === 'walk') {
      if (walk(b, dt, b.person ? 2.3 : 1.7, b.person ? .06 : .13)) { b.mind = 'idle'; b.timer = 1 + rand() * 5; }
    } else {
      const y = height(b.pos.x, b.pos.z) + b.c; b.pos.y = y;
      // Idle people watch the hand. Some of them wave.
      if (b.person && hand && hand.pos.distanceTo(b.pos) < 17) {
        const want = Math.atan2(hand.pos.x - b.pos.x, hand.pos.z - b.pos.z), turn = want - b.yaw;
        b.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 4);
        b.quat.setFromAxisAngle(UP, b.yaw);
        if (b.mind === 'idle' && !hand.body && rand() < dt * .25) b.mind = 'wave';
      }
      if (b.timer < 0) {
        const a = rand() * 6.283, r = b.person ? between(4, 26) : between(2, 8);
        const from = b.person ? VILLAGE : b.home;
        b.goal.set(from.x + Math.cos(a) * r, 0, from.z + Math.sin(a) * r); b.mind = 'walk';
      }
    }
    b.place();
  }
  function settle(b, dt) {
    b.vel.set(0, b.vel.y - Physics.G * dt, 0);
    b.pos.y += b.vel.y * dt;
    b.quat.slerp(q1.setFromAxisAngle(UP, b.yaw), Math.min(1, dt * 12));
    const y = height(b.pos.x, b.pos.z);
    normal(b.pos.x, b.pos.z, v1);
    if (y < -.1 ? b.pos.y < .6 : v1.y < .72 && b.pos.y - b.c < y + .3) { b.free(); if (b.live) b.mind = 'tumble'; }
    else if (b.pos.y - b.c <= y) {
      const speed = -b.vel.y;
      b.pos.y = y + b.c; b.base.set(b.pos.x, y, b.pos.z); b.quat.setFromAxisAngle(UP, b.yaw); b.vel.set(0, 0, 0);
      b.squashV = -Math.min(3.4, speed * .32);
      fx.burst(b.base, 5 + b.mass * .25, 0x9c7a4c, 2.5); fx.sound(b.sound, Math.min(.7, .1 + speed * Math.sqrt(b.mass) / 90), b.pos, b.mass);
      if (b.live) { b.mode = 'actor'; b.mind = 'idle'; b.timer = 1.6; b.home.copy(b.base); say(b, 'gentle'); }
      else b.mode = 'rooted';
    }
    b.place();
  }
  function frame(dt, hand) {
    const now = fx.now();
    for (const b of things.slice()) {
      if (b.mode === 'settle') settle(b, dt);
      if (b.live) { live(b, dt, hand); limbs(b, dt, hand); }
      if (b.mode === 'rooted') {
        // Springy lean: the hand brushing past, or tugging at the roots.
        if (hand && b.leaf && !hand.body && hand.swift > 6) {
          v1.copy(hand.pos).sub(b.pos); if (v1.length() < 4.5) b.leanV.addScaledVector(v2.copy(hand.vel).setY(0).clampLength(0, 40), dt * .16);
        }
        const wind = b.leaf ? .012 * Math.sin(now * 1.3 + b.base.x * .2) : 0;
        b.leanV.addScaledVector(b.lean, -90 * dt).multiplyScalar(Math.exp(-5 * dt));
        b.lean.addScaledVector(b.leanV, dt).clampLength(0, .5);
        const m = Math.hypot(b.lean.x + wind, b.lean.z);
        q1.setFromAxisAngle(UP, b.yaw);
        if (m > 1e-4) q1.premultiply(q2.setFromAxisAngle(v1.set(b.lean.z, 0, -(b.lean.x + wind)).normalize(), m));
        b.quat.copy(q1); b.pos.copy(v1.set(0, b.c, 0).applyQuaternion(q1)).add(b.base); b.place();
      }
      b.squashV += (-b.squash * 260 - b.squashV * 13) * dt; b.squash += b.squashV * dt;
      const s = T.MathUtils.clamp(b.squash, -.35, .35);
      b.mesh.scale.set(1 - s * .6, 1 + s, 1 - s * .6);
      b.mesh.position.copy(b.pos); b.mesh.quaternion.copy(b.quat);
      if (s) b.mesh.position.addScaledVector(v1.set(0, 1, 0).applyQuaternion(b.quat), s * b.c);
    }
  }
  function clearAll() { for (const b of things.slice()) remove(b); taken.length = 0; }
  return { things, add, remove, populate, frame, say, alarm, startle, clearAll, shatter };
}

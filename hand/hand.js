'use strict';
// The god's hand: its body, its grip and its throw.
function makeHand(scene, view, world, life, fx) {
  const T = THREE, V = T.Vector3, UP = new V(0, 1, 0);
  const { height, Kit } = Island;
  const { clamp, damp } = T.MathUtils;
  const skin = new T.MeshStandardMaterial({ color: 0xf0b58c, roughness: .62, emissive: 0x7a3a22, emissiveIntensity: .22 });
  const gold = new T.MeshStandardMaterial({ color: 0xffc23d, roughness: .35, metalness: .35, emissive: 0x8a4a00, emissiveIntensity: .5 });
  const group = new T.Group(), model = new T.Group(); group.add(model); scene.add(group);
  const part = (geo, mat, parent, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  // Palm down, fingers pointing away from the player. A right hand, so the thumb is on the left.
  part(new T.SphereGeometry(1, 20, 14), skin, model, 0, 0, 0).scale.set(.88, .36, .95);
  part(new T.SphereGeometry(1, 14, 10), skin, model, -.55, -.08, .28).scale.set(.42, .32, .6);
  part(new T.CylinderGeometry(.46, .56, 1.1, 16).rotateX(Math.PI / 2), skin, model, 0, .02, 1.25).scale.y = .76;
  part(new T.TorusGeometry(.57, .13, 10, 24), gold, model, 0, .02, 1.52).scale.y = .8;
  part(new T.OctahedronGeometry(.2), new T.MeshStandardMaterial({ color: 0x4ee0d2, emissive: 0x1fb8ac, emissiveIntensity: .9, roughness: .2 }), model, 0, .36, .05).scale.y = .55;
  const puff = new T.MeshLambertMaterial({ color: 0xfff6ea, emissive: 0x99806a, emissiveIntensity: .35 });
  for (const [x, y, z, r] of [[0, -.1, 1.95, .42], [.36, -.08, 1.86, .3], [-.36, -.1, 1.88, .3], [.05, .2, 1.9, .24]]) part(new T.IcosahedronGeometry(r, 1), puff, model, x, y, z);
  function digit(x, z, yaw, r, lengths) {
    const joints = []; let parent = model, at = [x, 0, z];
    for (const [i, len] of lengths.entries()) {
      const j = new T.Group(); j.position.set(...at); if (!i) j.rotation.y = yaw; j.rotation.order = 'YXZ'; parent.add(j);
      const w = r * (1 - i * .09);
      part(new T.CapsuleGeometry(w, len, 5, 10).rotateX(Math.PI / 2), skin, j, 0, 0, -len / 2);
      joints.push(j); parent = j; at = [0, 0, -len];
    }
    return joints;
  }
  const fingers = [digit(-.6, -.68, .16, .2, [.62, .44, .3]), digit(-.2, -.85, .04, .21, [.7, .5, .32]), digit(.22, -.82, -.07, .2, [.64, .46, .3]), digit(.6, -.62, -.22, .175, [.48, .34, .24])];
  const thumb = digit(-.78, .05, .85, .22, [.55, .42]);
  const POSES = {              // curl of index, middle, ring, little finger, then thumb
    open: [.12, .16, .2, .26, .1], ready: [.42, .42, .46, .5, .35], land: [.75, .78, .8, .85, .5],
    hold: [.9, .92, .95, 1, .75], flick: [-.18, -.2, -.18, -.12, -.35],
  };
  const curl = [0, 0, 0, 0, 0], curlV = [0, 0, 0, 0, 0];

  const marker = new T.Mesh(new T.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: .75, depthWrite: false }));
  marker.renderOrder = 2; marker.visible = false; scene.add(marker);

  const hand = { pos: new V(0, 20, 0), vel: new V(), swift: 0, body: null, tug: null, over: null, aim: new V(), mode: 'open', scale: 1, flick: 0 };
  const last = new V(), want = new V(), swing = new V(), swingV = new V(), tmp = new V(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
  const trail = [];
  let yawHeld = 0;

  // Generous picking: small things stay easy to grab from far away.
  function find(ray, limit) {
    let best = null, low = Infinity;
    for (const b of life.things) {
      for (const s of b.balls) {
        tmp.copy(s.world).sub(ray.origin);
        const along = tmp.dot(ray.direction);
        if (along < 0 || along > limit + s.r + 1) continue;
        const miss = Math.sqrt(Math.max(0, tmp.lengthSq() - along * along)) - s.r;
        if (miss > along * (b.live ? .02 : .007)) continue;
        const cost = along + Math.max(0, miss) * 12 - (b.live ? 1.5 : 0);
        if (cost < low) { low = cost; best = b; }
      }
    }
    return best;
  }

  function press(screen) {
    const b = hand.over;
    if (!b || b.gone) return false;
    if (b.mode === 'rooted') hand.tug = { b, x: screen.x, y: screen.y, time: 0, creak: 0 };
    else take(b);
    return true;
  }
  function take(b) {
    const uproot = b.mode === 'rooted';
    if (uproot) { fx.burst(b.base, 16 + b.mass * .4, 0x7a5236, 5); fx.sound('root', 1, b.base); fx.shake(b.mass * .006, b.base); if (b.breaks) life.alarm(b.base, 6); }
    else fx.sound('lift');
    hand.tug = null; hand.body = b; b.mode = 'held'; b.asleep = false; b.vel.set(0, 0, 0); b.spin.set(0, 0, 0); b.lean.set(0, 0, 0); b.leanV.set(0, 0, 0);
    tmp.set(0, 0, 1).applyQuaternion(b.quat); b.yaw = Math.atan2(tmp.x, tmp.z); yawHeld = view.yaw;
    swing.set(0, 0, 0); swingV.set(0, 0, 0); trail.length = 0;
    b.lift = 0; b.from = b.pos.clone(); b.fromQ = b.quat.clone();
    if (b.live) { b.mind = 'held'; life.startle(b); life.say(b, 'held'); }
  }
  // Throw speed comes only from how the hand moved in the last tenth of a second.
  function release() {
    hand.tug = null;
    const b = hand.body;
    if (!b) return;
    hand.body = null;
    const v = new V();
    if (trail.length > 1) {
      const end = trail.at(-1), start = trail.find(p => end.t - p.t < .1) || trail[0];
      if (end.t - start.t > .012) v.copy(end.at).sub(start.at).divideScalar(end.t - start.t);
    }
    v.y = 0;
    // Soft ceiling: a small flick is a toss, a big one is a launch, and heavy things top out sooner.
    const most = 60 / (1 + b.mass / 75), raw = v.length(), speed = most * (1 - Math.exp(-raw * .5 / most));
    if (raw < 7) {
      if (b.upright) { b.mode = 'settle'; b.vel.set(0, 0, 0); }
      else { b.free(); b.vel.set(0, 0, 0); }
      return;
    }
    b.free();
    if (b.live) b.mind = 'tumble';
    v.setLength(speed); v.y = 2.5 + speed * .52;
    b.vel.copy(v);
    b.spin.crossVectors(UP, v).normalize().multiplyScalar(speed / (1.2 + b.reach * 1.5));
    b.spin.y += (Math.random() - .5) * 3;
    hand.flick = .28;
    fx.sound('whoosh', Math.min(1, speed / 42)); if (b.live) life.startle(b);
  }

  function frame(dt, pointer, dragging) {
    const ray = view.ray(pointer);
    const spot = view.ground(ray, hand.aim);
    if (!hand.body && !hand.tug && !dragging) hand.over = pointer.on ? find(ray, view.ground(ray, tmp, true)) : null;
    if (hand.over?.gone) hand.over = null;
    const size = clamp(view.dist * .025, .5, 3.6);
    hand.scale = damp(hand.scale, size, 9, dt);
    const s = hand.scale, back = tmp.set(Math.sin(view.yaw), 0, Math.cos(view.yaw));
    let snap = 26;

    if (hand.tug) {
      const g = hand.tug, b = g.b;
      if (b.gone || b.mode !== 'rooted') hand.tug = null;
      else {
        g.time += dt; g.creak -= dt;
        const pull = Math.hypot(pointer.x - g.x, pointer.y - g.y);
        const power = Math.max(pull / b.tug, g.time / (.35 + b.tug * .008));
        want.copy(hand.aim).sub(b.base).setY(0); const far = want.length();
        if (far > .1) b.lean.lerp(want.multiplyScalar(Math.min(1, power) * .3 / far), Math.min(1, dt * 14));
        b.lean.x += (Math.random() - .5) * .02 * power; b.lean.z += (Math.random() - .5) * .02 * power;
        b.squash = .12 * Math.min(1, power);
        if (g.creak < 0 && power > .15) { fx.sound('creak'); g.creak = .09; if (Math.random() < .5) fx.burst(b.base, 2, 0x7a5236, 2); }
        if (power >= 1) take(b);
      }
    }
    const b = hand.body;
    if (b) {
      const clear = b.top + 1.1 + s * .6;
      want.copy(hand.aim); want.y = Math.max(0, want.y) + clear;
      snap = 24 / (1 + b.mass / 45);
    } else if (hand.tug) {
      const t = hand.tug.b; want.set(0, t.top + .1, 0).applyQuaternion(t.quat).multiplyScalar(1).add(t.base);
    } else if (hand.over && !dragging) {
      const o = hand.over; want.copy(o.pos); want.y += o.live ? o.top - o.c : (o.upright || o.kind === 'monolith' ? o.top - o.c : o.reach * .8);
    } else {
      want.copy(hand.aim); want.y = Math.max(.1, want.y) + (dragging ? .15 : .55) * s;
    }
    hand.pos.lerp(want, 1 - Math.exp(-snap * dt));
    hand.pos.y = Math.max(hand.pos.y, height(hand.pos.x, hand.pos.z) + .1);
    if (dt > 0) hand.vel.lerp(want.copy(hand.pos).sub(last).divideScalar(dt), Math.min(1, dt * 25));
    last.copy(hand.pos); hand.swift = hand.vel.length();

    if (b) {
      trail.push({ t: fx.now(), at: hand.aim.clone() }); while (trail.length > 40) trail.shift();
      // A pendulum below the palm. Heavy things swing slowly.
      swingV.addScaledVector(want.copy(hand.vel).setY(0).multiplyScalar(-.055 * b.top).clampLength(0, b.top * .75).sub(swing), 60 / (1 + b.mass / 40) * dt).multiplyScalar(Math.exp(-5.5 * dt));
      swing.addScaledVector(swingV, dt).clampLength(0, b.top * .8);
      b.lift = Math.min(1, b.lift + dt * 6);
      want.set(-swing.x, Math.max(.5, b.top), -swing.z).normalize();
      q1.setFromUnitVectors(UP, want).multiply(q2.setFromAxisAngle(UP, b.yaw + view.yaw - yawHeld));
      b.quat.copy(b.fromQ).slerp(q1, b.lift);
      want.multiplyScalar(-(b.top - b.c)).add(hand.pos);
      const e = b.lift * b.lift * (3 - 2 * b.lift), old = tmp.copy(b.pos);
      b.pos.copy(b.from).lerp(want, e);
      if (dt > 0) b.vel.copy(b.pos).sub(old).divideScalar(dt).clampLength(0, 55);
      b.spin.set(0, 0, 0); b.place();
    }

    // Pose
    hand.flick -= dt;
    hand.mode = b || hand.tug ? 'hold' : hand.flick > 0 ? 'flick' : dragging ? 'land' : hand.over ? 'ready' : 'open';
    POSES[hand.mode].forEach((goal, i) => {
      const idle = hand.mode === 'open' ? Math.sin(fx.now() * 1.7 + i * .7) * .05 : 0;
      curlV[i] += ((goal + idle - curl[i]) * 420 - curlV[i] * 30) * dt; curl[i] += curlV[i] * dt;
    });
    fingers.forEach((f, i) => f.forEach((j, k) => { j.rotation.x = -curl[i] * (k ? 1.15 : .95); }));
    thumb.forEach((j, k) => { j.rotation.x = -curl[4] * (k ? .5 : .7); });
    const grip = hand.mode === 'hold';
    back.set(Math.sin(view.yaw), 0, Math.cos(view.yaw));
    // Fingertips meet the pointer when open. The palm sits on top of whatever it holds.
    group.position.copy(hand.pos).addScaledVector(back, (grip ? .45 : 1.6) * s); group.position.y += (grip ? .5 : .42) * s;
    if (!grip) { group.position.x += Math.cos(view.yaw) * .85 * s; group.position.z -= Math.sin(view.yaw) * .85 * s; }
    group.scale.setScalar(s);
    group.rotation.set(0, view.yaw, 0);
    const c = Math.cos(view.yaw), n = Math.sin(view.yaw), side = hand.vel.x * c - hand.vel.z * n, ahead = -(hand.vel.x * n + hand.vel.z * c);
    // Come in from the lower right and tip the back of the hand towards the player, so it always reads as a hand.
    model.rotation.y = .5; model.rotation.order = 'YXZ';
    const tip = clamp(1.15 - view.pitch, 0, .75) * .75;
    model.rotation.x = damp(model.rotation.x, clamp(tip - ahead * .009 / s, -.6, .8) + (hand.flick > 0 ? .55 : 0), 12, dt);
    model.rotation.z = damp(model.rotation.z, clamp(-side * .012 / s, -.6, .6), 12, dt);
    group.visible = pointer.on || !!b;

    marker.visible = !!b;
    if (b) {
      const y = Math.max(0, height(b.pos.x, b.pos.z));
      marker.position.set(b.pos.x, y + .15, b.pos.z); marker.scale.setScalar(clamp(b.reach * .55, .6, 2.4));
      Island.normal(b.pos.x, b.pos.z, want); marker.quaternion.setFromUnitVectors(UP, y > 0 ? want : UP);
    }
    return spot;
  }
  function drop() { hand.body = hand.tug = hand.over = null; }
  return Object.assign(hand, { press, release, take, frame, drop, group });
}

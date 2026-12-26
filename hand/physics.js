'use strict';
// Small rigid-body solver: compounds of spheres against a height field and each other.
// Modes: free (simulated), rooted (fixed until knocked or pulled), actor (walks itself),
// held (follows the hand), settle (being set down gently).
const Physics = (() => {
  const V = THREE.Vector3, G = 22, STEP = 1 / 120;
  const a = new V(), b = new V(), c = new V(), d = new V(), n = new V(), t = new V(), u = new V();
  const q = new THREE.Quaternion();

  class Body {
    constructor(o) {
      this.pos = new V(); this.vel = new V(); this.spin = new V();
      this.quat = new THREE.Quaternion();
      this.mode = 'free'; this.asleep = true; this.still = 0; this.wet = 0; this.grounded = false;
      this.bounce = .25; this.grip = .7; this.roll = .6; this.density = 2; this.hold = 40;
      Object.assign(this, o);
      this.balls = o.balls.map(([x, y, z, r]) => ({ at: new V(x, y, z), r, world: new V() }));
      this.reach = Math.max(...this.balls.map(s => s.at.length() + s.r));
      const [x, y, z] = o.size, k = 3 / this.mass;       // box inertia from half extents
      this.inv = new V(k / (y * y + z * z), k / (x * x + z * z), k / (x * x + y * y));
      this.place();
    }
    place() { for (const s of this.balls) s.world.copy(s.at).applyQuaternion(this.quat).add(this.pos); }
    wake() { this.asleep = false; this.still = 0; }
    free() { this.mode = 'free'; this.wake(); }
    get loose() { return this.mode === 'free'; }
    turn(v) {                                            // world inverse inertia * v
      q.copy(this.quat).conjugate();
      return v.applyQuaternion(q).multiply(this.inv).applyQuaternion(this.quat);
    }
    speedAt(r, out) { return out.crossVectors(this.spin, r).add(this.vel); }
    push(j, r) {
      this.vel.addScaledVector(j, 1 / this.mass);
      this.spin.add(this.turn(u.crossVectors(r, j)));
      const w = this.spin.length(); if (w > 22) this.spin.multiplyScalar(22 / w);
    }
    heft(r, dir) {                                       // effective inverse mass at an offset
      u.crossVectors(r, dir); this.turn(u);
      return 1 / this.mass + u.cross(r).dot(dir);
    }
  }

  class World {
    constructor(land) { this.land = land; this.bodies = []; this.left = 0; this.onHit = () => {}; this.onSplash = () => {}; }
    add(body) { this.bodies.push(body); return body; }
    remove(body) { const i = this.bodies.indexOf(body); if (i >= 0) this.bodies.splice(i, 1); }
    advance(dt) {
      this.left = Math.min(this.left + dt, .06);
      while (this.left >= STEP) { this.left -= STEP; this.step(STEP); }
    }
    step(h) {
      for (const o of this.bodies.slice()) if (o.loose && !o.asleep) this.move(o, h);
      this.pairs();
    }
    move(o, h) {
      o.vel.y -= G * h;
      const deep = THREE.MathUtils.clamp((o.draft - o.pos.y) / (2 * o.draft), 0, 1);
      if (deep > 0) {
        if (!o.wet && o.vel.y < -3) this.onSplash(o, -o.vel.y);
        o.vel.y += G * h * deep / o.density;
        o.vel.multiplyScalar(Math.exp(-1.9 * deep * h));
        o.spin.multiplyScalar(Math.exp(-2.4 * deep * h));
        const far = Math.hypot(o.pos.x, o.pos.z);
        // The tide brings floating things home.
        if (o.density < 1 && far > 1) { o.vel.x -= o.pos.x / far * 1.5 * h; o.vel.z -= o.pos.z / far * 1.5 * h; }
      }
      o.wet = deep;
      const far = Math.hypot(o.pos.x, o.pos.z);
      if (far > 175) { o.vel.x -= o.pos.x / far * 40 * h; o.vel.z -= o.pos.z / far * 40 * h; }
      o.pos.addScaledVector(o.vel, h);
      const w = o.spin.length();
      if (w > 1e-4) o.quat.premultiply(q.setFromAxisAngle(a.copy(o.spin).divideScalar(w), w * h)).normalize();
      o.place();
      this.ground(o, h);
      const lively = o.vel.lengthSq() + o.spin.lengthSq() * o.reach * o.reach * .3;
      o.still = lively < .35 && (o.grounded || deep > .3) ? o.still + h : 0;
      if (o.still > .7 && !(deep > .2 && o.density < 1)) { o.asleep = true; o.vel.set(0, 0, 0); o.spin.set(0, 0, 0); }
    }
    ground(o, h) {
      let lift = 0, hit = 0;
      o.grounded = false;
      for (const s of o.balls) {
        const y = this.land.height(s.world.x, s.world.z);
        if (s.world.y - s.r > y + 1) continue;
        this.land.normal(s.world.x, s.world.z, n);
        const pen = (y - s.world.y) * n.y + s.r;
        if (pen <= 0) continue;
        o.grounded = true;
        b.copy(s.world).sub(o.pos).addScaledVector(n, -s.r);
        o.speedAt(b, c);
        const vn = c.dot(n);
        if (vn < 0) {
          const j = -(1 + (vn < -2 ? o.bounce : 0)) * vn / o.heft(b, n);
          t.copy(c).addScaledVector(n, -vn);
          const slide = t.length();
          o.push(d.copy(n).multiplyScalar(j), b);
          if (slide > 1e-4) {
            t.divideScalar(slide);
            o.push(d.copy(t).multiplyScalar(-Math.min(o.grip * j, slide / o.heft(b, t))), b);
          }
          if (-vn > hit) { hit = -vn; a.copy(s.world).addScaledVector(n, -s.r); }
        }
        if (pen > lift) lift = pen;
      }
      if (o.grounded) {
        o.pos.y += lift * .45; o.place();
        o.spin.multiplyScalar(Math.exp(-o.roll * h));
      }
      if (hit > 4) this.onHit(o, hit, a.clone(), null);
    }
    pairs() {
      const all = this.bodies.slice();
      for (let i = 0; i < all.length; i++) {
        const A = all[i];
        const active = A.mode === 'held' || (A.loose && !A.asleep);
        if (!active) continue;
        for (let k = 0; k < all.length; k++) {
          const B = all[k];
          if (k === i) continue;
          if (k < i && (B.mode === 'held' || (B.loose && !B.asleep))) continue;   // already handled
          const r = A.reach + B.reach;
          if (A.pos.distanceToSquared(B.pos) < r * r) this.touch(A, B);
          if (A.gone) break;
        }
      }
    }
    touch(A, B) {
      if (A.gone || B.gone) return;
      let best = 0, sa, sb;
      for (const x of A.balls) for (const y of B.balls) {
        const pen = x.r + y.r - x.world.distanceTo(y.world);
        if (pen > best) { best = pen; sa = x; sb = y; }
      }
      if (!best) return;
      const N = new V().subVectors(sb.world, sa.world);
      if (N.lengthSq() < 1e-6) N.set(0, 1, 0);
      N.normalize();
      const P = sa.world.clone().addScaledVector(N, sa.r - best / 2);
      const ra = P.clone().sub(A.pos), rb = P.clone().sub(B.pos);
      const rel = A.speedAt(ra, new V()).sub(B.speedAt(rb, new V()));
      const vn = rel.dot(N);
      // Fixed things give way when something heavy or fast enough reaches them.
      for (const [me, other] of [[A, B], [B, A]]) {
        if (me.mode === 'rooted' && vn * other.mass > me.hold) { me.free(); me.onLoose?.(); }
        if (me.mode === 'actor' && vn > 2.5) { me.free(); me.onLoose?.(); }
        if (me.loose && me.asleep && vn > .4) me.wake();
      }
      const wa = A.loose ? 1 / A.mass : 0, wb = B.loose ? 1 / B.mass : 0;
      if (!(wa + wb)) return;
      if (vn > 0) {
        const k = (wa && A.heft(ra, N)) + (wb && B.heft(rb, N));
        const j = (1 + (vn > 2 ? .25 : 0)) * vn / k;
        const J = N.clone().multiplyScalar(j);
        const T = rel.addScaledVector(N, -vn), slide = T.length();
        if (slide > 1e-4) {
          T.divideScalar(slide);
          const kt = (wa && A.heft(ra, T)) + (wb && B.heft(rb, T));
          J.addScaledVector(T, Math.min(.4 * j, slide / kt));
        }
        if (wb) B.push(J, rb);
        if (wa) A.push(J.multiplyScalar(-1), ra);
      }
      const fix = best * .4 / (wa + wb);
      if (wa) { A.pos.addScaledVector(N, -fix * wa); A.place(); }
      if (wb) { B.pos.addScaledVector(N, fix * wb); B.place(); }
      if (vn > 4) { this.onHit(A, vn, P, B); this.onHit(B, vn, P, A); }
    }
  }
  return { Body, World, G, STEP };
})();

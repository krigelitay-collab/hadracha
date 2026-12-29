import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RM } from './oak.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (t, a, b) => { t = cl((t - a) / (b - a)); return t * t * (3 - 2 * t); }, back = t => { t = cl(t); const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const V = (x, y, z) => new T.Vector3(x, y, z), Q = Math.PI / 2, HT = 1.16, BASE = .3, SIDE = 7, WIN = 12;
const R = r => 1.22 + r * .47, hold = u => sm(u, 0, .32) * (1 - sm(u, .68, 1));

/* opening the 3D engine is the slowest single step, so it can be done before the rest */
export function canvas(){ const c = document.createElement('canvas'); c.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: true }); return c; }

/* the battalion race: one storey for each company, the leader on top. Storeys trade places when a company overtakes */
export class Pyr {
  constructor(host, list, cv = canvas()){
    this.list = list; this.cv = cv; host.append(cv);
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setClearColor(0, 0);
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200); this.s = { yaw: -.36, ty: 3.05, z: 30, ox: 0, oy: 0 }; this.g = { ...this.s }; this.vy = 0; this.t = 99; this.now = 0; this.sw = []; this.bits = []; this.frames = []; this.n = 2; this._on = false; this.loop = this.loop.bind(this);
    const g = new T.DataTexture(new Uint8Array([112, 168, 222, 255, 255]), 5, 1, T.RedFormat); g.minFilter = g.magFilter = T.LinearFilter; g.needsUpdate = true; this.grad = g;
    const sc = this.sc = new T.Scene(); this.sun = new T.DirectionalLight('#ffe0b8', 2.05); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, { left: -9, right: 9, top: 10, bottom: -8, near: 1, far: 44 }); this.sun.shadow.radius = 4; this.sun.shadow.normalBias = .04; sc.add(this.sun, new T.HemisphereLight('#fff0d8', '#6f8f7c', 1.45));
    this.ground(); this.tiers = list.map((c, i) => this.tier(c, i)); const N = list.length;
    const arch = (w, h, d) => { const s = new T.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(-w / 2, h / 2 - w / 2); s.absarc(0, h / 2 - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, -h / 2); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }); };
    this.mF = this.inst(arch(1, 1.5, .5), this.mat('#fff1d8'), N * 4 * WIN); this.mW = this.inst(arch(.74, 1.24, .62), new T.MeshBasicMaterial({ color: '#fff' }), N * 4 * WIN); this.mW.castShadow = false; this.mC = this.inst(new RoundedBoxGeometry(1, .15, .13, 2, .03), this.mat('#fff1d8'), N * 4 * SIDE);
    this.top(); this.mB = this.inst(new T.OctahedronGeometry(.075), new T.MeshBasicMaterial({ color: '#fff' }), 70); this.mB.castShadow = false; this.mB.count = 0;
  }
  /* the loop runs only while the pyramid is on screen */
  get on(){ return this._on; }
  set on(v){ this._on = v; if (v && !this.raf){ this.last = 0; this.raf = requestAnimationFrame(this.loop); } }
  /* one picture nobody sees, with everything in it, so that the first real one is quick */
  async warm(){
    this.mB.setMatrixAt(0, this._m.makeScale(0, 0, 0)); this.mB.setColorAt(0, this._c.set('#fff')); this.mB.count = 1; await this.r.compileAsync(this.sc, this.cam); if (!this.on) this.shot();
  }
  mat(c, o){ return new T.MeshToonMaterial({ color: c, gradientMap: this.grad, ...o }); }
  add(g, m, par){ const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; (par || this.sc).add(x); return x; }
  inst(g, m, n){ const x = new T.InstancedMesh(g, m, n); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; this.sc.add(x); return x; }
  ground(){
    const s = new T.Shape(), n = 90; for (let i = 0; i <= n; i++){ const t = i / n * 6.2832, q = 4.55 * (1 + .016 * Math.sin(3 * t + 1) + .01 * Math.sin(5 * t)); i ? s.lineTo(Math.cos(t) * q, Math.sin(t) * q) : s.moveTo(Math.cos(t) * q, Math.sin(t) * q); }
    const g = new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelThickness: .07, bevelSize: .07, bevelSegments: 4 }); g.rotateX(-Q); g.translate(0, .07, 0); this.add(g, [this.mat('#7fa063'), this.mat('#8d7355')]); const u = new T.ConeGeometry(4.15, 1.3, 40); u.rotateX(Math.PI); u.translate(0, -.65, 0); this.add(u, this.mat('#77604a'));
    const cy = []; for (let k = 0; k < 12; k++){ const a = Q / 2 + (k % 4) * Q + ((k >> 2) - 1) * .2, r = 3.95 + (k * 7 % 5) * .07, h = .75 + (k * 5 % 7) * .08, c = new T.SphereGeometry(.18, 14, 12); c.scale(1, h * 2.3, 1); c.translate(Math.sin(a) * r, .3 + h * .46, Math.cos(a) * r); cy.push(c); } this.add(mergeGeometries(cy), this.mat('#3f6b50'));
  }
  tier(c, i){
    const G = new T.Group(); this.sc.add(G); const b = new RoundedBoxGeometry(2, HT, 2, 4, .05); b.translate(0, HT / 2, 0); const body = this.add(b, this.mat(c.me ? '#f7d9a0' : '#e6bb93'), G); body.userData.i = i;
    const t = new RoundedBoxGeometry(2, .1, 2, 3, .04); t.translate(0, HT - .02, 0); const trim = this.add(t, this.mat('#fff1d8'), G);
    const v = document.createElement('canvas'); v.width = 192; v.height = 256; const x = v.getContext('2d'); x.fillStyle = c.color; x.beginPath(); x.moveTo(6, 0); x.lineTo(186, 0); x.lineTo(186, 250); x.lineTo(96, 206); x.lineTo(6, 250); x.fill(); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(6, 0, 180, 12); x.fillStyle = '#fff8e8'; x.font = '150px "Secular One",Heebo,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.letter, 96, 112);
    const tx = new T.CanvasTexture(v); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const m = new T.MeshBasicMaterial({ map: tx, alphaTest: .5 }), fl = []; for (let f = 0; f < 4; f++){ const p = new T.Mesh(new T.PlaneGeometry(.66, .88), m); p.rotation.y = f * Q; p.userData.i = i; G.add(p); fl.push(p); }
    return { G, body, trim, fl, r: i, out: 0, up: 0, p: c.p, pt: c.p };
  }
  top(){
    const O = this.cap = new T.Group(); this.sc.add(O); const c = new T.CylinderGeometry(.62, .66, .3, 32); c.translate(0, .15, 0); this.add(c, this.mat('#f3d9b4'), O); const d = new T.SphereGeometry(.62, 32, 16, 0, 6.2832, 0, Q); d.scale(1, .95, 1); d.translate(0, .3, 0); this.add(d, this.mat('#4f7a68'), O); const p = new T.CylinderGeometry(.024, .024, 1.1, 8); p.translate(0, 1.42, 0); this.add(p, this.mat('#fff1d8'), O);
    const f = new T.PlaneGeometry(.95, .55, 12, 1); f.translate(.49, 1.68, 0); this.flag = this.add(f, new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide }), O); this.f0 = f.attributes.position.array.slice();
  }
  /* order = company indexes from first to last */
  set(order, p, o = {}){
    this.tiers.forEach((t, i) => t.pt = p[i]); const cur = this.order || order; this.sw = [];
    if (o.jump || RM.matches || !this.order){ order.forEach((i, r) => { const t = this.tiers[i]; t.r = r; t.out = t.up = 0; t.p = t.pt; }); this.order = order.slice(); this.lead(); this.lay(); this.n = 2; return 0; }
    this.tiers.forEach(t => { t.out = t.up = 0; }); cur.forEach((i, r) => this.tiers[i].r = r); const a = cur.slice(); for (let q = 0; q < a.length; q++) for (let k = a.length - 2; k >= 0; k--) if (order.indexOf(a[k + 1]) < order.indexOf(a[k])){ this.sw.push({ up: a[k + 1], dn: a[k], k }); [a[k], a[k + 1]] = [a[k + 1], a[k]]; }
    this.order = order.slice(); this.D = this.sw.length > 3 ? .62 : .95; this.u = -(o.wait || 0); return this.sw.length * this.D + (o.wait || 0);
  }
  lead(){ this.flag.material.color.set(this.list[this.tiers.reduce((b, t, i, l) => t.r < l[b].r ? i : b, 0)].color); }
  stack(){ if (!RM.matches){ this.t = 0; this.boom = 0; } }
  burst(y, n = 34){ if (RM.matches) return; const cs = ['#ffd57f', '#fff1d8', '#e9843f', '#95af60']; for (let k = 0; k < n; k++){ const a = Math.random() * 6.283, v = 1 + Math.random() * 2.2; this.bits.push({ x: 0, y, z: 0, vx: Math.cos(a) * v, vy: 3 + Math.random() * 3, vz: Math.sin(a) * v, l: 1, c: cs[k % 4] }); } this.bits = this.bits.slice(-70); }
  lay(){
    const m = this._m ||= new T.Matrix4(), q = this._q ||= new T.Quaternion(), s = this._s ||= V(), p = this._p ||= V(), c = this._c ||= new T.Color(), up = V(0, 1, 0), N = this.tiers.length, fx = Math.sin(this.s.yaw), fz = Math.cos(this.s.yaw); let w = 0, k = 0;
    this.tiers.forEach(t => {
      const d = (N - 1 - t.r) * .2, u = (this.t - d) / .46, e = cl(u), hs = R(t.r), fall = this.t > 5 ? 0 : (1 - e * e) * 7, sq = this.t > 5 ? 0 : Math.sin(cl((u - 1) / .7) * Math.PI) * .09; t.y = BASE + (N - 1 - t.r) * HT + t.up + fall; const hid = this.t < d; t.G.visible = !hid; const ox = fx * t.out, oz = fz * t.out; t.G.position.set(ox, t.y, oz); t.G.scale.y = 1 - sq; t.body.scale.set(hs, 1, hs); t.trim.scale.set(hs + .06, 1, hs + .06); t.hs = hs;
      t.fl.forEach((b, f) => b.position.set(Math.sin(f * Q) * (hs + .035), .5, Math.cos(f * Q) * (hs + .035))); t.fl.forEach(b => b.position.y = HT - .53);
      const lit = Math.round(t.p / 100 * WIN), x0 = .42, span = hs - .1 - x0, st = span / 3, sz = cl(st * .66, .14, .29), cw = hs * 2 / SIDE;
      for (let f = 0; f < 4; f++){ q.setFromAxisAngle(up, f * Q); const put = (x, y, z) => { p.set(x, 0, z).applyAxisAngle(up, f * Q); p.x += ox; p.z += oz; p.y = t.y + y * (1 - sq); };
        for (let j = 0; j < WIN; j++){ const col = j % 6, row = j / 6 | 0, x = (col < 3 ? -1 : 1) * (x0 + st * ((col < 3 ? 2 - col : col - 3) + .5)); put(x, row ? .8 : .31, hs - .02); this.mF.setMatrixAt(w, m.compose(p, q, s.set(hid ? 0 : sz, hid ? 0 : sz, .1))); this.mW.setMatrixAt(w, m.compose(p, q, s.set(hid ? 0 : sz, hid ? 0 : sz, .1))); this.mW.setColorAt(w, c.set(j < lit ? '#ffd57f' : '#52665f')); w++; }
        for (let j = 0; j < SIDE; j++){ put(-hs + cw * (j + .5), HT + .09, hs - .02); this.mC.setMatrixAt(k++, m.compose(p, q, s.set(hid ? 0 : cw * .5, 1, 1))); } }
    });
    [this.mF, this.mW, this.mC].forEach(x => { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; });
    const a = this.t > 5 ? 1 : back((this.t - 1.35) / .35); this.cap.visible = this.t > 1.35; this.cap.scale.setScalar(Math.max(.001, a)); this.cap.position.y = BASE + N * HT + (this.capUp || 0);
  }
  size(w, h){ if (w === this.W && h === this.Hh) return; this.W = w; this.Hh = h; this.r.setSize(w, h, false); this.n = 2; }
  fit(b, snap){ const g = this.g; g.z = Math.min(b.w / 9.2, b.h / 10.9); g.ox = b.x + b.w / 2 - this.W / 2; g.oy = b.y + b.h / 2 - this.Hh / 2; if (snap) Object.assign(this.s, g); this.n = 2; }
  px(v){ const p = v.project(this.cam); return [(p.x + 1) / 2 * this.W, (1 - p.y) / 2 * this.Hh]; }
  edge(i){ const t = this.tiers[i], y = this.s.yaw, r = t.hs * (Math.abs(Math.cos(y)) + Math.abs(Math.sin(y))), a = y + Q; return this.px(V(Math.sin(a) * r + Math.sin(y) * t.out, t.y + HT * .55, Math.cos(a) * r + Math.cos(y) * t.out)); }
  hit(x, y){ const r = this._r ||= new T.Raycaster(); r.setFromCamera(new T.Vector2(x / this.W * 2 - 1, 1 - y / this.Hh * 2), this.cam); const h = r.intersectObjects(this.tiers.flatMap(t => [t.body, ...t.fl]), false)[0]; return h ? h.object.userData.i : null; }
  loop(ms){
    this.raf = this.on ? requestAnimationFrame(this.loop) : 0; const now = ms / 1000, dt = Math.min(.05, now - (this.last || now)); this.last = now; if (!this.on || !this.W || document.hidden) return; this.now += dt; let mv = this.n > 0; const s = this.s, g = this.g;
    if (this.t < 5){ this.t += dt; if (this.t > 1.4 && !this.boom){ this.boom = 1; this.burst(BASE + 5 * HT + .6); } if (this.t > 2.4) this.t = 99; this.lay(); mv = true; }
    if (this.sw.length && this.t > 5){ this.u += dt / this.D; const w = this.sw[0], a = this.tiers[w.up], b = this.tiers[w.dn], u = cl(this.u), h = hold(u); a.r = w.k + 1 - sm(u, .26, .7); b.r = w.k + sm(u, .34, .72); a.out = h * (R(w.k) + R(w.k + 1) + .3); this.tiers.forEach(t => { if (t !== a && t !== b) t.up = t.r < w.k ? h * .5 : 0; }); this.capUp = h * (w.k ? .5 : 1.2); if (this.u >= 1){ a.r = w.k; b.r = w.k + 1; a.out = 0; this.capUp = 0; this.tiers.forEach(t => t.up = 0); this.sw.shift(); this.u = 0; this.lead(); if (!w.k) this.burst(BASE + 5 * HT + .6); if (!this.sw.length && this.onEnd) this.onEnd(); } this.lay(); mv = true; }
    for (const t of this.tiers) if (t.p !== t.pt){ const d = t.pt - t.p; t.p = Math.abs(d) < .6 ? t.pt : t.p + d * Math.min(1, dt * 5); this.lay(); mv = true; }
    if (!this.hold && this.vy){ g.yaw += this.vy * dt; this.vy *= Math.exp(-dt * 2.6); if (Math.abs(this.vy) < .03) this.vy = 0; } const k = RM.matches ? 1 : 1 - Math.exp(-dt * 9); for (const n in g){ const d = g[n] - s[n]; if (Math.abs(d) > (n === 'yaw' || n === 'ty' ? .0006 : .04)){ s[n] += d * k; mv = true; } }
    if (this.bits.length){ const m = this._m, c = this._c; this.bits = this.bits.filter(b => (b.l -= dt * .8) > 0); this.bits.forEach((b, i) => { b.vy -= dt * 7; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; m.makeScale(b.l, b.l, b.l).setPosition(b.x, b.y, b.z); this.mB.setMatrixAt(i, m); this.mB.setColorAt(i, c.set(b.c)); }); this.mB.count = this.bits.length; this.mB.instanceMatrix.needsUpdate = true; if (this.mB.instanceColor) this.mB.instanceColor.needsUpdate = true; mv = true; } else this.mB.count = 0;
    if (!mv) return; this.n--; const a = this.flag.geometry.attributes.position; for (let j = 0; j < a.count; j++){ const x = this.f0[j * 3] ; a.setZ(j, Math.sin(x * 6 - this.now * 5) * .08 * x); } a.needsUpdate = true;
    this.shot(); this.frames.push(now); if (this.frames.length > 200) this.frames.shift(); this.onFrame && this.onFrame();
  }
  shot(){
    const s = this.s, c = this.cam, W = this.W / 2 / s.z, H = this.Hh / 2 / s.z, el = .4, ce = Math.cos(el); Object.assign(c, { left: -W, right: W, top: H, bottom: -H }); c.position.set(Math.sin(s.yaw) * ce * 40, s.ty + Math.sin(el) * 40, Math.cos(s.yaw) * ce * 40); c.lookAt(0, s.ty, 0); c.setViewOffset(this.W, this.Hh, -s.ox, -s.oy, this.W, this.Hh); c.updateMatrixWorld(); const th = s.yaw + .5; this.sun.position.set(-9 * Math.cos(th) + 9 * Math.sin(th), 14, 9 * Math.sin(th) + 9 * Math.cos(th)); this.r.render(this.sc, c);
  }
}

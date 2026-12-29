const RM = matchMedia('(prefers-reduced-motion: reduce)'), EOUT = 'cubic-bezier(.23,1,.32,1)';
const $ = () => document.getElementById('go'), ph = () => {}, haptic = () => { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} };
const anim = (el, fr, ms, o) => el && !RM.matches && el.animate ? el.animate(fr, Object.assign({ duration: ms }, o || {})) : null, done_ = a => new Promise(r => { a.onfinish = a.oncancel = r; });
const LEAF_D = 'M0 0C.12-.1.1-.22.22-.2C.3-.34.42-.34.48-.22C.6-.36.74-.3.76-.16C.9-.18 1-.08 1 0C1 .08.9.18.76.16C.74.3.6.36.48.22C.42.34.3.34.22.2C.1.22.12.1 0 0Z';
const Oak = (() => {
  const cv = document.createElement('canvas'), hit = document.createElement('button');
  cv.className = 'oakCv noswipe'; cv.setAttribute('aria-hidden', 'true');
  hit.className = 'nutHit noswipe'; hit.setAttribute('aria-label', 'מה הבא בתור?');
  const cx = cv.getContext('2d'), LEAF = new Path2D(LEAF_D), TAU = Math.PI * 2;
  const GREEN = ['#7F9B53', '#95AF60', '#6C8A48', '#ABBE6E'], DRY = ['#C9622F', '#B4532A', '#D98A45'];
  let G = 0, Gto = 0, big = false, W = 0, H = 0, dpr = 1, mode = '', raf = 0, last = 0, T = 0, seen = true;
  let trees = [], parts = [], cfg = {}, pend = new Set(), sun = 0, sunV = 0, sunTo = 0, key = '', drag = null, press = 0;
  const nut = { x: 0, y: 0, vx: 0, vy: 0, r: 20, rot: 0, sq: 0, sv: 0, held: false, idle: 0, blink: 2, gx: 0, gy: 0, ok: false, hitCd: 0, say: 0 };
  const rng = s => { let x = (s * 7919 + 17) % 2147483647; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ground = x => G - 26 - 8 * Math.sin((x / W) * 3.6 + .5);

  /* branches in a unit space: trunk foot at 0,0, height 1; tips carry the leaves */
  function grow(seed, depth){
    const R = rng(seed), br = [];
    (function add(p, rel, len, w, d){
      const i = br.length; br.push({ p: p, rel: rel, len: len, w: w, d: d, tip: false, a: 0, x: 0, y: 0, L: [] });
      if (d >= depth - 1) br[i].tip = true;
      if (d === depth) return;
      const side = R() < .5 ? 1 : -1, spread = d === 0 ? .62 : .5;
      add(i, side * (spread * (.75 + R() * .4)), len * (.72 + R() * .12), w * .66, d + 1);
      add(i, -side * (spread * (.6 + R() * .5)), len * (.68 + R() * .16), w * .6, d + 1);
      if (d === 1 || (d === 0 && R() < .8)) add(i, (R() - .5) * .3, len * .7, w * .5, Math.min(depth, d + 2));
    })(-1, (R() - .5) * .06, 1, 1, 0);
    pose(br, 0, 0);
    let top = 0; br.forEach(b => top = Math.min(top, b.y));
    const k = -1 / top; br.forEach(b => { b.len *= k; });
    const tips = br.filter(b => b.tip), ord = tips.map((b, i) => [R(), i]).sort((a, b) => a[0] - b[0]);
    tips.forEach((b, i) => { b.o = ord[i][1]; b.i = i; for (let j = 0; j < 7; j++) b.L.push([R() * TAU, .01 + R() * .038, .058 + R() * .036, Math.floor(R() * 4), R() * TAU]); });
    pose(br, 0, 0);
    return { br: br, tips: tips };
  }
  function pose(br, bend, wind){
    for (const b of br){
      const q = b.p < 0 ? { a: -Math.PI / 2, x: 0, y: 0 } : br[b.p];
      b.a = q.a + b.rel + bend * (.12 + .1 * b.d) + wind * b.d * (1 + .5 * Math.sin(b.len * 90 + b.d));
      b.x = q.x + Math.cos(b.a) * b.len; b.y = q.y + Math.sin(b.a) * b.len;
      b.x0 = q.x; b.y0 = q.y;
    }
  }
  /* one tree: every task owns a whole bough, so an open task is a bare bough. Forest: scattered */
  function slotIx(t, b){ const n = t.slots.length, m = t.geo.tips.length; return t.small || n > m ? b.o % n : Math.floor(b.i * n / m); }
  function slotOf(t, b){ return t.slots.length ? t.slots[slotIx(t, b)] : null; }
  function leaf(c, x, y, a, s, col){ c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = col; c.fill(LEAF); c.restore(); }
  function paintTree(c, t, bend, wind, time){
    if (t.wait > 0) return; const s = t.size, g = t.g; pose(t.geo.br, bend, wind);
    c.save(); c.translate(t.x, t.y); c.scale(1, 1);
    c.lineCap = 'round'; c.strokeStyle = t.fade ? '#6F6A50' : '#9A7B55';
    const b0 = t.geo.br[0], w0 = s * .037 * g, ux = b0.x * s * g, uy = b0.y * s * g;
    c.fillStyle = c.strokeStyle; c.beginPath(); c.moveTo(-w0 * 2.1, 2); c.quadraticCurveTo(-w0 * .95, uy * .12, ux - w0 * .9, uy); c.lineTo(ux + w0 * .9, uy); c.quadraticCurveTo(w0 * .95, uy * .12, w0 * 2.1, 2); c.quadraticCurveTo(0, 5, -w0 * 2.1, 2); c.fill();
    for (const b of t.geo.br){
      if (b === b0) continue;
      c.lineWidth = Math.max(.8, b.w * s * .075 * g);
      c.beginPath(); c.moveTo(b.x0 * s * g, b.y0 * s * g); c.lineTo(b.x * s * g, b.y * s * g); c.stroke();
    }
    for (const b of t.geo.tips){
      const q = slotOf(t, b); if (!q) continue;
      const bx = b.x * s * g, by = b.y * s * g;
      if (q.g > .02) for (let j = 0; j < (t.small ? 5 : 7); j++){
        const L = b.L[j], fl = Math.sin(time * 1.7 + L[4]) * .12 + bend * .4;
        leaf(c, bx + Math.cos(L[0]) * L[1] * s, by + Math.sin(L[0]) * L[1] * s, L[0] + fl, L[2] * s * 1.12 * q.g * g, GREEN[L[3]]);
      }
      if (q.s === 'late' && q.g < .5) for (let j = 0; j < 2; j++){
        const L = b.L[j], tr = Math.sin(time * 9 + L[4]) * .08;
        leaf(c, bx, by, Math.PI / 2 + (j - .5) * .7 + tr + bend, L[2] * s * .95 * (1 - q.g) * g, DRY[(L[3] + j) % 3]);
      }
      if (q.s === 'open' && q.g < .5){ c.fillStyle = '#8E9A6C'; c.beginPath(); c.arc(bx, by, (t.small ? 1 : 2.1) * g, 0, TAU); c.fill(); }
    }
    c.restore();
  }
  function sprite(t){
    const s = t.size, k = dpr, w = s * 2.1, h = s * 1.35, o = document.createElement('canvas');
    o.width = Math.ceil(w * k); o.height = Math.ceil(h * k);
    const c = o.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0);
    const X = t.x, Y = t.y, G = t.g; t.x = w / 2; t.y = h - 4; t.g = 1; paintTree(c, t, 0, 0, 0); t.x = X; t.y = Y; t.g = G;
    t.sp = o; t.sw = w; t.sh = h;
  }

  function size(){
    const b = cv.parentNode; if (!b) return false;
    const w = b.clientWidth, h = b.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (!w || !h) return false;
    if (w === W && h === H && d === dpr) return false;
    W = w; H = h; dpr = d; cv.width = W * d; cv.height = H * d;
    return true;
  }
  function placeSolo(t, now){ t.tx = big ? W * .5 : W * .33; t.ts = big ? Math.min(G * .52, W * .74) : Math.min(Gto * .47, W * .47, 330); if (now || !t.x){ t.x = t.tx; t.size = t.ts; G = Gto; } t.y = ground(t.x) + 5; }
  const full = t => t.fut ? .8 : .7 + .36 * t.p / 100;
  function placeForest(){
    const n = trees.length, two = n > 8;
    trees.forEach((t, i) => {
      if (two){
        const col = t.col, row = t.row, cw = (W - 16) / 5;
        t.x = W - 8 - cw * (col + .5) + (row % 2 ? 1 : -1) * cw * .22; t.size = (46 + row * 4) * full(t);
        t.y = H * .47 + row * (H * .148);
      } else {
        const cw = (W - 12) / n; t.x = W - 6 - cw * (i + .5); t.size = Math.min(cw * 1.05, H * .56, 128) * full(t);
        t.y = H - 36 + (i % 2 ? -10 : 4);
      }
      sprite(t);
    });
  }
  function home(){ return W * .76; }

  function mount(box, m, c){
    if (!box) return;
    box.insertBefore(cv, box.firstChild);
    const fresh = size() || mode !== m; mode = m; cfg = c;
    if (m === 'solo'){
      box.appendChild(hit); hit.style.display = c.nut === false ? 'none' : '';
      if (key !== m + c.key || !trees.length){
        const t = { geo: grow(c.seed, 5), g: RM.matches ? 1 : (key.indexOf('solo') === 0 ? .92 : .25), gv: 0, bend: 0, bv: 0, slots: [], seed: c.seed };
        trees = [t]; key = m + c.key; parts = []; pend.clear();
        t.slots = c.slots.map((q, i) => ({ id: q.id, s: q.s, g: RM.matches && q.s === 'done' ? 1 : 0, v: 0, wait: .15 + i * .045 }));
      } else {
        const old = {}; trees[0].slots.forEach(q => old[q.id] = q);
        trees[0].slots = c.slots.map(q => { const o = old[q.id] || { id: q.id, g: 0, v: 0, wait: 0 }; o.s = q.s; if (RM.matches) o.g = q.s === 'done' ? 1 : 0; return o; });
      }
      placeSolo(trees[0], RM.matches);
      if (fresh || !nut.ok){ nut.x = home(); nut.y = ground(nut.x) - nut.r; nut.vx = nut.vy = 0; nut.ok = true; if (!RM.matches && c.nut !== false){ nut.y = -30; nut.sq = 0; } }
    } else {
      hit.remove();
      const k = m + c.key;
      if (key !== k || fresh){
        trees = c.trees.map((t, i) => {
          const n = 30, done = Math.round(t.p / 100 * n), late = t.late ? Math.max(1, Math.round(t.late / t.total * n)) : 0;
          const slots = []; for (let j = 0; j < n; j++) slots.push({ s: j < done ? 'done' : j < done + late ? 'late' : 'open', g: j < done ? 1 : 0, v: 0, wait: 0 });
          return Object.assign({}, t, { geo: grow(31 + i * 13, 4), small: true, slots: slots, g: RM.matches ? 1 : 0, gv: 0, wait: i * .035, bend: 0, bv: 0, fade: t.fut });
        });
        key = k; parts = []; placeForest();
      }
    }
    sunTo = c.sun; if (RM.matches) sun = sunTo;
    seen = true; if (io){ io.disconnect(); io.observe(box); }
    draw(); wake();
  }
  const io = window.IntersectionObserver ? new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }) : null;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  window.addEventListener('resize', () => { if (cv.isConnected && size()){ if (mode === 'solo') placeSolo(trees[0], true); else placeForest(); nut.x = clamp(nut.x, nut.r, W - nut.r); wake(); } });
  function wake(){ if (raf || !cv.isConnected) return; last = 0; raf = requestAnimationFrame(tick); }
  function tick(now){
    raf = 0; if (!cv.isConnected || document.hidden || !seen) return;
    const dt = last ? Math.min(.033, (now - last) / 1000) : .016; last = now; T += dt;
    step(dt); draw();
    if (!RM.matches || nut.held) raf = requestAnimationFrame(tick);
  }
  function shed(t, n, dry){
    if (RM.matches) return;
    const pool = t.geo.tips.filter(b => { const q = slotOf(t, b); return q && (dry ? q.s === 'late' : q.g > .5); });
    for (let i = 0; i < n && pool.length; i++){
      const b = pool[Math.floor(Math.random() * pool.length)];
      parts.push({ k: 'leaf', x: t.x + b.x * t.size, y: t.y + b.y * t.size, vx: (Math.random() - .5) * 60, vy: -20 - Math.random() * 40, a: Math.random() * TAU, va: (Math.random() - .5) * 5, s: t.size * .07 + 3, c: dry ? DRY[i % 3] : GREEN[i % 4], life: 3.4, ph: Math.random() * 6 });
    }
    if (parts.length > 90) parts.splice(0, parts.length - 90);
  }
  function rain(){
    if (RM.matches || !trees[0]) return;
    const t = trees[0];
    for (let i = 0; i < 16; i++) parts.push({ k: 'nut', x: t.x + (Math.random() - .5) * t.size * .9, y: t.y - t.size * (.5 + Math.random() * .4), vx: (Math.random() - .5) * 190, vy: -140 - Math.random() * 160, a: Math.random() * TAU, va: (Math.random() - .5) * 9, s: 5 + Math.random() * 3, life: 5, wait: i * .05 });
    nut.vy = -620; t.bv += 3;
  }
  function step(dt){
    const kk = 1 - Math.exp(-dt * 5.5); G += (Gto - G) * kk; if (mode === 'solo' && trees[0]){ const q = trees[0]; q.x += (q.tx - q.x) * kk; q.size += (q.ts - q.size) * kk; q.y = ground(q.x) + 5; }
    sunV += ((sunTo - sun) * 26 - sunV * 9) * dt; sun += sunV * dt;
    for (const t of trees){
      if (t.wait > 0){ t.wait -= dt; continue; }
      t.gv += ((1 - t.g) * 120 - t.gv * 13) * dt; t.g += t.gv * dt;
      const to = drag && drag.t === t ? drag.b : 0;
      t.bv += ((to - t.bend) * 95 - t.bv * (drag ? 14 : 4.2)) * dt; t.bend = clamp(t.bend + t.bv * dt, -1.6, 1.6);
      if (mode === 'solo') for (const q of t.slots){
        if (q.wait > 0){ q.wait -= dt; continue; }
        const want = q.s === 'done' && !pend.has(q.id) ? 1 : 0;
        q.v += ((want - q.g) * 170 - q.v * 13) * dt; q.g = Math.max(0, q.g + q.v * dt);
      }
    }
    for (const p of parts){
      if (p.wait > 0){ p.wait -= dt; continue; }
      p.life -= dt;
      const gy = ground(p.x);
      if (p.k === 'leaf'){ p.vy += 90 * dt; p.vy *= .985; p.x += (p.vx + Math.sin(T * 3 + p.ph) * 34) * dt; p.y += p.vy * dt; p.a += p.va * dt; p.vx *= .985; if (p.y > gy + 4){ p.y = gy + 4; p.va = 0; p.vy = 0; p.vx = 0; p.life = Math.min(p.life, 1.1); p.ph = -T * 3; } }
      else { p.vy += 1100 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.x < 6 || p.x > W - 6){ p.vx *= -.7; p.x = clamp(p.x, 6, W - 6); } if (p.y > gy - p.s * .6){ p.y = gy - p.s * .6; p.vy *= -.46; p.vx *= .8; p.va *= .6; } }
    }
    parts = parts.filter(p => p.life > 0);
    if (mode === 'solo' && cfg.nut !== false) stepNut(dt);
  }
  function stepNut(dt){
    const n = nut, t = trees[0]; n.hitCd -= dt; n.blink -= dt; if (n.blink < -.13) n.blink = 1.8 + Math.random() * 3;
    if (n.held){
      const dx = n.px - n.x, dy = n.py - n.y; n.vx = dx * 22; n.vy = dy * 22; n.x += n.vx * dt; n.y += n.vy * dt;
      n.rot += (clamp(n.vx * .0009, -.5, .5) - n.rot) * .2; n.sq += (clamp(Math.hypot(dx, dy) * .006, 0, .3) - n.sq) * .3; n.sv = 0;
    } else {
      n.vy += 1750 * dt; n.x += n.vx * dt; n.y += n.vy * dt;
      const g = ground(n.x) - n.r * .96;
      if (n.x < n.r || n.x > W - n.r){ n.x = clamp(n.x, n.r, W - n.r); n.vx *= -.62; n.sv += 3; }
      if (n.y < n.r * .8 && n.vy < 0 && n.free){ n.y = n.r * .8; n.vy *= -.4; }
      if (n.y >= g){
        const v = n.vy; n.y = g;
        if (v > 160){ n.vy = -v * .42; n.sv -= clamp(v * .011, 0, 8); if (v > 700) haptic(); } else n.vy = 0;
        n.vx *= .82; n.free = false;
        if (Math.abs(n.vy) < 1){
          n.idle += dt; n.rot *= .8;
          const off = home() - n.x;
          if (Math.abs(off) > 14 && n.idle > .7){ n.vy = -330; n.vx = clamp(off * 2.4, -170, 170); n.idle = .3; }
          else if (cfg.mood === 'happy' && n.idle > 1.6){ n.vy = -300; n.idle = 0; }
          else if (n.idle > 7){ n.vy = -190; n.idle = 0; }
        }
      } else n.rot += n.vx * .0022 * dt * 12;
      if (n.hitCd < 0 && Math.hypot(n.vx, n.vy) > 330){
        const cy = t.y - t.size * .62;
        if (Math.hypot(n.x - t.x, n.y - cy) < t.size * .36){ n.hitCd = .5; t.bv += clamp(n.vx * .008, -9, 9); shed(t, 7); shed(t, 3, true); n.vx *= .45; haptic(); }
      }
    }
    n.sv += (-n.sq * 330 - n.sv * 13) * dt; if (!n.held) n.sq = clamp(n.sq + n.sv * dt, -.4, .4);
    hit.style.transform = 'translate(' + (n.x - 32).toFixed(1) + 'px,' + (n.y - 34).toFixed(1) + 'px)';
  }
  function draw(){
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    const sx = mode === 'solo' ? W * .5 : W * .5, sy = G - 14 - sun * G * .42, sr = mode === 'solo' ? 19 : 18;
    const gl = cx.createRadialGradient(sx, sy, 4, sx, sy, W * .62), a = .12 + .34 * clamp(sun, 0, 1);
    gl.addColorStop(0, 'rgba(240,160,80,' + a.toFixed(3) + ')'); gl.addColorStop(1, 'rgba(240,160,80,0)');
    cx.fillStyle = gl; cx.fillRect(0, 0, W, H);
    if (sy < W * .62){ const f = Math.min(150, sy), k = cx.createLinearGradient(0, 0, 0, f); [0, .06, .22, .5, .78, .94, 1].forEach((o, i) => k.addColorStop(i / 6, 'rgba(0,0,0,' + o + ')')); cx.globalCompositeOperation = 'destination-in'; cx.fillStyle = k; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'source-over'; } /* the glow fades before the top edge, or it ends in a line under the clock */
    cx.fillStyle = sun > .85 ? '#F2B45E' : '#E9843F'; cx.beginPath(); cx.arc(sx, sy, sr, 0, TAU); cx.fill();
    if (mode === 'solo'){
      hill('#285240', 17, 2.4, 2.2); trees.forEach(t => t.wait > 0 || paintShadow(t.x, t.y, t.size * .3 * t.g)); hill('#3B6B51', 0, 0, 0);
      trees.forEach(t => paintTree(cx, t, t.bend, Math.sin(T * .9) * .012 + Math.sin(T * 2.3) * .005, T));
    } else {
      cx.fillStyle = '#2F5C46'; cx.beginPath(); cx.moveTo(0, H); const top = trees.length > 8 ? H * .36 : H - 60;
      for (let x = 0; x <= W; x += 10) cx.lineTo(x, top + 9 * Math.sin(x / W * 5 + 1)); cx.lineTo(W, H); cx.fill();
      trees.slice().sort((p, q) => p.y - q.y).forEach(t => {
        if (t.g < .02) return;
        paintShadow(t.x, t.y, t.size * .28 * t.g);
        cx.save(); cx.translate(t.x, t.y); cx.transform(1, 0, -(t.bend * .35 + Math.sin(T * 1.1 + t.x * .05) * .018), 1, 0, 0); cx.scale(t.g, t.g);
        cx.drawImage(t.sp, -t.sw / 2, -t.sh + 4, t.sw, t.sh); cx.restore();
      });
      cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.strokeStyle = '#2C3B23'; cx.lineWidth = 4; cx.font = '700 ' + (trees.length > 8 ? 12 : 14) + 'px Heebo,sans-serif';
      trees.forEach(t => { cx.strokeText(t.label, t.x, t.y + 15); cx.fillStyle = t.late ? '#FFC3A6' : '#F2EEE2'; cx.fillText(t.label, t.x, t.y + 15); });
    }
    for (const p of parts){ if (p.wait > 0) continue; cx.globalAlpha = clamp(p.life, 0, 1); if (p.k === 'leaf') leaf(cx, p.x, p.y, p.a, p.s, p.c); else { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); body(p.s); cx.restore(); } cx.globalAlpha = 1; }
    if (mode === 'solo' && cfg.nut !== false) drawNut();
  }
  function hill(col, up, f, ph){ cx.fillStyle = col; cx.beginPath(); cx.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) cx.lineTo(x, up ? G - 26 - up - 9 * Math.sin(x / W * f * 2 + ph) : ground(x)); cx.lineTo(W, H); cx.fill(); }
  function paintShadow(x, y, r){ cx.fillStyle = 'rgba(20,28,14,.28)'; cx.beginPath(); cx.ellipse(x, y + 1, r, r * .16, 0, 0, TAU); cx.fill(); }
  function body(r){
    cx.fillStyle = '#C98B4C'; cx.beginPath(); cx.moveTo(-r * .86, -r * .25); cx.bezierCurveTo(-r * .92, r * .55, -r * .35, r * .88, 0, r * 1.06); cx.bezierCurveTo(r * .35, r * .88, r * .92, r * .55, r * .86, -r * .25); cx.fill();
    cx.fillStyle = 'rgba(255,226,180,.3)'; cx.beginPath(); cx.ellipse(-r * .48, r * .2, r * .13, r * .36, .2, 0, TAU); cx.fill();
    cx.strokeStyle = '#5E4128'; cx.lineWidth = r * .16; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(0, -r * .9); cx.quadraticCurveTo(r * .04, -r * 1.12, r * .16, -r * 1.24); cx.stroke();
    cx.fillStyle = '#7A5636'; cx.beginPath(); cx.moveTo(-r * 1.02, -r * .2); cx.bezierCurveTo(-r * 1.02, -r * 1.2, r * 1.02, -r * 1.2, r * 1.02, -r * .2); cx.quadraticCurveTo(0, -r * .02, -r * 1.02, -r * .2); cx.fill();
  }
  function drawNut(){
    const n = nut, r = n.r, m = cfg.mood, gy = ground(n.x), hgt = clamp((gy - n.y) / 160, 0, 1);
    paintShadow(n.x, gy, r * (1 - hgt * .5));
    cx.save(); cx.translate(n.x, n.y + r); cx.scale(1 - n.sq * .7, 1 + n.sq); cx.translate(0, -r); cx.rotate(n.rot); body(r);
    cx.strokeStyle = 'rgba(50,32,18,.35)'; cx.lineWidth = 1; for (let i = -2; i <= 2; i++){ cx.beginPath(); cx.moveTo(i * r * .34, -r * .22); cx.quadraticCurveTo(i * r * .3, -r * .6, i * r * .12, -r * .88); cx.stroke(); }
    const fly = n.held || Math.hypot(n.vx, n.vy) > 420, shut = n.blink < 0 && !fly, e = fly ? r * .23 : r * .18;
    const look = Math.atan2(n.gy - n.y, n.gx - n.x), far = n.gx ? 1 : 0;
    [-1, 1].forEach(s => {
      const ex = s * r * .33, ey = r * .14;
      if (shut || (m === 'happy' && !fly)){ cx.strokeStyle = '#2A1B0E'; cx.lineWidth = 2; cx.beginPath(); if (shut){ cx.moveTo(ex - e * .8, ey); cx.lineTo(ex + e * .8, ey); } else cx.arc(ex, ey + 2, e * .8, Math.PI * 1.1, Math.PI * 1.9); cx.stroke(); return; }
      cx.fillStyle = '#FFF9EC'; cx.beginPath(); cx.arc(ex, ey, e, 0, TAU); cx.fill();
      cx.fillStyle = '#2A1B0E'; cx.beginPath(); cx.arc(ex + Math.cos(look) * e * .35 * far, ey + Math.sin(look) * e * .35 * far, e * .55, 0, TAU); cx.fill();
      if (m === 'worry' && !fly){ cx.strokeStyle = '#2A1B0E'; cx.lineWidth = 1.7; cx.beginPath(); cx.moveTo(ex - s * e * 1.0, ey - e * 1.65); cx.lineTo(ex + s * e * 1.0, ey - e * 1.15); cx.stroke(); }
    });
    cx.strokeStyle = '#2A1B0E'; cx.fillStyle = '#2A1B0E'; cx.lineWidth = 1.8; cx.beginPath();
    if (fly){ cx.ellipse(0, r * .58, r * .1, r * .14, 0, 0, TAU); cx.fill(); }
    else if (m === 'worry'){ cx.arc(0, r * .68, r * .13, Math.PI * 1.15, Math.PI * 1.85); cx.stroke(); }
    else { cx.arc(0, r * .44, r * .17, .25, Math.PI - .25); cx.stroke(); }
    cx.restore();
  }

  /* ---- touch: pick up the acorn, bend the tree ---- */
  const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  hit.addEventListener('pointerdown', e => {
    e.preventDefault(); const p = at(e); nut.held = true; nut.pid = e.pointerId; nut.px = p[0]; nut.py = p[1]; nut.far = 0; nut.t0 = performance.now(); nut.h = [[p[0], p[1], nut.t0]]; press = p; hit.classList.add('grab'); cv.parentNode.classList.add('held'); haptic(); wake();
  });
  window.addEventListener('pointermove', e => {
    if (!cv.isConnected) return;
    const p = at(e); nut.gx = p[0]; nut.gy = p[1];
    if (nut.held && e.pointerId === nut.pid){
      nut.px = clamp(p[0], 10, W - 10); nut.py = clamp(p[1], 6, G - 20); nut.far = Math.max(nut.far, Math.hypot(p[0] - press[0], p[1] - press[1]));
      nut.h.push([p[0], p[1], performance.now()]); if (nut.h.length > 6) nut.h.shift();
    }
  });
  const drop = e => {
    if (!nut.held || e.pointerId !== nut.pid) return;
    nut.held = false; nut.idle = 0; hit.classList.remove('grab'); setTimeout(() => cv.parentNode && cv.parentNode.classList.remove('held'), 900);
    if (nut.far < 8){ nut.vx = 0; nut.vy = -430; nut.free = false; if (e.type === 'pointerup' && cfg.onNext){ ph('acorn_next'); cfg.onNext(); } wake(); return; }
    const a = nut.h[0], b = nut.h[nut.h.length - 1], d = Math.max(.016, (performance.now() - a[2]) / 1000);
    nut.vx = clamp((b[0] - a[0]) / d, -1500, 1500); nut.vy = clamp((b[1] - a[1]) / d, -1500, 1500); nut.free = true;
    ph('acorn_throw'); wake();
  };
  window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
  hit.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && cfg.onNext){ e.preventDefault(); nut.vy = -430; cfg.onNext(); wake(); } });
  function near(p){ let best = null, bd = 1e9; trees.forEach(t => { const d = Math.hypot(p[0] - t.x, (p[1] - (t.y - t.size * .45)) * .8); if (d < bd && d < Math.max(34, t.size * .55)){ bd = d; best = t; } }); return best; }
  cv.addEventListener('pointerdown', e => { const p = at(e), t = near(p); if (!t) return; drag = { t: t, x: p[0], y: p[1], b: 0, id: e.pointerId, far: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (err) {} wake(); });
  cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const p = at(e), d = p[0] - drag.x; drag.far = Math.max(drag.far, Math.abs(d), Math.abs(p[1] - drag.y)); drag.b = clamp(d / drag.t.size * 1.5, -1.2, 1.2); });
  const let_ = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
    if (d.far > 14){ if (Math.abs(d.b) > .35){ shed(d.t, 6); shed(d.t, 2, true); haptic(); } return; }
    if (e.type !== 'pointerup') return;
    d.t.bv += (d.x < d.t.x ? 1 : -1) * 5; shed(d.t, mode === 'solo' ? 4 : 2); haptic();
    if (cfg.onPick) setTimeout(() => cfg.onPick(d.t.id), RM.matches ? 0 : 260);
  };
  cv.addEventListener('pointerup', let_); cv.addEventListener('pointercancel', let_);

  /* ---- a finished task: the leaf leaves the check box and lands on its branch ---- */
  function send(id, from, all){
    const land = () => { pend.delete(id); const t = trees[0]; if (mode === 'solo' && t){ const q = t.slots.find(s => s.id === id); if (q){ q.v = 9; q.wait = 0; } t.bv += .9; if (all) rain(); } haptic(); wake(); };
    if (RM.matches || !from) return land();
    pend.add(id);
    let to = null;
    if (cv.isConnected && mode === 'solo' && trees[0]){
      const t = trees[0], i = t.slots.findIndex(s => s.id === id), tip = t.geo.tips.find(b => i >= 0 && slotIx(t, b) === i), b = cv.getBoundingClientRect();
      if (tip && scrollY < 150) to = [b.left + t.x + tip.x * t.size, Math.max(24, b.top + t.y + tip.y * t.size)];
    }
    const bar = !to; if (bar){ const m = $('miniLogo').getBoundingClientRect(); to = [m.left + m.width / 2, m.top + m.height / 2]; }
    const el = document.createElement('div'); el.className = 'flyLeaf';
    el.innerHTML = '<svg viewBox="-.05 -.4 1.1 .8" width="30" height="22"><path d="' + LEAF_D + '" fill="#6C8A48"/></svg>';
    document.body.appendChild(el);
    const mx = (from[0] + to[0]) / 2 + (from[0] > innerWidth / 2 ? -90 : 90), my = Math.min(from[1], to[1]) - 10, fr = [];
    for (let i = 0; i <= 20; i++){ const u = i / 20, v = 1 - u; const x = v * v * from[0] + 2 * v * u * mx + u * u * to[0], y = v * v * from[1] + 2 * v * u * my + u * u * to[1]; fr.push({ transform: 'translate(' + (x - 15) + 'px,' + (y - 11) + 'px) rotate(' + (Math.sin(u * 7) * 55 - u * 200) + 'deg) scale(' + (i ? 1.15 - .45 * u : .3) + ')' }); }
    const a = el.animate(fr, { duration: 760, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' });
    done_(a).then(() => { el.remove(); land(); if (bar) anim($('miniLogo'), [{ transform: 'scale(1.35)' }, { transform: 'none' }], 320, { easing: EOUT }); });
  }
  function fall(id){
    const t = trees[0]; if (mode !== 'solo' || !t) return; const i = t.slots.findIndex(s => s.id === id), tip = t.geo.tips.find(b => i >= 0 && slotIx(t, b) === i);
    if (tip && !RM.matches) for (let j = 0; j < 5; j++) parts.push({ k: 'leaf', x: t.x + tip.x * t.size, y: t.y + tip.y * t.size, vx: (Math.random() - .5) * 70, vy: -30, a: j, va: 3, s: t.size * .08, c: GREEN[j % 4], life: 3, ph: j });
    t.bv -= .8; wake();
  }
  /* the opening: an acorn drops, a full oak bursts out of it, then the wind leaves only what was really done */
  function open(c){
    big = true; G = Gto = H * .8; key = ''; mount(cv.parentNode, 'solo', Object.assign({}, c, { slots: c.slots.map(q => ({ id: q.id, s: 'done' })) }));
    const t = trees[0]; placeSolo(t, true); t.g = 0; t.wait = .62; t.slots.forEach((q, i) => { q.g = 0; q.wait = .72 + i * .05; });
    nut.x = W * .5; nut.y = -20; nut.vx = 0; nut.vy = 420; nut.idle = 0; nut.free = false;
    setTimeout(() => { if (big && !nut.held){ nut.vy = -640; nut.vx = W * .5; nut.idle = -9; } }, 640);
  }
  function settle(c, g){ big = false; Gto = g; nut.idle = .3; const t = trees[0]; if (!t) return; if (!RM.matches){ t.bv += 2.4; const gone = c.slots.filter(q => q.s !== 'done').length; shed(t, Math.min(26, gone * 5)); } mount(cv.parentNode, 'solo', c); }
  function floor(g){ Gto = g; if (!big && trees[0]) placeSolo(trees[0], RM.matches); wake(); }
  return { open: open, settle: settle, floor: floor, put: b => { b.appendChild(cv); size(); G = Gto = Gto || H * .5; }, mount: mount, send: send, fall: fall, isHeld: () => nut.held, shot: () => { try { return cv.isConnected && W ? cv.toDataURL() : ''; } catch (e) { return ''; } }, run: n => { for (let i = 0; i < n; i++){ T += .016; step(.016); } draw(); }, dbg: () => ({ nut: nut, trees: trees, parts: parts.length, mode: mode, W: W, H: H }) };
})();

export { Oak, RM };

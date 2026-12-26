/* play.js: the playful layer.
   - the scene in the greeting answers a tap, in a different way on every site (data-kind)
   - light and dark change in a circle that grows from the button
   - window.Play.go(x, y) runs the same motion from anywhere in the app
   Everything stops for reduced motion and for "stop animations" in the accessibility menu. */
(() => {
  'use strict';
  const me = document.currentScript, root = document.documentElement;
  const KIND = me.dataset.kind || 'toss', ITEMS = (me.dataset.items || '✨').split(',');
  const HERO = '.t-scene, .sk-scene, .mk-scene';
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => RM.matches || root.classList.contains('nk-still') || root.classList.contains('a11y-still') || root.classList.contains('no-motion');
  const EN = () => (root.lang || '').startsWith('en');
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

  /* ---------- the stage: one canvas over the page, alive only while something moves ---------- */
  let cv, ctx, bits = [], raf = 0, last = 0;
  const cache = {};
  function sprite(ch, size) {
    const k = ch + size, dpr = Math.min(2, devicePixelRatio || 1);
    if (cache[k]) return cache[k];
    const c = document.createElement('canvas'), s = Math.ceil(size * 1.5 * dpr);
    c.width = c.height = s;
    const x = c.getContext('2d'); x.font = `${size * dpr}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = getComputedStyle(document.body).color; x.fillText(ch, s / 2, s / 2 + size * dpr * .06);
    return cache[k] = c;
  }
  function note(color, size) {
    const k = color + size; if (cache[k]) return cache[k];
    const c = document.createElement('canvas'); c.width = c.height = size * 2; const x = c.getContext('2d');
    x.fillStyle = color; x.beginPath(); x.moveTo(6, 6); x.lineTo(size * 2 - 6, 6); x.lineTo(size * 2 - 6, size * 2 - 22); x.lineTo(size * 2 - 22, size * 2 - 6); x.lineTo(6, size * 2 - 6); x.fill();
    x.fillStyle = 'rgba(60,40,20,.16)'; x.beginPath(); x.moveTo(size * 2 - 6, size * 2 - 22); x.lineTo(size * 2 - 22, size * 2 - 22); x.lineTo(size * 2 - 22, size * 2 - 6); x.fill();
    x.fillRect(16, 20, size * 2 - 40, 4); x.fillRect(16, 32, size * 1.1, 4);
    return cache[k] = c;
  }
  const img = (it, size) => it[0] === '#' ? note(it, size) : sprite(it, size);

  function frame(t) {
    const dt = Math.min(.04, (t - last) / 1000 || .016); last = t;
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    bits = bits.filter(b => (b.t += dt) < b.life && b.x > -120 && b.x < W + 120 && b.y < H + 120);
    for (const b of bits) {
      if (b.t < 0) continue;
      b.vy += (b.g || 0) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.sway) b.x += Math.cos(b.t * b.sway + b.ph) * b.amp * dt;
      if (b.floor && b.y > b.floor && b.vy > 0) { b.y = b.floor; b.vy *= -b.bounce; b.vx *= .82; b.vr = b.vx / (b.size * .5); if (Math.abs(b.vy) < 40) { b.vy = 0; b.g = 0; } }
      b.r = b.face ? Math.atan2(b.vy, b.vx) + b.face : b.r + b.vr * dt;
      const grow = Math.min(1, b.t / .18), left = b.life - b.t, s = b.size * 1.5 * (b.swell ? 1 + b.t * b.swell : 1) * (.4 + .6 * grow);
      ctx.save(); ctx.globalAlpha = Math.min(1, left / .5) * Math.min(1, grow + .2) * (b.o || 1);
      ctx.translate(b.x, b.y + (b.hop ? -Math.abs(Math.sin(b.t * 9 + b.ph)) * b.hop : 0)); ctx.rotate(b.r); if (b.flip) ctx.scale(-1, 1);
      ctx.drawImage(b.img, -s / 2, -s / 2, s, s); ctx.restore();
    }
    if (bits.length) raf = requestAnimationFrame(frame); else { raf = 0; cv.remove(); }
  }
  function add(list) {
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'pl-stage'; cv.setAttribute('aria-hidden', 'true'); ctx = cv.getContext('2d'); }
    list.forEach(b => { b.t = -(b.wait || 0); b.life = b.life || 2.6; b.r = b.r || 0; b.vr = b.vr || 0; b.vx = b.vx || 0; b.vy = b.vy || 0; b.ph = Math.random() * 6; b.img = img(b.it, b.size); });
    bits = bits.concat(list).slice(-90);
    if (!cv.isConnected) document.body.append(cv);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  /* ---------- one motion per site ---------- */
  const many = (n, f) => Array.from({ length: n }, (_, i) => ({ it: ITEMS[i % ITEMS.length], ...f(i, n) }));
  const KINDS = {
    // caps are thrown up and fall back
    toss: (x, y) => many(14, () => ({ x: x + rnd(-40, 40), y, size: rnd(26, 40), vx: rnd(-190, 190), vy: rnd(-820, -520), g: 1150, vr: rnd(-7, 7), wait: rnd(0, .18), life: 2.4 })),
    // round things drop, bounce and roll
    bounce: (x, y) => { const f = Math.min(innerHeight - 24, y + 260); return many(13, () => ({ x: x + rnd(-50, 50), y, size: rnd(26, 38), vx: rnd(-280, 280), vy: rnd(-520, -240), g: 1500, vr: rnd(-5, 5), floor: f, bounce: rnd(.5, .68), wait: rnd(0, .25), life: 3 })); },
    // paper sways its way down
    flutter: (x, y) => many(14, () => ({ x: x + rnd(-190, 190), y: y + rnd(-130, -40), size: rnd(24, 34), vx: rnd(-20, 20), vy: rnd(70, 130), sway: rnd(2.4, 3.6), amp: rnd(80, 140), vr: rnd(-1.4, 1.4), r: rnd(-.5, .5), wait: rnd(0, .6), life: 3 })),
    // bubbles and hearts rise
    rise: (x, y) => many(16, () => ({ x: x + rnd(-130, 130), y: y + rnd(-10, 60), size: rnd(20, 36), vy: rnd(-190, -100), sway: rnd(2, 4), amp: rnd(30, 70), vr: rnd(-.5, .5), wait: rnd(0, .7), life: rnd(1.8, 2.8) })),
    // paper planes leave in long curves
    planes: (x, y) => many(9, (i, n) => { const side = i % 2 ? 1 : -1; return { x, y: y + rnd(-20, 20), size: rnd(26, 40), vx: side * rnd(240, 420), vy: rnd(40, 130), g: -rnd(170, 330), face: Math.PI / 4, wait: i * .09, life: 3 }; }),
    // a line of buses crosses the screen
    drive: (x, y) => { const rtl = root.dir !== 'ltr'; return many(5, i => ({ x: rtl ? innerWidth + 60 : -60, y: Math.min(innerHeight - 40, y + 70), size: 46, vx: (rtl ? -1 : 1) * Math.max(420, innerWidth * .42), hop: 5, flip: !rtl, wait: i * .2, life: 5 })); },
    // sound notes go out in rings
    ring: (x, y) => many(20, (i, n) => { const a = i / (n / 2) * Math.PI * 2, w = i < n / 2 ? 0 : .32, v = 190; return { x, y, size: 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v, wait: w, swell: .25, life: 1.7 }; }),
    // three coins, three even ways
    split: (x, y) => many(15, i => { const lane = i % 3 - 1; return { x, y: y - 10, size: 28, vx: lane * 210 + rnd(-14, 14), vy: -430 + rnd(-20, 20), g: 1000, vr: 6 * (lane || 1), wait: Math.floor(i / 3) * .13, floor: Math.min(innerHeight - 24, y + 170), bounce: .45, life: 2.6 }; }),
    // groceries fall into the cart
    pour: (x, y) => many(16, () => ({ x: x + rnd(-44, 44), y: y - rnd(150, 230), size: rnd(24, 34), vx: rnd(-16, 16), vy: rnd(0, 80), g: 900, vr: rnd(-3, 3), floor: y + rnd(-6, 12), bounce: .32, wait: rnd(0, .8), life: 1.9 }))
  };
  function go(x = innerWidth / 2, y = innerHeight / 2, kind = KIND) { if (still()) return; add(KINDS[kind](x, y)); }
  window.Play = { go, still };

  /* ---------- tap the scene ---------- */
  function arm() {
    document.querySelectorAll(HERO).forEach(s => {
      if (s.dataset.pl || s.closest('.pl-off') || (s.classList.contains('mk-scene') && s.parentElement.querySelector('.t-scene'))) return;
      s.dataset.pl = '1'; s.removeAttribute('aria-hidden');
      const svg = s.querySelector('svg'); svg && svg.setAttribute('aria-hidden', 'true');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pl-hit';
      b.addEventListener('click', e => {
        const r = s.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
        s.classList.remove('pl-pop', 'pl-hint'); void s.offsetWidth; s.classList.add('pl-pop'); setTimeout(() => s.classList.remove('pl-pop'), 700);
        go(x, y);
      });
      s.append(b);
    });
    document.querySelectorAll('.pl-hit').forEach(b => { const t = EN() ? 'Tap the picture for a small surprise' : 'לחיצה על האיור, להפתעה קטנה'; if (b.getAttribute('aria-label') !== t) { b.setAttribute('aria-label', t); b.title = EN() ? 'Tap me' : 'לחצו עליי'; } });
  }
  let q = 0;
  function start() {
    arm();
    new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; arm(); }); }).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(arm).observe(root, { attributes: true, attributeFilter: ['lang'] });
    setTimeout(() => { const s = document.querySelector('.t-scene, .sk-scene'); if (s && !still()) { s.classList.add('pl-hint'); setTimeout(() => s.classList.remove('pl-hint'), 1100); } }, 3200);
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', () => setTimeout(start, 80)) : setTimeout(start, 80);

  /* ---------- light and dark ---------- */
  let inside = false;
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-nb="theme"]');
    if (!b || inside || !document.startViewTransition || still()) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => { inside = true; b.click(); inside = false; });
    vt.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => { });
  }, true);
})();

/* theme.js: Jobly's own look and motion ("paper planes").
   - draws the animated scene next to the greeting on the home screen
   - plays the entrance motion only when you move to another screen, never on a tap
   - keeps the scene moving smoothly when the screen redraws, and counts numbers up
   Nothing here changes data or behavior. Everything stops for reduced motion
   or when "stop animations" is on in the accessibility menu. */
(() => {
  'use strict';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const still = () => RM || document.documentElement.classList.contains('nk-still');
  const T0 = performance.now();
  const SCENE = `<svg viewBox="0 0 360 210" xmlns="http://www.w3.org/2000/svg">
  <path class="j-trail" d="M40 168C80 60 160 40 190 96S290 150 318 52" fill="none" stroke="var(--j-mint-d)" stroke-width="2.5" stroke-dasharray="3 9" stroke-linecap="round" opacity=".6"/>
  <g transform="translate(16 140)"><rect width="56" height="40" rx="7" fill="var(--j-butter)" stroke="var(--j-butter-d)" stroke-width="2"/><path d="M3 4l25 19 25-19" fill="none" stroke="var(--j-butter-d)" stroke-width="2" stroke-linejoin="round"/></g>
  <g class="j-cards">
    <g class="jc c3"><rect x="-46" y="-30" width="92" height="60" rx="12" fill="var(--j-sky)" stroke="var(--j-line)" stroke-width="2"/></g>
    <g class="jc c2"><rect x="-46" y="-30" width="92" height="60" rx="12" fill="var(--j-peach)" stroke="var(--j-line)" stroke-width="2"/></g>
    <g class="jc c1"><rect x="-46" y="-30" width="92" height="60" rx="12" fill="var(--j-card)" stroke="var(--j-line)" stroke-width="2"/><circle cx="-26" cy="-10" r="9" fill="var(--j-mint)"/><text x="-26" y="-5" text-anchor="middle" font-size="11">💼</text><rect x="-10" y="-14" width="44" height="6" rx="3" fill="var(--j-ink)" opacity=".55"/><rect x="-10" y="-2" width="30" height="5" rx="2.5" fill="var(--j-ink)" opacity=".25"/><rect x="-34" y="12" width="40" height="10" rx="5" fill="var(--j-mint)"/></g>
  </g>
  <g class="j-burst"><g fill="var(--j-butter-d)"><path d="M318 22l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></g><circle cx="296" cy="30" r="4" fill="var(--j-peach-d)"/><circle cx="340" cy="64" r="4" fill="var(--j-mint-d)"/><circle cx="300" cy="74" r="3" fill="var(--j-sky-d)"/>
    <g transform="translate(318 96)"><rect x="-42" y="-14" width="84" height="28" rx="14" fill="var(--j-mint)" stroke="var(--j-mint-d)" stroke-width="2"/><text y="6" text-anchor="middle" font-size="14" font-weight="700" fill="var(--j-mint-d)" data-en="🎉 Interview!">🎉 ראיון!</text></g></g>
  <g class="j-plane"><g transform="rotate(-20)"><path d="M-18-10L22 0-18 10-10 0z" fill="var(--j-card)" stroke="var(--j-mint-d)" stroke-width="2.5" stroke-linejoin="round"/><path d="M-10 0L22 0" stroke="var(--j-mint-d)" stroke-width="2"/></g></g>
</svg>`;

  /* the scene is redrawn with the screen, so its animations continue from where they were */
  function scene() {
    const hello = document.querySelector('.hello');
    if (!hello || hello.querySelector('.t-scene')) return;
    const s = document.createElement('div');
    s.className = 't-scene';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = SCENE;
    if (document.documentElement.lang === 'en') s.querySelectorAll('[data-en]').forEach(x => { x.textContent = x.dataset.en; });
    hello.appendChild(s);
    hello.classList.add('t-hello');
    if (s.getAnimations) requestAnimationFrame(() => s.getAnimations({ subtree: true }).forEach(a => { try { a.currentTime = performance.now() - T0; } catch (e) { } }));
  }

  /* numbers count up when a screen opens */
  function countUp(root) {
    root.querySelectorAll('.stat .n, .ring b, .big-n').forEach(el => {
      const txt = el.textContent, m = txt.match(/\d[\d,]*(\.\d+)?/);
      if (!m) return;
      const target = parseFloat(m[0].replace(/,/g, '')), dec = m[1] ? m[1].length - 1 : 0;
      if (!isFinite(target) || target === 0) return;
      const t0 = performance.now(), dur = 850;
      const step = now => {
        if (!el.isConnected) return;
        const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = target * e;
        el.textContent = k < 1 ? txt.replace(m[0], dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) : txt;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  let lastView = null, timer = null;
  function onRender() {
    const main = document.getElementById('main');
    if (!main) return;
    scene();
    if (typeof extra === 'function') extra(main);
    const view = location.hash.slice(1) || 'home';
    if (view === lastView) return;
    lastView = view;
    if (still()) return;
    main.classList.add('t-enter');
    clearTimeout(timer);
    timer = setTimeout(() => main.classList.remove('t-enter'), 1400);
    countUp(main);
  }
  function start() {
    const main = document.getElementById('main');
    if (!main) return;
    if (!document.querySelector('.t-bgfx')) { const f = document.createElement('div'); f.className = 't-bgfx'; f.setAttribute('aria-hidden', 'true'); f.innerHTML = '<i>✈️</i><i>✈️</i><i>✈️</i>'; document.body.prepend(f); }
    let queued = false;
    new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onRender(); }); } })
      .observe(main, { childList: true, subtree: true });
    onRender();
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();

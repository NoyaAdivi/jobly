// Jobly motion: sliding nav pill, button ripples, soft card tilt, counting stats, floating hero sparkles,
// pastel confetti for offers, a circle reveal for dark mode and a header shadow on scroll.
// Everything turns off with "stop animations" in the accessibility menu or the system "reduce motion" setting.
(() => {
  const root = document.documentElement;
  const calm = () => root.classList.contains('a11y-still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PASTEL = ['#FFB4A2', '#8B7BFF', '#9EE6C3', '#FFD97A', '#9CCBFF', '#FFC6DA'];

  /* ---------- pastel confetti ---------- */
  window.confetti = (x = innerWidth / 2, y = innerHeight / 3, n = 70) => {
    if (calm()) return;
    const cv = document.createElement('canvas'); cv.className = 'confetti'; cv.setAttribute('aria-hidden', 'true');
    const dpr = devicePixelRatio || 1; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    document.body.append(cv);
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const bits = Array.from({ length: n }, () => ({ x, y, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 3, r: Math.random() * 6 + 4,
      a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: PASTEL[Math.floor(Math.random() * PASTEL.length)], round: Math.random() < 0.4 }));
    const t0 = performance.now();
    const step = (now) => {
      const t = now - t0; g.clearRect(0, 0, innerWidth, innerHeight);
      for (const b of bits) {
        b.vy += 0.32; b.vx *= 0.985; b.x += b.vx; b.y += b.vy; b.a += b.va;
        g.save(); g.globalAlpha = Math.max(0, 1 - t / 2400); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.c;
        if (b.round) { g.beginPath(); g.arc(0, 0, b.r / 2, 0, 7); g.fill(); } else g.fillRect(-b.r / 2, -b.r / 4, b.r, b.r / 2);
        g.restore();
      }
      if (t < 2400) requestAnimationFrame(step); else cv.remove();
    };
    requestAnimationFrame(step);
  };

  /* ---------- sliding nav pill ---------- */
  const nav = document.querySelector('.site-head nav');
  const blob = document.createElement('span'); blob.className = 'nav-pill'; blob.setAttribute('aria-hidden', 'true'); nav.prepend(blob);
  const pill = () => {
    const cur = nav.querySelector('a.on');
    if (!cur) { blob.style.opacity = 0; return; }
    blob.style.opacity = 1; blob.style.width = cur.offsetWidth + 'px'; blob.style.height = cur.offsetHeight + 'px';
    blob.style.transform = `translate(${cur.offsetLeft}px, ${cur.offsetTop}px)`;
  };
  addEventListener('hashchange', () => { setTimeout(pill, 30); setTimeout(countUp, 60); });
  addEventListener('resize', pill);
  addEventListener('langchange', () => setTimeout(pill, 30));
  new MutationObserver(pill).observe(root, { attributes: true, attributeFilter: ['class', 'style'] });
  setTimeout(pill, 300);

  /* ---------- ripples on buttons ---------- */
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.btn, .chip, .site-head nav a');
    if (!b || calm()) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
    const w = document.createElement('i'); w.className = 'ripple';
    Object.assign(w.style, { width: s + 'px', height: s + 'px', left: e.clientX - r.left - s / 2 + 'px', top: e.clientY - r.top - s / 2 + 'px' });
    b.classList.add('rippling'); b.append(w); setTimeout(() => w.remove(), 650);
  });

  /* ---------- soft 3D tilt on cards ---------- */
  const TILT = '.feature, .site, .stat';
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointermove', (e) => {
      const c = e.target.closest(TILT);
      if (!c || calm()) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x + 0.5) * 100 + '%'); c.style.setProperty('--my', (y + 0.5) * 100 + '%');
      c.classList.add('tilting');
    });
    document.addEventListener('pointerout', (e) => {
      const c = e.target.closest(TILT); if (c && !c.contains(e.relatedTarget)) c.classList.remove('tilting');
    });
  }

  /* ---------- counting stats on the home page ---------- */
  function countUp() {
    if (calm()) return;
    document.querySelectorAll('#home-stats b[data-count]').forEach((b) => {
      const n = +b.dataset.count; if (!n) return;
      const t0 = performance.now();
      const tick = (now) => { const p = Math.min(1, (now - t0) / 900); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
  setTimeout(countUp, 200);

  /* ---------- floating sparkles behind the hero ---------- */
  const hero = document.querySelector('.hero');
  if (hero && !calm()) {
    const box = document.createElement('div'); box.className = 'sparkles'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = ['✨', '💼', '📨', '💜', '⭐', '🌸'].map((e, i) => `<span style="--x:${8 + i * 16}%;--t:${9 + i * 1.7}s;--dl:${-i * 2.3}s">${e}</span>`).join('');
    hero.prepend(box);
  }

  /* ---------- dark mode with a circle reveal ---------- */
  const theme = document.getElementById('theme');
  let passing = false;
  theme.addEventListener('click', (e) => {
    if (passing || calm() || !document.startViewTransition) return;
    e.stopImmediatePropagation();
    const r = theme.getBoundingClientRect();
    root.style.setProperty('--vx', r.left + r.width / 2 + 'px'); root.style.setProperty('--vy', r.top + r.height / 2 + 'px');
    document.startViewTransition(() => { passing = true; theme.click(); passing = false; });
  }, true);

  /* ---------- header shadow once you scroll ---------- */
  const head = document.querySelector('.site-head');
  addEventListener('scroll', () => head.classList.toggle('scrolled', scrollY > 8), { passive: true });

  /* ---------- installable app ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();

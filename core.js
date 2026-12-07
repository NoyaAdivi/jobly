/* core.js: the shared app shell for Noya Adivi's sites, built on the Nestly design.
   Top bar, tab bar, footer, Hebrew / English switch, sheets (dialogs), toasts, confetti,
   legal pages and a hash router. Each site describes itself in window.APP (see app.js). */
(() => {
  'use strict';
  const A = new Proxy({}, { get: (_, k) => (window.APP || {})[k] });  // app.js fills window.APP after this file loads
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const LANG = () => A.id + ':lang';
  const EN = () => root.lang === 'en';
  const L = (he, en) => EN() ? (en ?? he) : he;
  const LOC = () => EN() ? 'en-US' : 'he-IL';
  const calm = () => root.classList.contains('nk-still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const ghUrl = () => `https://github.com/NoyaAdivi/${A.repo}`;
  const LI = 'https://www.linkedin.com/in/noya-adivi/';

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(A.id + ':' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(A.id + ':' + k, JSON.stringify(v)); return true; } catch { toast(L('😕 אין מקום פנוי באחסון של הדפדפן', '😕 The browser storage is full')); return false; } },
    del(k) { try { localStorage.removeItem(A.id + ':' + k); } catch { } }
  };

  /* ---------- small helpers ---------- */
  const fmtDate = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(d).toLocaleDateString(LOC(), o);
  const money = n => '₪' + Number(n || 0).toLocaleString(LOC(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function ago(t) {
    const m = Math.round((Date.now() - new Date(t)) / 6e4);
    if (m < 1) return L('עכשיו', 'just now');
    if (m < 60) return L(`לפני ${m} דק׳`, `${m} min ago`);
    const h = Math.round(m / 60); if (h < 24) return L(h === 1 ? 'לפני שעה' : `לפני ${h} שעות`, h === 1 ? 'an hour ago' : `${h} hours ago`);
    const d = Math.round(h / 24); return d === 1 ? L('אתמול', 'yesterday') : L(`לפני ${d} ימים`, `${d} days ago`);
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    toast(msg || L('📋 הועתק', '📋 Copied'));
  }
  const loadScript = src => new Promise((ok, no) => {
    if ([...document.scripts].some(x => x.src === src)) return ok();
    const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = () => no(new Error('load')); document.head.append(el);
  });
  function download(name, text, type = 'text/plain') {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function chips(name, opts, val, cls = '') {
    return `<div class="chips ${cls}" role="group" data-group="${name}">${opts.map(([v, label]) => `<button type="button" class="chip" data-val="${esc(v)}" aria-pressed="${String(v) === String(val)}">${label}</button>`).join('')}</div>`;
  }
  const empty = (big, text, btn = '') => `<div class="card empty"><span class="big" aria-hidden="true">${big}</span>${text}${btn ? `<div style="margin-top:14px">${btn}</div>` : ''}</div>`;

  /* ---------- toast + confetti ---------- */
  function toast(msg, { undo, ms = 3800 } = {}) {
    const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status');
    el.innerHTML = `<span>${msg}</span>${undo ? `<button type="button">${L('ביטול ↩️', 'Undo ↩️')}</button>` : ''}`;
    $('#toasts').append(el);
    let gone = false; const kill = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 300); };
    if (undo) el.querySelector('button').onclick = () => { undo(); kill(); };
    setTimeout(kill, ms);
  }
  let parts = [], raf = 0;
  function confetti(x = innerWidth / 2, y = innerHeight / 2, n = 70) {
    if (calm()) return;
    const cols = ['#7cc4ef', '#a8dcf8', '#8fdcc0', '#c9c2f7', '#f6b8c6', '#6fa8e8', '#1b2d5c'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 7;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, r: 4 + Math.random() * 5, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, life: 90 + Math.random() * 40, sq: Math.random() > .5 });
    }
    if (!raf) loop();
  }
  function loop() {
    const c = $('#confetti'), ctx = c.getContext('2d'), dpr = devicePixelRatio || 1;
    if (c.width !== innerWidth * dpr) { c.width = innerWidth * dpr; c.height = innerHeight * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life-- > 0);
    for (const p of parts) {
      p.vy += .25; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.globalAlpha = Math.min(1, p.life / 30); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
      if (p.sq) ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { ctx.beginPath(); ctx.arc(0, 0, p.r / 1.4, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    raf = parts.length ? requestAnimationFrame(loop) : (ctx.clearRect(0, 0, innerWidth, innerHeight), 0);
  }

  /* ---------- sheet (dialog) ---------- */
  const dlg = $('#sheet');
  let lastFocus = null, sheetFn = null;
  function restoreFaq() { const f = $('#sheet #faq'); if (f) { f.classList.remove('in-sheet'); $('.site-foot').before(f); } }
  // fn returns the html, so the sheet can be drawn again in the other language
  function sheet(fn, onOpen) {
    if (typeof fn === 'string') { const s = fn; fn = () => s; }
    sheetFn = [fn, onOpen];
    if (!dlg.open) lastFocus = document.activeElement;
    restoreFaq();
    const old = $('#sheet-body'), nb = old.cloneNode(false); old.replaceWith(nb); nb.innerHTML = fn();
    if (!dlg.open) dlg.showModal();
    $('.sheet-card').scrollTop = 0;
    onOpen && onOpen(nb);
    const f = FINE ? $('#sheet-body input:not([type=hidden]):not([type=file]):not([type=search]), #sheet-body textarea, #sheet-body .btn') : null;
    (f || $('#sheet-title') || $('.sheet-card .x')).focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!dlg.open) return;
    sheetFn = null;
    dlg.classList.add('closing');
    setTimeout(() => { dlg.close(); dlg.classList.remove('closing'); restoreFaq(); lastFocus?.focus?.({ preventScroll: true }); }, 210);
  }
  dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });
  dlg.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
  function faqSheet() {
    const f = $('#faq'); if (!f) return;
    sheet(() => `<h2 id="sheet-title" class="sr">❓ ${L('שאלות נפוצות', 'FAQ')}</h2><div id="faq-slot"></div>`, b => { f.hidden = false; f.classList.add('in-sheet'); $('#faq-slot', b).replaceWith(f); });
  }
  function progressSheet(msg) {
    sheet(() => `<h2 id="sheet-title">⏳ ${L('רגע אחד...', 'One moment...')}</h2><p id="prog-msg" class="muted" role="status" aria-live="polite">${msg}</p><div class="progress" aria-hidden="true"><i id="prog-bar"></i></div>`);
  }
  const setProg = (p, msg) => { const b = $('#prog-bar'); if (b) b.style.width = Math.round(p * 100) + '%'; if (msg && $('#prog-msg')) $('#prog-msg').textContent = msg; };

  /* ---------- legal pages ---------- */
  const LEGAL = {
    accessibility: [() => L('♿ הצהרת נגישות', '♿ Accessibility statement'), () => L(`<p>חשוב לנו שכל אחד יוכל להשתמש ב־${A.name}, כולל אנשים עם מוגבלות.</p>
      <h3>רמת הנגישות</h3><p>האתר הונגש בהתאם לתקן הישראלי ת"י 5568 ולהנחיות WCAG 2.1 ברמה AA, ככל שהדבר אפשרי.</p>
      <h3>מה עשינו באתר</h3><ul><li>כפתור נגישות שאפשר להזיז לכל מקום במסך: הגדלת טקסט, ניגודיות גבוהה, גופן קריא, הדגשת קישורים, סמן גדול, גווני אפור ועצירת אנימציות</li>
      <li>מצב כהה ותמיכה בהגדרת "הפחתת תנועה" של המכשיר</li><li>ניווט מלא במקלדת, קישור "דילוג לתוכן" ומיקוד ברור</li>
      <li>תוויות לקוראי מסך והודעות חיות על פעולות</li><li>עברית מימין לשמאל ואנגלית משמאל לימין, מותאם לטלפון, טאבלט ומחשב</li></ul>
      ${A.a11yLimits ? `<h3>מגבלות ידועות</h3><ul>${A.a11yLimits.he.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
      <h3>נתקלתם בבעיה?</h3><p>נשמח לשמוע ולתקן. כדאי לציין באיזה מסך, מה ניסיתם לעשות ובאיזה מכשיר.</p>${contactBtns()}`,
      `<p>We want everyone to be able to use ${A.name}, including people with disabilities.</p>
      <h3>Level</h3><p>The site follows the Israeli standard SI 5568 and WCAG 2.1 level AA, as far as possible.</p>
      <h3>What we did</h3><ul><li>An accessibility button you can drag anywhere: bigger text, high contrast, readable font, highlighted links, big cursor, grayscale and stopping animations</li>
      <li>Dark mode and support for the device's "reduce motion" setting</li><li>Full keyboard navigation, a "skip to content" link and clear focus</li>
      <li>Screen reader labels and live messages for actions</li><li>Hebrew right to left and English left to right, on phone, tablet and computer</li></ul>
      ${A.a11yLimits ? `<h3>Known limits</h3><ul>${A.a11yLimits.en.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
      <h3>Found a problem?</h3><p>We'd love to hear and fix it. Please say which screen, what you tried and which device.</p>${contactBtns()}`)],
    privacy: [() => L('🔒 מדיניות פרטיות', '🔒 Privacy policy'), () => L(`<p>${A.privacy.he}</p><ul><li>אין באתר פרסומות, עוגיות מעקב או כלי אנליטיקה</li><li>אפשר למחוק את כל הנתונים בכל רגע מתוך האתר, או בניקוי נתוני האתר בדפדפן</li></ul>`,
      `<p>${A.privacy.en}</p><ul><li>No ads, tracking cookies or analytics</li><li>You can delete all your data at any time from inside the site, or by clearing the site data in the browser</li></ul>`)],
    terms: [() => L('📜 תנאי שימוש', '📜 Terms of use'), () => L(`<p>${A.name} הוא פרויקט אישי ופתוח של נויה אדיבי, שניתן לשימוש חופשי וכפי שהוא (AS IS), בלי אחריות מכל סוג.</p>${A.terms ? `<p>${A.terms.he}</p>` : ''}<p>הקוד פתוח תחת רישיון MIT וזמין ב־<a href="${ghUrl()}" target="_blank" rel="noopener">GitHub</a>.</p>`,
      `<p>${A.name} is an open personal project by Noya Adivi, free to use as is, with no warranty of any kind.</p>${A.terms ? `<p>${A.terms.en}</p>` : ''}<p>The code is open under the MIT license on <a href="${ghUrl()}" target="_blank" rel="noopener">GitHub</a>.</p>`)],
    contact: [() => L('✉️ יצירת קשר', '✉️ Contact'), () => L(`<p>רעיון, באג או סתם מילה טובה? הכי מהיר דרך אחד מאלה:</p>`, `<p>An idea, a bug or just a kind word? The fastest ways:</p>`) + contactBtns()]
  };
  function contactBtns() {
    return `<div class="contact-btns"><a class="btn soft" href="${ghUrl()}/issues/new" target="_blank" rel="noopener">🐞 ${L('דיווח על בעיה ב־GitHub', 'Report an issue on GitHub')}</a><a class="btn soft" href="${LI}" target="_blank" rel="noopener">💼 ${L('הודעה בלינקדאין', 'Message on LinkedIn')}</a></div>`;
  }
  function legalSheet(k) {
    const P = LEGAL[k]; if (!P) return;
    sheet(() => `<h2 id="sheet-title">${P[0]()}</h2><div class="legal">${P[1]()}</div>
      <nav class="legal-nav" aria-label="${L('עמודי מידע', 'Info pages')}">${Object.entries(LEGAL).filter(([x]) => x !== k).map(([x, v]) => `<a href="#${x}" data-act="legal" data-p="${x}">${v[0]()}</a>`).join('')}</nav>
      <div class="actions"><button type="button" class="btn primary" data-act="close">👍 ${L('הבנתי', 'Got it')}</button></div>`);
  }
  function helpSheet() {
    sheet(() => `<h2 id="sheet-title">💡 ${L(`איך ${A.name} עובד?`, `How does ${A.name} work?`)}</h2>
      <div class="help">${A.help.map(([e, ht, hd, et, ed]) => `<div><span class="e" aria-hidden="true">${e}</span><p><b>${L(ht, et)}</b><br><small class="muted">${L(hd, ed)}</small></p></div>`).join('')}
      <div><span class="e" aria-hidden="true">♿</span><p><b>${L('נגישות ומצב כהה', 'Accessibility and dark mode')}</b><br><small class="muted">${L('כפתור הירח מחליף מצב תצוגה. את כפתור הנגישות העגול אפשר לגרור לכל מקום.', 'The moon button switches the theme. You can drag the round accessibility button anywhere.')}</small></p></div></div>
      <div class="kbd-tip"><span class="e" aria-hidden="true">⌨️</span><p><b>${L('קיצורי מקלדת', 'Keyboard shortcuts')}</b><br><small class="muted">${L('המספרים 1 עד ' + $$('#tabbar [data-go]').length + ' עוברים בין הלשוניות, / קופץ לשדה הכתיבה, ? פותח את המדריך הזה.', 'Keys 1 to ' + $$('#tabbar [data-go]').length + ' switch tabs, / jumps to the text field, ? opens this guide.')}</small></p></div>
      <div class="actions" style="margin-top:16px"><button type="button" class="btn primary" data-act="close">${L('יאללה, הבנתי', 'Got it')}</button><button type="button" class="btn soft" data-act="to-faq">❓ ${L('לשאלות נפוצות', 'To the FAQ')}</button></div>`);
  }

  /* ---------- shell: top bar, tab bar, footer ---------- */
  const GHI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.2-3.1-.1-.4-.5-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.6 18.3 5 18.3 5c.7 1.6.2 2.8.1 3.2.8.8 1.2 1.9 1.2 3.1 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z"/></svg>';
  const LII = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.73V1.73C24 .77 23.21 0 22.23 0z"/></svg>';
  let V = [];
  function shell() {
    const dark = root.getAttribute('data-theme') === 'dark';
    $('.topbar').innerHTML = `<button class="brand" data-go="${V[0].id}" aria-label="${A.name}, ${L('מעבר לדף הבית', 'go to home')}">
        <span class="logo-wrap"><img src="logo.svg" alt="" width="44" height="44" class="logo"></span>
        <span class="brand-txt"><b>${A.name}</b><small id="home-name">${L(...A.sub)}</small></span></button>
      <nav class="topnav" id="topnav" aria-label="${L('ניווט ראשי', 'Main navigation')}">${V.map(v => `<button class="tnav" data-go="${v.id}"><span class="tn-ico" aria-hidden="true">${v.icon}</span><span class="tn-t">${L(v.he, v.en)}</span><em class="tb" data-tb="${v.id}" hidden></em></button>`).join('')}</nav>
      <div class="rail-foot">
        <button class="top-add" id="top-add" type="button" data-act="fab" hidden><span aria-hidden="true">＋</span><b></b></button>
        <span class="sync" id="sync" role="status" aria-live="polite"><i></i><span></span></span>
        <button class="cfg-btn" type="button" data-act="lang" lang="${L('en', 'he')}" aria-label="${L('Switch to English', 'מעבר לעברית')}"><span class="cfg-i" aria-hidden="true">🌐</span><span class="cfg-t">${L('English', 'עברית')}</span></button>
        <button class="cfg-btn io" type="button" data-nk-theme aria-label="${L('מצב בהיר או כהה', 'Light or dark mode')}" title="${L('מצב בהיר או כהה', 'Light or dark mode')}"><span class="cfg-i" aria-hidden="true" data-nk-icon>${dark ? '☀️' : '🌙'}</span></button>
        <button class="cfg-btn io" type="button" data-act="help" aria-label="${L('איך זה עובד', 'How it works')}" title="${L('איך זה עובד', 'How it works')}"><span class="cfg-i" aria-hidden="true">💡</span></button>
        <button class="cfg-btn io" type="button" data-act="to-faq" aria-label="${L('שאלות נפוצות', 'FAQ')}" title="${L('שאלות נפוצות', 'FAQ')}"><span class="cfg-i" aria-hidden="true">❓</span></button>
      </div>`;
    $('#tabbar').innerHTML = `<span class="tab-pill" aria-hidden="true"></span>${V.map(v => `<button class="tab" data-go="${v.id}"><span class="ico" aria-hidden="true">${v.icon}</span><span>${L(v.he, v.en)}</span><em class="badge" data-badge="${v.id}" hidden></em></button>`).join('')}`;
    $('#tabbar').setAttribute('aria-label', L('ניווט ראשי', 'Main navigation'));
    $('.site-foot').innerHTML = `<div class="foot-card">
      <div class="foot-top"><button class="foot-logo" type="button" data-act="top" aria-label="${L('חזרה לראש העמוד', 'Back to top')}"><img src="logo.svg" alt="" width="36" height="36"></button>
      <p class="foot-t"><b>${A.name}</b><span>${L(...A.tagline)}</span></p></div>
      <nav class="foot-links" aria-label="${L('קישורים', 'Links')}">
        <button type="button" data-act="help">💡 ${L('איך זה עובד', 'How it works')}</button>
        <button type="button" data-act="to-faq">❓ ${L('שאלות נפוצות', 'FAQ')}</button>
        <a href="${ghUrl()}" target="_blank" rel="noopener">${GHI}${L('הקוד ב־GitHub', 'Code on GitHub')}</a>
        <a href="https://noyaadivi.github.io/noya-website" target="_blank" rel="noopener">🌐 ${L('הפורטפוליו שלי', 'My portfolio')}</a></nav>
      <nav class="foot-legal" aria-label="${L('מידע משפטי ונגישות', 'Legal and accessibility')}">${Object.entries(LEGAL).map(([k, v]) => `<a href="#${k}" data-act="legal" data-p="${k}">${v[0]()}</a>`).join('')}</nav>
      <p class="built-by">© ${new Date().getFullYear()} ${A.name} · ${L('נבנה על ידי', 'Built by')} <a href="${LI}" target="_blank" rel="noopener">${LII}${L('נויה אדיבי', 'Noya Adivi')}</a></p></div>`;
    $('.skip').textContent = L('דילוג לתוכן הראשי', 'Skip to main content');
    $('.sheet-card .x').setAttribute('aria-label', L('סגירה', 'Close'));
    document.title = L(...A.title);
    const m = $('meta[name="description"]'); if (m) m.content = L(...A.desc);
  }
  /* one quiet settings sheet instead of a row of small buttons in the menu */
  function settingsSheet() {
    const dark = root.getAttribute('data-theme') === 'dark';
    const st = { local: L('נשמר רק במכשיר הזה', 'Saved on this device only'), ok: L('מחובר', 'Online'), live: L('נתונים חיים', 'Live data'), demo: L('מצב הדגמה', 'Demo mode'), off: L('אין חיבור לרשת', 'Offline') }[syncState] || syncState;
    sheet(() => `<h2 id="sheet-title" tabindex="-1">⚙️ ${L('הגדרות ועזרה', 'Settings & help')}</h2>
      <div class="cfg-list">
        <button class="cfg-row" type="button" data-act="lang" lang="${L('en', 'he')}"><span class="cfg-ri" aria-hidden="true">🌐</span><span class="cfg-rt"><b>${L('English', 'עברית')}</b><small>${L('Switch the site to English', 'מעבר לעברית')}</small></span></button>
        <button class="cfg-row" type="button" data-nk-theme aria-label="${L('מצב בהיר או כהה', 'Light or dark mode')}"><span class="cfg-ri" aria-hidden="true" data-nk-icon>${dark ? '☀️' : '🌙'}</span><span class="cfg-rt"><b>${L('מצב בהיר או כהה', 'Light or dark mode')}</b><small>${L('מחליף את צבעי האתר', 'Changes the site colors')}</small></span></button>
        <button class="cfg-row" type="button" data-act="help"><span class="cfg-ri" aria-hidden="true">💡</span><span class="cfg-rt"><b>${L('איך זה עובד', 'How it works')}</b><small>${L('מדריך קצר בשלושה צעדים', 'A short guide')}</small></span></button>
        <button class="cfg-row" type="button" data-act="to-faq"><span class="cfg-ri" aria-hidden="true">❓</span><span class="cfg-rt"><b>${L('שאלות נפוצות', 'FAQ')}</b><small>${L('תשובות לשאלות שחוזרות', 'Answers to common questions')}</small></span></button>
      </div>
      <p class="cfg-status"><i class="${syncState === 'ok' || syncState === 'live' ? 'ok' : ''}"></i>${st}</p>`);
  }
  function setLang(l, first) {
    root.lang = l; root.dir = l === 'en' ? 'ltr' : 'rtl';
    try { localStorage.setItem(LANG(), l); } catch { }
    shell(); setSync(syncState);
    if (first) return;
    go(tab, false);
    if (dlg.open && sheetFn) sheet(...sheetFn);
    setTimeout(placeKit, 30);
    dispatchEvent(new CustomEvent('app:lang', { detail: l }));
  }

  /* status pill in the top bar: local / online / demo / offline */
  let syncState = 'local';
  function setSync(s) {
    syncState = s; const el = $('#sync'); if (!el) return;
    const T = { local: [L('מקומי', 'Local'), ''], ok: [L('מחובר', 'Online'), 'ok'], live: [L('חי', 'Live'), 'ok'], demo: [L('הדגמה', 'Demo'), ''], off: [L('אופליין', 'Offline'), ''] }[s] || [s, ''];
    el.className = 'sync ' + T[1]; el.lastElementChild.textContent = T[0];
  }

  /* the accessibility button starts above the tab bar, unless the user already moved it */
  function placeKit() {
    const t = $('.nk-tab'); if (!t) return;
    let saved = null; try { saved = JSON.parse(localStorage.getItem('noya-kit:pos')); } catch { }
    if (saved) return;
    const sz = t.offsetWidth || 56, mob = innerWidth < 880;
    t.style.top = Math.max(80, innerHeight - sz - (mob ? 98 : 24)) + 'px';
    t.style.left = (EN() ? 16 : innerWidth - sz - 16) + 'px';
  }
  addEventListener('load', () => setTimeout(placeKit, 60));
  addEventListener('resize', () => setTimeout(placeKit, 60));

  /* ---------- router ---------- */
  let tab = '';
  const main = $('#main');
  const view = id => V.find(v => v.id === id) || V[0];
  function go(t, push = true) {
    const v = view(t); tab = v.id;
    main.classList.add('enter'); clearTimeout(go.t); go.t = setTimeout(() => main.classList.remove('enter'), 900);
    if (push && location.hash !== '#' + tab) history.pushState(null, '', '#' + tab);
    $$('.tab, .tnav').forEach(b => { const on = b.dataset.go === tab; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
    document.body.className = document.body.className.replace(/\bview-\S+/g, '').trim() + ' view-' + tab;
    movePill();
    main.innerHTML = `<div class="view">${v.shell ? v.shell() : '<div id="dyn"></div>'}</div>`;
    v.mount && v.mount(main);
    refresh();
    if (push) scrollTo({ top: 0, behavior: 'instant' });
    const f = A.fab && A.fab(tab), fab = $('#fab'), ta = $('#top-add');
    fab.hidden = !f; ta.hidden = !f;
    if (f) { fab.setAttribute('aria-label', f); ta.lastElementChild.textContent = f; }
  }
  function refresh() {
    const v = view(tab), dyn = $('#dyn');
    if (dyn && v.body) dyn.innerHTML = v.body();
    v.after && v.after(main);
    const B = A.badges ? A.badges() : {};
    $$('[data-badge], [data-tb]').forEach(x => { const n = B[x.dataset.badge || x.dataset.tb] || 0; x.hidden = !n; x.textContent = n; });
  }
  function movePill() {
    const bar = $('#tabbar'), on = $('.tab.on', bar), pill = $('.tab-pill', bar); if (!on || !pill) return;
    pill.style.width = on.offsetWidth + 'px'; pill.style.height = on.offsetHeight + 'px';
    pill.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`; pill.classList.add('ready');
  }
  addEventListener('resize', movePill);
  addEventListener('popstate', () => { const h = location.hash.slice(1); if (LEGAL[h]) return legalSheet(h); go(h || V[0].id, false); });
  /* swipe between the main pages on a phone */
  (() => {
    let sx = 0, sy = 0, ok = false;
    main.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; ok = !dlg.open && !e.target.closest('.chips, input, textarea, select, .add-bar, .no-swipe, .kan, .map'); }, { passive: true });
    main.addEventListener('touchend', e => {
      if (!ok) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 80 || Math.abs(dy) > 50) return;
      const i = V.findIndex(v => v.id === tab) + ((dx < 0) !== EN() ? 1 : -1); if (i < 0 || i >= V.length) return;
      go(V[i].id);
    }, { passive: true });
  })();

  /* ---------- events ---------- */
  const ACTS = {
    close: closeSheet, help: helpSheet, 'to-faq': faqSheet, settings: settingsSheet,
    top: () => scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }),
    lang: () => setLang(EN() ? 'he' : 'en'),
    legal: (a, e) => { e.preventDefault(); legalSheet(a.dataset.p); },
    fab: () => A.onFab && A.onFab(tab)
  };
  document.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (chip) {
      const g = chip.closest('[data-group]');
      if (g) {
        if (g.hasAttribute('data-multi')) chip.setAttribute('aria-pressed', chip.getAttribute('aria-pressed') !== 'true');
        else $$('.chip', g).forEach(c => c.setAttribute('aria-pressed', c === chip));
        A.onChip && A.onChip(g.dataset.group, chip.dataset.val, chip);
        return;
      }
    }
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); closeSheet(); go(g.dataset.go); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    const k = a.dataset.act, fn = ACTS[k] || (A.acts && A.acts[k]);
    if (fn) fn(a, e, a.dataset.id);
  });
  /* keyboard shortcuts: 1-9 switch tabs, / jumps to the first field, ? opens the guide */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (document.querySelector('dialog[open]')) return;
    const tabs = $$('#tabbar [data-go]');
    if (/^[1-9]$/.test(e.key) && tabs[+e.key - 1]) { e.preventDefault(); go(tabs[+e.key - 1].dataset.go); return; }
    if (e.key === '/') { const f = $$('main input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), main textarea').find(x => x.offsetParent); if (f) { e.preventDefault(); f.focus(); f.select && f.select(); } return; }
    if (e.key === '?') { e.preventDefault(); helpSheet(); }
  });
  document.addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault(); A.forms && A.forms[f.dataset.form] && A.forms[f.dataset.form](f, new FormData(f)); });

  window.Core = { $, $$, esc, uid, L, EN, LOC, store, toast, confetti, sheet, closeSheet, progressSheet, setProg, go, refresh, copy, loadScript, download, chips, empty, ago, fmtDate, money, calm, setSync, legalSheet, helpSheet, faqSheet, get tab() { return tab; } };

  /* ---------- start ---------- */
  function start() {
    V = A.views; tab = V[0].id; syncState = A.sync || 'local';
    let l = 'he'; try { l = localStorage.getItem(LANG()) || 'he'; } catch { }
    setLang(l, true);
    A.init && A.init();
    const h = location.hash.slice(1);
    go(LEGAL[h] ? V[0].id : h || V[0].id, false);
    requestAnimationFrame(movePill);
    if (LEGAL[h]) setTimeout(() => legalSheet(h), 300);
  }
  // deferred scripts run while readyState is already "interactive", so wait for DOMContentLoaded to be sure app.js is in
  window.APP ? start() : document.addEventListener('DOMContentLoaded', start);
})();

/* Jobly: find student jobs on the real job sites, track every application, write professional texts. */
(() => {
  'use strict';
  const K = () => window.Core;
  const J = () => window.JOBLY;
  const ST = [['saved', '🔖', 'שמורה', 'Saved'], ['applied', '📨', 'הוגשה', 'Applied'], ['interview', '🎤', 'ראיון', 'Interview'], ['offer', '🎉', 'הצעה', 'Offer'], ['no', '🌧️', 'לא התקדם', 'Closed']];
  // Jobly's own AI service on Vercel (api/ai.js in this repo), used when the visitor has no Gemini key
  const AI_API = 'https://jobly-flax.vercel.app/api/ai';
  const KINDS = [['cover', '✉️', 'מכתב מקדים', 'Cover letter'], ['follow', '🔁', 'מעקב אחרי הגשה', 'Follow up'], ['thanks', '🙏', 'תודה אחרי ראיון', 'Thank you note'], ['recruiter', '💬', 'הודעה למגייס/ת', 'Message to a recruiter'], ['about', '🙋', 'קצת עליי', 'About me']];
  let apps = [], prof = {}, sFilter = 'all', role = 'dev', city = 0, kind = 'cover', draft = '', draftFor = '', busy = false;
  let ad = '', fit = null, pg = 'all', pi = 0, flipped = false, known = {}, goal = 5, rec = null, recUrl = '', t0 = 0, tick = 0;
  const P = () => window.JOBLY_PREP;
  const save = () => { K().store.set('apps', apps); K().store.set('prof', prof); };
  const st = k => ST.find(s => s[0] === k) || ST[0];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => iso(new Date());
  const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const stLabel = k => K().L(st(k)[2], st(k)[3]);

  /* ---------- home ---------- */
  const home = {
    body() {
      const { L, esc } = K(), h = new Date().getHours();
      const greet = h < 12 ? L('בוקר טוב', 'Good morning') : h < 17 ? L('צהריים טובים', 'Good afternoon') : h < 21 ? L('ערב טוב', 'Good evening') : L('לילה טוב', 'Good night');
      const sent = apps.filter(a => a.status !== 'saved'), inter = apps.filter(a => ['interview', 'offer'].includes(a.status));
      const pct = sent.length ? Math.round(inter.length / sent.length * 100) : 0;
      const next = apps.filter(a => a.next && !['offer', 'no'].includes(a.status)).sort((a, b) => a.next.localeCompare(b.next)).slice(0, 5);
      const filled = ['name', 'degree', 'skills', 'email'].filter(k => prof[k]).length;
      const wk = new Date(); wk.setHours(0, 0, 0, 0); wk.setDate(wk.getDate() - wk.getDay());
      const week = apps.filter(a => a.status !== 'saved' && (a.sentAt || a.created) >= +wk).length;
      return `<section class="hello"><p class="date">${new Date().toLocaleDateString(K().LOC(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>${greet}${prof.name ? ', ' + esc(prof.name.split(' ')[0]) : ''} <span class="wave">🚀</span></h1><p class="sub">${L('המשרה הבאה שלך מתחילה בהגשה אחת', 'Your next job starts with one application')}</p><img src="logo.svg" alt="" class="hello-art" width="96" height="96"></section>
      <div class="stats"><button class="stat ring-card" data-go="tracker"><div class="ring" style="--p:${pct}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bgc" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42"/></svg><b>${pct}%</b></div><span class="l">${L('מההגשות הגיעו לראיון', 'of applications got an interview')}</span></button>
        <button class="stat s-shop" data-go="tracker"><span class="n">📨 ${sent.length}</span><span class="l">${L('הגשות', 'Applications')}</span></button>
        <button class="stat s-pts" data-go="tracker"><span class="n">🎤 ${inter.length}</span><span class="l">${L('ראיונות והצעות', 'Interviews and offers')}</span></button></div>
      <section class="card week"><div class="card-h"><h2>🎯 ${L('היעד השבועי', 'Weekly goal')}</h2><span class="qty" role="group" aria-label="${L('כמה הגשות בשבוע', 'Applications per week')}"><button class="i-btn sm" data-act="goal" data-d="-1" aria-label="${L('פחות', 'Less')}" ${goal <= 1 ? 'disabled' : ''}>−</button><b aria-live="polite">${goal}</b><button class="i-btn sm" data-act="goal" data-d="1" aria-label="${L('יותר', 'More')}" ${goal >= 12 ? 'disabled' : ''}>+</button></span></div>
        <div class="planes" aria-hidden="true">${Array.from({ length: goal }, (_, i) => `<span class="${i < week ? 'on' : ''}" style="--i:${i}">✈️</span>`).join('')}</div>
        <p class="muted" style="margin:8px 0 0">${week >= goal ? L('היעד הושג! השבוע הזה כבר שווה חגיגה 🎉', 'Goal reached! This week already deserves a party 🎉') : L(`נשלחו ${week} מתוך ${goal} השבוע. ${goal - week === 1 ? 'נשארה אחת' : `נשארו ${goal - week}`}`, `${week} of ${goal} sent this week, ${goal - week} to go`)}</p></section>
      ${apps.length ? '' : `<section class="card"><div class="settings"><button class="set-row" data-act="demo"><span class="e">🧪</span><span><b>${L('לראות איך זה נראה מלא', 'See it filled in')}</b><small>${L('4 הגשות לדוגמה, נמחקות בלחיצה', '4 sample applications, removed in one tap')}</small></span><span>←</span></button></div></section>`}
      <section class="card"><div class="card-h"><h2>⏰ ${L('הצעדים הבאים', 'Next steps')}</h2><button class="link-btn" data-go="tracker">${L('למעקב', 'To the tracker')} ←</button></div>
        ${next.length ? `<ul class="list">${next.map(appRow).join('')}</ul>` : `<div class="empty"><span class="big">🗓️</span>${L('כשמוסיפים תאריך "צעד הבא" למועמדות, הוא יופיע כאן.', 'When you add a "next step" date to an application, it shows up here.')}</div>`}</section>
      <section class="card"><div class="card-h"><h2>🙋 ${L('הפרופיל שלי', 'My profile')}</h2><span class="pill ${filled === 4 ? 'mint' : ''}">${filled}/4</span></div>
        <p class="muted" style="margin-top:0">${L('הפרטים האלה נכנסים לבד לכל מכתב שכותבים.', 'These details go into every text you write.')}</p>
        <div class="settings"><button class="set-row" data-act="profile"><span class="e">📝</span><span><b>${prof.name ? esc(prof.name) : L('מילוי הפרופיל', 'Fill in your profile')}</b><small>${prof.degree ? esc(prof.degree) : L('שם, תואר, כישורים ופרויקטים', 'Name, degree, skills and projects')}</small></span><span>←</span></button>
        <button class="set-row" data-act="ai"><span class="e">🤖</span><span><b>${L('כתיבה עם Gemini', 'Writing with Gemini')}</b><small>${K().store.get('key', '') ? L('מחובר עם המפתח שלך', 'Connected with your key') : L('פועל. מפתח אישי לא חובה', 'On. A personal key is optional')}</small></span><span>←</span></button>
        <button class="set-row" data-act="backup-full"><span class="e">🗄️</span><span><b>${L('גיבוי מלא', 'Full backup')}</b><small>${L('כל ההגשות והפרופיל, לשחזור בכל מכשיר', 'All applications and your profile, to restore anywhere')}</small></span><span>←</span></button>
        <button class="set-row" data-act="restore"><span class="e">♻️</span><span><b>${L('שחזור מגיבוי', 'Restore a backup')}</b><small>${L('בוחרים קובץ jobly-backup.json', 'Pick a jobly-backup.json file')}</small></span><span>←</span></button>
        <button class="set-row" data-act="backup"><span class="e">💾</span><span><b>${L('גיבוי המעקב', 'Back up the tracker')}</b><small>CSV ${L('לאקסל', 'for Excel')}</small></span><span>←</span></button></div></section>`;
    }
  };
  function appRow(a) {
    const { L, esc, fmtDate } = K(), s = st(a.status), late = a.next && a.next < today(), up = { saved: 'applied', applied: 'interview', interview: 'offer' }[a.status];
    return `<li class="item"><button class="i-main" data-act="app" data-id="${a.id}"><span class="t-emoji" aria-hidden="true">${s[1]}</span><span class="t-txt"><b>${esc(a.role)}</b><span class="meta"><span>🏢 ${esc(a.company)}</span><span>${stLabel(a.status)}</span>${a.next ? `<span class="${late ? 'due-late' : a.next === today() ? 'due-today' : ''}">⏰ ${fmtDate(a.next, { day: 'numeric', month: 'short' })}</span>` : ''}</span></span></button>
      ${up ? `<button class="step-b" data-act="advance" data-id="${a.id}" data-to="${up}" aria-label="${L('קידום אל', 'Move to')} ${stLabel(up)}: ${esc(a.company)}">${st(up)[1]}<span> ${stLabel(up)}</span></button>` : ''}<button class="i-btn" data-act="write-for" data-id="${a.id}" aria-label="${L('כתיבת מכתב ל', 'Write a text for ')}${esc(a.company)}" title="${L('כתיבת מכתב', 'Write a text')}">✍️</button></li>`;
  }

  /* ---------- search ---------- */
  const search = {
    body() {
      const { L, esc, chips } = K(), R = J().roles.find(r => r.id === role), cities = K().EN() ? J().citiesEn : J().cities;
      return `<div class="page-h"><h1>🔎 ${L('חיפוש משרה', 'Find a job')}</h1></div>
        <p class="tag-tip">${L('בוחרים תחום ועיר, ו־Jobly פותח את החיפוש המדויק בכל אתרי הדרושים הגדולים.', 'Pick a field and a city, and Jobly opens the exact search on all the big job sites.')}</p>
        ${chips('role', J().roles.map(r => [r.id, `${r.e} ${L(r.he, r.en)}`]), role, 'scroll')}
        <div class="field" style="margin:12px 0"><span>📍 ${L('עיר', 'City')}</span><select id="city" aria-label="${L('עיר', 'City')}">${cities.map((c, i) => `<option value="${i}" ${i === city ? 'selected' : ''}>${c || L('כל הארץ', 'Anywhere in Israel')}</option>`).join('')}</select></div>
        <section class="card"><div class="card-h"><h2>${R.e} ${L(R.he, R.en)}</h2></div><div class="row" style="margin-bottom:12px">${R.tags.map(t => `<span class="pill lilac">${esc(t)}</span>`).join('')}</div>
          <div class="sites">${J().sites.map(s => `<a class="site" href="${esc(s.url(R.q, J().citiesEn[city], R.qh + (J().cities[city] ? ' ' + J().cities[city] : '')))}" target="_blank" rel="noopener" data-act="opened" data-s="${s.name}"><span aria-hidden="true">${s.e}</span><b>${s.name}</b><small>${L('פתיחה', 'Open')} ↗</small></a>`).join('')}</div></section>
        <section class="card"><div class="card-h"><h2>🧲 ${L('כמה המשרה מתאימה לי?', 'How well does the job fit me?')}</h2></div>
          <p class="muted" style="margin-top:0">${L('מדביקים את המודעה, ורואים מה כבר יש לך ומה כדאי להוסיף לקורות החיים. הכל נבדק כאן בדפדפן.', 'Paste the ad and see what you already have and what to add to your CV. It all happens in your browser.')}</p>
          <form class="form" data-form="fit"><label class="field"><span class="sr">${L('טקסט המודעה', 'The ad text')}</span><textarea name="ad" id="ad" dir="auto" required placeholder="${L('מדביקים כאן את דרישות התפקיד...', 'Paste the job requirements here...')}">${esc(ad)}</textarea></label>
          <div class="actions"><button class="btn primary">🧲 ${L('בדיקת התאמה', 'Check the fit')}</button><button type="button" class="btn soft" data-act="ad-demo">🧪 ${L('מודעה לדוגמה', 'Sample ad')}</button></div></form>
          <div id="fit" role="status">${fitHtml()}</div></section>
        <section class="card"><div class="card-h"><h2>➕ ${L('מצאת משרה? שומרים אותה', 'Found a job? Save it')}</h2></div>
          <form class="form" data-form="quick-add"><div class="grid2"><label class="field"><span>${L('תפקיד', 'Role')}</span><input name="role" required value="${esc(L(R.he, R.en))}"></label><label class="field"><span>${L('חברה', 'Company')}</span><input name="company" required placeholder="${L('שם החברה', 'Company name')}"></label></div>
          <label class="field"><span>${L('קישור למשרה', 'Job link')} <small class="hint">(${L('לא חובה', 'optional')})</small></span><input type="url" name="link" dir="ltr" placeholder="https://"></label>
          <div class="actions"><button class="btn primary">🔖 ${L('שמירה למעקב', 'Save to tracker')}</button></div></form></section>
        <section class="card"><h2 style="margin-bottom:10px">💡 ${L('טיפים להגשה', 'Application tips')}</h2><ul class="tips">
          <li>${L('מתאימים את קורות החיים לכל משרה: 3 מילות מפתח מהמודעה בשורה הראשונה.', 'Tailor your CV to every job: 3 keywords from the ad in the first line.')}</li>
          <li>${L('פרויקט עם קישור לאתר חי שווה יותר מעשר שורות של כישורים.', 'One project with a live link beats ten lines of skills.')}</li>
          <li>${L('לא ענו תוך שבוע? שולחים הודעת מעקב קצרה. Jobly כותב אותה בשבילך.', 'No answer in a week? Send a short follow up. Jobly writes it for you.')}</li></ul></section>`;
    },
    after(root) { const s = root.querySelector('#city'); if (s && !s.dataset.on) { s.dataset.on = 1; s.onchange = () => { city = +s.value; K().refresh(); }; } const t = root.querySelector('#ad'); if (t && !t.dataset.on) { t.dataset.on = 1; t.oninput = () => { ad = t.value; }; } }
  };
  /* compare the ad with the skills in the profile */
  function checkFit(text) {
    const mine = `${prof.skills || ''} ${prof.projects || ''} ${prof.degree || ''}`, want = P().skills.filter(([, re]) => re.test(text)).map(([n, re]) => [n, re.test(mine)]);
    const sem = text.match(/(\d)\s*סמסטרים|(\d)\s*semesters/i), days = text.match(/(\d)\s*ימים|(\d)\s*days/i);
    fit = { want, have: want.filter(x => x[1]).length, sem: sem && (sem[1] || sem[2]), days: days && (days[1] || days[2]), noProfile: !prof.skills };
  }
  function fitHtml() {
    if (!fit) return ''; const { L, esc } = K(), n = fit.want.length, pct = n ? Math.round(fit.have / n * 100) : 0;
    if (!n) return `<p class="note">🤔 ${L('לא זיהיתי טכנולוגיות במודעה. כדאי להדביק את חלק הדרישות.', 'No technologies found in the ad. Try pasting the requirements part.')}</p>`;
    return `<div class="fit"><div class="ring" style="--p:${pct}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bgc" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42"/></svg><b>${pct}%</b></div>
      <div class="grow"><b>${fit.noProfile ? L('הפרופיל עוד ריק, אז אי אפשר לדעת מה כבר יש לך', 'Your profile is still empty, so we cannot tell what you have') : pct >= 60 ? L('התאמה טובה, שווה לשלוח היום', 'A good fit, worth sending today') : pct >= 30 ? L('יש בסיס. מדגישים את מה שיש, ושולחים', 'A real base. Highlight what you have and send it') : L('פער גדול, אבל דרישות הן לא רשימת מכולת. אם זה מעניין, מגישים', 'A big gap, but requirements are a wish list. If it interests you, apply')}</b>
      <div class="fit-t">${fit.want.map(([s, ok]) => `<span class="${ok ? 'ok' : ''}">${ok ? '✓' : '+'} ${esc(s)}</span>`).join('')}</div>
      ${fit.sem ? `<p class="muted">🎓 ${L(`מבקשים ${fit.sem} סמסטרים עד סוף התואר. הרבה חברות מתגמשות, אז כדאי לשלוח גם אם זה לא מדויק.`, `They ask for ${fit.sem} semesters left. Many companies are flexible, so apply even if it is not exact.`)}</p>` : ''}
      <div class="actions">${fit.noProfile ? `<button class="btn soft" data-act="profile">🙋 ${L('מילוי הפרופיל', 'Fill in the profile')}</button>` : ''}<button class="btn soft" data-act="save-ad">🔖 ${L('שמירה למעקב', 'Save to the tracker')}</button><button class="btn soft" data-go="practice">🎤 ${L('תרגול לראיון', 'Practice the interview')}</button></div></div></div>`;
  }

  /* ---------- interview practice ---------- */
  const deck = () => P().cards.map((c, i) => ({ ...c, i })).filter(c => pg === 'all' || c.g === pg);
  const practice = {
    body() {
      const { L, esc, chips, EN } = K(), d = deck(); pi = (pi + d.length) % d.length; const c = d[pi], gr = P().groups.find(x => x[0] === c.g), done = d.filter(x => known[x.i]).length;
      return `<div class="page-h"><h1>🎤 ${L('תרגול לראיון', 'Interview practice')}</h1></div>
        <p class="tag-tip">${L('עונים בקול, הופכים את הכרטיס ורואים מה כדאי שיהיה בתשובה.', 'Answer out loud, flip the card and see what a good answer includes.')}</p>
        ${chips('pg', [['all', `🗂️ ${L('הכל', 'All')}`], ...P().groups.map(x => [x[0], `${x[1]} ${L(x[2], x[3])}`])], pg, 'scroll')}
        <div class="p-bar" role="img" aria-label="${L(`${done} מתוך ${d.length} מוכנות`, `${done} of ${d.length} ready`)}">${d.map((x, i) => `<i class="${known[x.i] ? 'ok' : ''} ${i === pi ? 'on' : ''}"></i>`).join('')}</div>
        <div class="flip ${flipped ? 'is-back' : ''}" id="flip"><div class="flip-in">
          <div class="flip-f" ${flipped ? 'inert' : ''}><span class="pill">${gr[1]} ${L(gr[2], gr[3])}</span><h2>${esc(EN() ? c.en : c.he)}</h2><p class="muted" id="p-time">${t0 ? '' : L('עד שתי דקות לתשובה', 'Up to two minutes per answer')}</p><button class="btn soft" data-act="flip">🔄 ${L('מה כדאי להגיד?', 'What should I say?')}</button></div>
          <div class="flip-b" ${flipped ? '' : 'inert'}><h2>💡 ${L('תשובה טובה כוללת', 'A good answer includes')}</h2><ul>${(EN() ? c.te : c.th).map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="btn soft" data-act="flip">🔄 ${L('חזרה לשאלה', 'Back to the question')}</button></div></div></div>
        <div class="actions p-act"><button class="btn soft" data-act="p-go" data-d="-1">${L('→ הקודמת', '← Previous')}</button>
          <button class="btn ${rec ? 'primary' : 'soft'}" data-act="rec" aria-pressed="${!!rec}">${rec ? `⏹️ ${L('עצירה', 'Stop')}` : `🎙️ ${L('להקליט את עצמי', 'Record myself')}`}</button>
          <button class="btn primary" data-act="p-ok">${known[c.i] ? `✓ ${L('מוכנה', 'Ready')}` : `👍 ${L('השאלה הזאת מוכנה', 'I am ready for this one')}`}</button>
          <button class="btn soft" data-act="p-go" data-d="1">${L('הבאה ←', 'Next →')}</button></div>
        ${recUrl && !rec ? `<section class="card"><h2 style="margin-bottom:10px">🎧 ${L('ככה זה נשמע', 'This is how it sounds')}</h2><audio controls src="${recUrl}" style="width:100%"></audio><p class="muted" style="margin:8px 0 0">${L('ההקלטה נשארת רק כאן ונמחקת כשסוגרים את הדף.', 'The recording stays only here and is gone when you close the page.')}</p></section>` : ''}`;
    }
  };
  function stopRec() { try { rec && rec.state !== 'inactive' && rec.stop(); } catch { } clearInterval(tick); t0 = 0; }
  async function startRec() {
    const { L, toast, refresh } = K();
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast(L('🎙️ הדפדפן לא תומך בהקלטה', '🎙️ This browser cannot record')); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = [];
      rec = new MediaRecorder(s); rec.ondataavailable = e => parts.push(e.data);
      rec.onstop = () => { s.getTracks().forEach(t => t.stop()); if (recUrl) URL.revokeObjectURL(recUrl); recUrl = URL.createObjectURL(new Blob(parts, { type: rec.mimeType })); rec = null; if (K().tab === 'practice') refresh(); };
      rec.start(); t0 = Date.now(); refresh();
      clearInterval(tick); tick = setInterval(() => { const e = document.getElementById('p-time'), n = Math.floor((Date.now() - t0) / 1000); if (e) { e.textContent = `🔴 ${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}${n >= 90 ? ' · ' + L('זמן לסכם', 'time to wrap up') : ''}`; } if (n >= 180 || K().tab !== 'practice') stopRec(); }, 500);
    } catch { toast(L('🎙️ צריך לאשר את המיקרופון כדי להקליט', '🎙️ Allow the microphone to record')); }
  }

  /* ---------- tracker ---------- */
  const tracker = {
    body() {
      const { L, chips, empty } = K();
      const cnt = k => apps.filter(a => a.status === k).length;
      const list = apps.filter(a => sFilter === 'all' || a.status === sFilter).sort((a, b) => (b.updated || 0) - (a.updated || 0));
      return `<div class="page-h"><h1>📌 ${L('מעקב הגשות', 'Application tracker')}</h1><div class="page-btns"><button class="btn soft" data-act="new-app" style="min-height:42px;padding:0 14px">➕<span class="bt"> ${L('הגשה', 'Application')}</span></button></div></div>
        ${chips('sf', [['all', `🗂️ ${L('הכל', 'All')} <span class="cnt">${apps.length}</span>`], ...ST.map(s => [s[0], `${s[1]} ${L(s[2], s[3])} <span class="cnt">${cnt(s[0])}</span>`])], sFilter, 'scroll')}
        ${apps.length ? `<div class="funnel" aria-hidden="true">${ST.slice(0, 4).map(s => `<div style="--w:${cnt(s[0]) ? Math.max(8, Math.round(cnt(s[0]) / Math.max(1, apps.length) * 100)) : 0}%"><span>${s[1]}</span><i></i><b>${cnt(s[0])}</b></div>`).join('')}</div>` : ''}
        ${apps.some(x => x.demo) ? `<p class="note">🧪 ${L('יש כאן הגשות לדוגמה.', 'There are sample applications here.')} <button class="link-btn" data-act="demo-off">${L('מחיקת הדוגמאות', 'Remove samples')}</button></p>` : ''}
        ${list.length ? `<ul class="list">${list.map(appRow).join('')}</ul>` : empty('🗂️', apps.length ? L('אין הגשות בסטטוס הזה.', 'No applications with this status.') : L('עוד אין הגשות. מוצאים משרה בחיפוש ושומרים אותה כאן.', 'No applications yet. Find a job in Search and save it here.'), apps.length ? '' : `<button class="btn primary" data-go="search">🔎 ${L('לחיפוש', 'To search')}</button> <button class="btn soft" data-act="new-app">➕ ${L('הוספה ידנית', 'Add manually')}</button>`)}`;
    }
  };

  /* ---------- writer ---------- */
  function template(k, a) {
    const { EN } = K(), p = prof, n = p.name || (EN() ? 'Your name' : 'השם שלך');
    const role = a?.role || (EN() ? 'the student position' : 'משרת הסטודנט'), co = a?.company || (EN() ? 'your company' : 'החברה שלכם');
    // Hebrew one letter prefixes: a hyphen before a name in English letters, like ב־Wix
    const P = (pre, w) => /^[\u05D0-\u05EA]/.test(w) ? pre + w : pre + '־' + w;
    const deg = p.degree || (EN() ? 'a Computer Science student' : 'סטודנט/ית למדעי המחשב'), skills = p.skills || (EN() ? 'Java, Python and JavaScript' : 'Java, Python ו־JavaScript');
    const proj = p.projects ? (EN() ? ` Recently I built ${p.projects}.` : ` לאחרונה בניתי ${p.projects}.`) : '';
    const sign = `\n\n${EN() ? 'Best regards' : 'בברכה'},\n${n}${p.phone ? '\n' + p.phone : ''}${p.email ? '\n' + p.email : ''}${p.linkedin ? '\n' + p.linkedin : ''}`;
    const T = EN() ? {
      cover: `Subject: Application for ${role}\n\nHello,\n\nI'm ${n}, ${deg}, and I'm excited to apply for ${role} at ${co}.\nI work with ${skills}, and I enjoy turning ideas into products people actually use.${proj}\n\nI'm looking for a place where I can learn fast and contribute from day one, and ${co} feels like exactly that place. I can work flexible hours alongside my studies.\n\nI'd be glad to talk. My CV is attached.` + sign,
      follow: `Subject: Following up on my application for ${role}\n\nHello,\n\nI applied for ${role} at ${co} a few days ago and wanted to check in. I'm still very interested in the role and would love to tell you more about how I can help the team.\n\nThank you for your time!` + sign,
      thanks: `Subject: Thank you for the interview\n\nHello,\n\nThank you for taking the time to talk with me today about ${role} at ${co}. I really enjoyed hearing about the team and the product, and I left even more excited about the role.\n\nIf you need anything else from me, I'm happy to send it.` + sign,
      recruiter: `Hi! I'm ${n}, ${deg}, working with ${skills}.${proj} I saw the opening for ${role} at ${co} and would love to hear more. Could we talk for a few minutes this week? Thanks!`,
      about: `${n}, ${deg}. I work with ${skills} and love building products that are clean, accessible and pleasant to use.${proj} Looking for a student position in software engineering where I can learn and contribute from day one.`
    } : {
      cover: `נושא: מועמדות ${P('ל', role)}\n\nשלום,\n\nשמי ${n}, ${deg}, ואני שמח/ה להגיש מועמדות ${P('ל', role)} ${P('ב', co)}.\nאני עובד/ת עם ${skills}, ואוהב/ת להפוך רעיונות למוצרים שאנשים באמת משתמשים בהם.${proj}\n\nאני מחפש/ת מקום שבו אוכל ללמוד מהר ולתרום כבר מהיום הראשון, ${P('ו', co)} נראית לי בדיוק המקום הזה. אני גמיש/ה בשעות לצד הלימודים.\n\nאשמח לשיחה. קורות החיים מצורפים.` + sign,
      follow: `נושא: מעקב אחרי המועמדות ${P('ל', role)}\n\nשלום,\n\nהגשתי לפני כמה ימים מועמדות ${P('ל', role)} ${P('ב', co)}, ורציתי לבדוק אם יש עדכון. התפקיד עדיין מאוד מעניין אותי, ואשמח לספר עוד איך אוכל לעזור לצוות.\n\nתודה רבה על הזמן!` + sign,
      thanks: `נושא: תודה על הראיון\n\nשלום,\n\nתודה שהקדשת היום זמן לשיחה על ${role} ${P('ב', co)}. נהניתי מאוד לשמוע על הצוות ועל המוצר, ויצאתי עוד יותר נלהב/ת מהתפקיד.\n\nאם צריך ממני עוד משהו, אשמח לשלוח.` + sign,
      recruiter: `היי! אני ${n}, ${deg}, ועובד/ת עם ${skills}.${proj} ראיתי את המשרה של ${role} ${P('ב', co)} ואשמח לשמוע עוד. אפשר לדבר כמה דקות השבוע? תודה!`,
      about: `${n}, ${deg}. עובד/ת עם ${skills} ואוהב/ת לבנות מוצרים נקיים, נגישים ונעימים לשימוש.${proj} מחפש/ת משרת סטודנט בפיתוח תוכנה, שבה אוכל ללמוד ולתרום מהיום הראשון.`
    };
    return T[k];
  }
  async function generate() {
    const { L, store, toast, refresh, EN } = K(), a = apps.find(x => x.id === draftFor);
    const key = store.get('key', '');
    busy = true; refresh();
    if (!key) { // no personal key: Jobly's own AI service writes it (limited per day), else the template
      try {
        const r = await fetch(AI_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, en: EN(), job: { role: a?.role, company: a?.company, notes: a?.notes }, profile: prof }), signal: AbortSignal.timeout(30000) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.text) throw new Error(j.error || r.status);
        draft = j.text;
      } catch (e) {
        draft = template(kind, a);
        toast(String(e.message) === 'daily limit' ? L('🤖 הגעת למגבלת הכתיבה היומית, הנה טקסט מהתבנית', '🤖 Daily AI limit reached, here is a template text') : L('🤖 ה־AI לא זמין כרגע, הנה טקסט מהתבנית', '🤖 AI is not available right now, here is a template text'));
      }
      busy = false; refresh(); return;
    }
    const k = KINDS.find(x => x[0] === kind);
    const prompt = `${EN() ? 'Write in English' : 'כתוב בעברית טבעית ומקצועית, בלי מקפים ארוכים'}. ${EN() ? 'Write a' : 'כתוב'} ${EN() ? k[3] : k[2]} ${EN() ? 'for a student job application' : 'למועמדות למשרת סטודנט'}.
${EN() ? 'Role' : 'תפקיד'}: ${a?.role || '-'} | ${EN() ? 'Company' : 'חברה'}: ${a?.company || '-'} | ${EN() ? 'Notes about the job' : 'הערות על המשרה'}: ${a?.notes || '-'}
${EN() ? 'Candidate' : 'המועמד/ת'}: ${prof.name || '-'}, ${prof.degree || '-'}. ${EN() ? 'Skills' : 'כישורים'}: ${prof.skills || '-'}. ${EN() ? 'Projects' : 'פרויקטים'}: ${prof.projects || '-'}. ${EN() ? 'Contact' : 'פרטי קשר'}: ${[prof.email, prof.phone, prof.linkedin].filter(Boolean).join(', ') || '-'}.
${EN() ? 'Keep it short, warm and specific. Return only the text.' : 'קצר, חם וספציפי. החזר רק את הטקסט עצמו.'}`;
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: .8 } }) });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json(); draft = (j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '').replace(/[—–]/g, ',').trim() || template(kind, a);
    } catch (e) { draft = template(kind, a); toast(L('🤖 Gemini לא ענה, הנה טקסט מהתבנית', '🤖 Gemini did not answer, here is a template text')); }
    busy = false; refresh();
  }
  const write = {
    body() {
      const { L, esc, chips } = K(), a = apps.find(x => x.id === draftFor);
      return `<div class="page-h"><h1>✍️ ${L('כתיבה', 'Write')}</h1></div>
        ${chips('kind', KINDS.map(k => [k[0], `${k[1]} ${L(k[2], k[3])}`]), kind, 'scroll')}
        <div class="field" style="margin:12px 0"><span>🏢 ${L('בשביל איזו הגשה?', 'For which application?')}</span><select id="for" aria-label="${L('בשביל איזו הגשה?', 'For which application?')}"><option value="">${L('כללי, בלי חברה מסוימת', 'General, no company')}</option>${apps.map(x => `<option value="${x.id}" ${x.id === draftFor ? 'selected' : ''}>${esc(x.company)} · ${esc(x.role)}</option>`).join('')}</select></div>
        ${!prof.name ? `<p class="note">🙋 ${L('כדאי למלא קודם פרופיל, כדי שהשם, התואר והכישורים ייכנסו לטקסט.', 'Fill in your profile first, so your name, degree and skills go into the text.')} <button class="link-btn" data-act="profile">${L('למילוי', 'Fill in')} ←</button></p>` : ''}
        <button class="btn primary wide" data-act="gen" ${busy ? 'disabled' : ''}>${busy ? '⏳ ' + L('כותבים...', 'Writing...') : `✨ ${draft ? L('כתיבה מחדש', 'Write again') : L('כתיבת הטקסט', 'Write the text')}`}</button>
        ${draft ? `<section class="card"><label class="field"><span>📝 ${L('הטקסט, אפשר לערוך', 'The text, edit freely')}</span><textarea id="draft" rows="12" dir="auto">${esc(draft)}</textarea></label>
          <div class="actions" style="margin-top:12px"><button class="btn primary" data-act="copy-draft">📋 ${L('העתקה', 'Copy')}</button>
          <a class="btn soft" id="mail" href="mailto:?subject=${encodeURIComponent((draft.match(/^(?:נושא|Subject): (.*)$/m) || [, ''])[1])}&body=${encodeURIComponent(draft.replace(/^(?:נושא|Subject): .*\n+/m, ''))}">📧 ${L('למייל', 'To email')}</a>
          ${a ? `<button class="btn soft" data-act="draft-note">📎 ${L('שמירה בהגשה', 'Save to application')}</button>` : ''}</div></section>` : `<div class="card empty"><span class="big">✍️</span>${L('בוחרים סוג טקסט ולוחצים על "כתיבת הטקסט".', 'Pick a kind of text and tap "Write the text".')}</div>`}`;
    },
    after(root) {
      const s = root.querySelector('#for'); if (s && !s.dataset.on) { s.dataset.on = 1; s.onchange = () => { draftFor = s.value; draft = ''; K().refresh(); }; }
      const t = root.querySelector('#draft'); if (t && !t.dataset.on) { t.dataset.on = 1; t.oninput = () => { draft = t.value; const m = root.querySelector('#mail'); if (m) m.href = `mailto:?subject=${encodeURIComponent((draft.match(/^(?:נושא|Subject): (.*)$/m) || [, ''])[1])}&body=${encodeURIComponent(draft.replace(/^(?:נושא|Subject): .*\n+/m, ''))}`; }; }
    }
  };

  /* ---------- sheets ---------- */
  function appSheet(id, pre = {}) {
    const { L, esc, sheet } = K(), a = id ? apps.find(x => x.id === id) : { role: '', company: '', link: '', status: 'saved', next: '', notes: '', ...pre };
    if (!a) return;
    sheet(() => `<h2 id="sheet-title">${id ? '✏️ ' + esc(a.company) : '➕ ' + L('הגשה חדשה', 'New application')}</h2>
      <form class="form" data-form="app" data-id="${id || ''}"><div class="grid2"><label class="field"><span>${L('תפקיד', 'Role')}</span><input name="role" required maxlength="80" value="${esc(a.role)}"></label>
      <label class="field"><span>${L('חברה', 'Company')}</span><input name="company" required maxlength="60" value="${esc(a.company)}"></label></div>
      <div class="field"><span>${L('סטטוס', 'Status')}</span><div class="chips" style="flex-wrap:wrap">${ST.map(s => `<label class="st-pick"><input type="radio" name="status" value="${s[0]}" ${s[0] === a.status ? 'checked' : ''}><span>${s[1]} ${L(s[2], s[3])}</span></label>`).join('')}</div></div>
      <div class="grid2"><label class="field"><span>${L('צעד הבא', 'Next step')}</span><input type="date" name="next" value="${esc(a.next)}"></label>
      <label class="field"><span>${L('קישור', 'Link')}</span><input type="url" name="link" dir="ltr" value="${esc(a.link)}" placeholder="https://"></label></div>
      <label class="field"><span>${L('הערות', 'Notes')}</span><textarea name="notes" maxlength="2000" placeholder="${L('איש קשר, שאלות מהראיון, מה ביקשו...', 'Contact, interview questions, what they asked for...')}">${esc(a.notes)}</textarea></label>
      <div class="actions"><button class="btn primary">💾 ${L('שמירה', 'Save')}</button>${id ? `${a.link ? `<a class="btn soft" href="${esc(a.link)}" target="_blank" rel="noopener">↗ ${L('למשרה', 'Open job')}</a>` : ''}<button type="button" class="btn danger" data-act="del-app" data-id="${id}">🗑️</button>` : ''}</div></form>`);
  }
  function profileSheet() {
    const { L, esc, sheet } = K(), f = (k, he, en, ph = '', type = 'text') => `<label class="field"><span>${L(he, en)}</span><input type="${type}" name="${k}" value="${esc(prof[k] || '')}" placeholder="${ph}" ${type === 'email' || type === 'url' || type === 'tel' ? 'dir="ltr"' : ''}></label>`;
    sheet(() => `<h2 id="sheet-title">🙋 ${L('הפרופיל שלי', 'My profile')}</h2><form class="form" data-form="prof">
      <div class="grid2">${f('name', 'שם מלא', 'Full name')}${f('degree', 'תואר ושנה', 'Degree and year', L('סטודנטית שנה ג׳ למדעי המחשב', '3rd year Computer Science student'))}</div>
      ${f('skills', 'כישורים', 'Skills', 'Java, Python, React, SQL')}
      <label class="field"><span>${L('פרויקטים בולטים', 'Top projects')}</span><textarea name="projects" rows="3" placeholder="${L('למשל: אתר מפה למסעדות כשרות עם 500 משתמשים', 'e.g. a map site for kosher restaurants with 500 users')}">${esc(prof.projects || '')}</textarea></label>
      <div class="grid2">${f('email', 'אימייל', 'Email', 'name@mail.com', 'email')}${f('phone', 'טלפון', 'Phone', '050-0000000', 'tel')}</div>
      ${f('linkedin', 'לינקדאין', 'LinkedIn', 'https://linkedin.com/in/...', 'url')}
      <div class="actions"><button class="btn primary">💾 ${L('שמירה', 'Save')}</button></div></form>`);
  }
  function aiSheet() {
    const { L, sheet, store, esc } = K();
    sheet(() => `<h2 id="sheet-title">🤖 ${L('כתיבה עם Gemini', 'Writing with Gemini')}</h2><p class="muted" style="margin-top:-6px">${L('כל טקסט נכתב עם Gemini במיוחד בשבילך לפי המשרה והפרופיל, בלי שום הגדרה. יש מגבלה יומית קטנה, ואם רוצים בלי מגבלה אפשר לחבר מפתח חינמי משלך.', 'Every text is written with Gemini just for you, from the job and your profile, with no setup. There is a small daily limit, and you can connect your own free key for no limit.')}</p>
      <form class="form" data-form="key"><label class="field"><span>${L('מפתח API', 'API key')}</span><input type="password" name="key" dir="ltr" autocomplete="off" value="${esc(store.get('key', ''))}" placeholder="AIza..."><small class="hint">${L('נשמר רק בדפדפן הזה.', 'Kept only in this browser.')} <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener">${L('איך משיגים מפתח?', 'How do I get a key?')}</a></small></label>
      <div class="actions"><button class="btn primary">💾 ${L('שמירה', 'Save')}</button>${store.get('key', '') ? `<button type="button" class="btn soft" data-act="key-off">🔌 ${L('ניתוק', 'Disconnect')}</button>` : ''}</div></form>`);
  }
  function upsert(id, data, quiet) {
    const { L, refresh, confetti } = K(), toast = quiet ? () => { } : K().toast;
    if (data.status && data.status !== 'saved') { const o = apps.find(x => x.id === id); if (!o || !o.sentAt) data.sentAt = Date.now(); }
    if (id) { const a = apps.find(x => x.id === id), was = a.status; Object.assign(a, data, { updated: Date.now() }); if (a.status === 'offer' && was !== 'offer') confetti(innerWidth / 2, 200, 90); else if (a.status === 'interview' && was !== 'interview') confetti(innerWidth / 2, 200, 40); toast(`💾 ${L('עודכן', 'Updated')}`); }
    else { apps.push({ id: K().uid(), created: Date.now(), updated: Date.now(), status: 'saved', next: '', notes: '', link: '', ...data }); toast(`🔖 ${L('נשמר למעקב', 'Saved to the tracker')}`); }
    save(); refresh();
  }

  window.APP = {
    id: 'jobly', name: 'Jobly', repo: 'jobly',
    sub: ['עבודה לסטודנטים', 'Student jobs'],
    title: ['Jobly · עבודה לסטודנטים', 'Jobly · Student jobs'],
    desc: ['Jobly: מוצאים משרת סטודנט, עוקבים אחרי כל מועמדות וכותבים מכתבים מקצועיים בעזרת AI.', 'Jobly: find a student job, track every application and write professional texts with AI.'],
    tagline: ['מוצאים משרת סטודנט, עוקבים אחרי כל הגשה וכותבים מכתבים מקצועיים', 'Find a student job, track every application and write professional texts'],
    privacy: { he: 'כל ההגשות והפרופיל נשמרים רק בדפדפן שלך. החיפוש פותח את אתרי הדרושים עצמם בלשונית חדשה. כשכותבים טקסט עם AI, נשלחים ל־Gemini של Google (דרך שירות קטן של Jobly, או ישירות אם חיברת מפתח משלך) רק פרטי המשרה והפרופיל. Jobly לא שומר אותם, אבל Google עשויים להשתמש בהם לשיפור Gemini, ולכן לא כדאי לכתוב שם פרטים רגישים.', en: 'All applications and your profile are kept only in your browser. Search opens the job sites themselves in a new tab. When you write a text with AI, only the job details and your profile are sent to Google Gemini (through a small Jobly service, or directly if you connected your own key). Jobly keeps nothing, but Google may use them to improve Gemini, so avoid writing sensitive details there.' },
    terms: { he: 'Jobly לא קשור לאתרי הדרושים שאליהם הוא מקשר. כדאי לקרוא כל טקסט שנוצר לפני ששולחים אותו.', en: 'Jobly is not connected to the job sites it links to. Read every generated text before sending it.' },
    help: [['🔎', 'מחפשים בכל האתרים', 'בוחרים תחום ועיר ופותחים חיפוש מוכן ב־LinkedIn, AllJobs, Drushim ועוד.', 'Search every site', 'Pick a field and a city and open a ready search on LinkedIn, AllJobs, Drushim and more.'],
      ['📌', 'עוקבים אחרי כל הגשה', 'שמורה, הוגשה, ראיון, הצעה. עם תאריך לצעד הבא, כדי ששום דבר לא יתפספס.', 'Track every application', 'Saved, applied, interview, offer. With a next step date so nothing slips.'],
      ['🧲', 'בודקים התאמה', 'מדביקים מודעה ורואים אילו כישורים כבר יש לך ומה להוסיף.', 'Check the fit', 'Paste an ad and see which skills you have and what to add.'],
      ['🎤', 'מתכוננים לראיון', 'כרטיסי שאלות עם נקודות לתשובה, והקלטה כדי לשמוע את עצמך.', 'Get ready for the interview', 'Question cards with answer points, and a recorder to hear yourself.'],
      ['✍️', 'כותבים בלחיצה', 'מכתב מקדים, מעקב, תודה אחרי ראיון והודעה למגייס, עם הפרטים שלך.', 'Write in one tap', 'Cover letter, follow up, thank you note and a recruiter message, with your details.'],
      ['🤖', 'כתיבה עם AI', 'כל טקסט נכתב עם Gemini במיוחד למשרה, בלי מפתח ובלי הגדרות.', 'Writing with AI', 'Every text is written with Gemini for the job, no key and no setup.']],
    views: [{ id: 'home', icon: '🏠', he: 'בית', en: 'Home', ...home }, { id: 'search', icon: '🔎', he: 'חיפוש', en: 'Search', ...search }, { id: 'tracker', icon: '📌', he: 'מעקב', en: 'Tracker', ...tracker }, { id: 'write', icon: '✍️', he: 'כתיבה', en: 'Write', ...write }, { id: 'practice', icon: '🎤', he: 'ראיון', en: 'Interview', ...practice }],
    badges: () => ({ tracker: apps.filter(a => a.next && a.next <= today() && !['offer', 'no'].includes(a.status)).length }),
    fab: t => t === 'tracker' || t === 'home' ? K().L('הגשה חדשה', 'New application') : null,
    onFab() { appSheet(); },
    onChip(g, v) { if (g === 'sf') { sFilter = v; K().refresh(); } if (g === 'role') { role = v; K().refresh(); } if (g === 'pg') { pg = v; pi = 0; flipped = false; K().refresh(); } if (g === 'kind') { kind = v; draft = ''; K().refresh(); } },
    init() { apps = K().store.get('apps', []); prof = K().store.get('prof', {}); known = K().store.get('known', {}); goal = K().store.get('goal', 5); },
    forms: {
      fit(f, d) { ad = String(d.get('ad')).trim(); checkFit(ad); K().refresh(); setTimeout(() => document.getElementById('fit')?.scrollIntoView({ block: 'nearest', behavior: K().calm() ? 'auto' : 'smooth' }), 60); if (fit.want.length && fit.have / fit.want.length >= .6) K().confetti(innerWidth / 2, 240, 40); },
      'quick-add'(f, d) { upsert(null, { role: d.get('role').trim(), company: d.get('company').trim(), link: d.get('link').trim() }); f.reset(); },
      app(f, d) { const id = f.dataset.id; K().closeSheet(); upsert(id, { role: d.get('role').trim(), company: d.get('company').trim(), status: d.get('status') || 'saved', next: d.get('next') || '', link: d.get('link').trim(), notes: d.get('notes').trim() }); },
      prof(f, d) { ['name', 'degree', 'skills', 'projects', 'email', 'phone', 'linkedin'].forEach(k => prof[k] = String(d.get(k) || '').trim()); save(); K().closeSheet(); K().refresh(); K().toast(K().L('✅ הפרופיל נשמר', '✅ Profile saved')); },
      key(f, d) { const k = String(d.get('key') || '').trim(); K().store.set('key', k); K().closeSheet(); K().refresh(); K().toast(k ? K().L('🤖 Gemini מחובר', '🤖 Gemini connected') : K().L('🔌 המפתח הוסר', '🔌 Key removed')); }
    },
    acts: {
      goal(a) { goal = Math.max(1, Math.min(12, goal + +a.dataset.d)); K().store.set('goal', goal); K().refresh(); document.querySelector(`[data-act="goal"][data-d="${a.dataset.d}"]`)?.focus({ preventScroll: true }); },
      advance(a) { const x = apps.find(y => y.id === a.dataset.id), old = { status: x.status, sentAt: x.sentAt }, r = a.getBoundingClientRect(); upsert(x.id, { status: a.dataset.to }, true); window.Play && a.dataset.to === 'applied' && Play.go(r.left + r.width / 2, r.top); K().toast(`${st(x.status)[1]} ${K().esc(x.company)}: ${stLabel(x.status)}`, { undo: () => { Object.assign(x, old); save(); K().refresh(); } }); },
      demo() {
        const L = K().L, now = Date.now();
        [['Wix', L('סטודנט/ית לפיתוח', 'Software student'), 'applied', 2], ['monday.com', L('סטודנט/ית Frontend', 'Frontend student'), 'interview', 1], ['Intel', L('סטודנט/ית ML', 'ML student'), 'saved', 4], ['Check Point', L('סטודנט/ית QA', 'QA student'), 'applied', 6]]
          .forEach(([company, role, status, n], i) => apps.push({ id: K().uid(), demo: true, company, role, status, next: inDays(n), link: '', notes: '', created: now - i * 36e5, updated: now - i * 36e5, sentAt: status === 'saved' ? 0 : now }));
        save(); K().refresh(); K().toast(L('🧪 נוספו 4 הגשות לדוגמה', '🧪 4 sample applications added'), { ms: 8000, undo: () => { apps = apps.filter(x => !x.demo); save(); K().refresh(); } });
      },
      'demo-off'() { const old = apps; apps = apps.filter(x => !x.demo); save(); K().refresh(); K().toast(K().L('🧹 הדוגמאות נמחקו', '🧹 Samples removed'), { undo: () => { apps = old; save(); K().refresh(); } }); },
      'ad-demo'() { ad = K().L('דרוש/ה סטודנט/ית לפיתוח תוכנה בתל אביב, 3 ימים בשבוע.\nדרישות: 3 סמסטרים לפחות עד סוף התואר, ניסיון ב־Python או Java, היכרות עם React ו־JavaScript, עבודה עם Git ו־SQL.\nיתרון: Docker, Linux.', 'Software engineering student in Tel Aviv, 3 days a week.\nRequirements: at least 3 semesters left, Python or Java, React and JavaScript, Git and SQL.\nPlus: Docker, Linux.'); checkFit(ad); K().refresh(); },
      'save-ad'() { const R = J().roles.find(r => r.id === role); appSheet(null, { role: K().L(R.he, R.en), notes: ad.slice(0, 1900) }); },
      flip() { flipped = !flipped; const f = document.getElementById('flip'); f.classList.toggle('is-back', flipped); f.querySelector('.flip-f').inert = flipped; f.querySelector('.flip-b').inert = !flipped; f.querySelector(flipped ? '.flip-b .btn' : '.flip-f .btn').focus({ preventScroll: true }); },
      'p-go'(a) { stopRec(); pi += +a.dataset.d; flipped = false; K().refresh(); },
      'p-ok'(a) { const d = deck(), c = d[pi]; known[c.i] = !known[c.i]; if (!known[c.i]) delete known[c.i]; K().store.set('known', known); stopRec(); if (known[c.i]) { if (d.every(x => known[x.i])) K().confetti(innerWidth / 2, 220, 90); else { pi++; flipped = false; } } K().refresh(); },
      rec() { rec ? stopRec() : startRec(); },
      app(a) { appSheet(a.dataset.id); }, 'new-app'() { appSheet(); },
      'del-app'(a) { const i = apps.findIndex(x => x.id === a.dataset.id); if (i < 0) return; const [x] = apps.splice(i, 1); save(); K().closeSheet(); K().refresh(); K().toast(`🗑️ ${K().esc(x.company)} ${K().L('נמחקה', 'deleted')}`, { undo: () => { apps.splice(i, 0, x); save(); K().refresh(); } }); },
      'write-for'(a) { draftFor = a.dataset.id; const x = apps.find(y => y.id === draftFor); kind = x && x.status === 'interview' ? 'thanks' : x && x.status === 'applied' ? 'follow' : 'cover'; draft = ''; K().go('write'); },
      gen: generate,
      'copy-draft'() { K().copy(draft, K().L('📋 הטקסט הועתק', '📋 Text copied')); },
      'draft-note'() { const a = apps.find(x => x.id === draftFor); if (!a) return; a.notes = (a.notes ? a.notes + '\n\n' : '') + draft; a.updated = Date.now(); save(); K().toast(K().L('📎 נשמר בהערות של ההגשה', '📎 Saved in the application notes')); },
      opened(a) { K().toast(`↗ ${K().L('נפתח', 'Opened')} ${K().esc(a.dataset.s)}. ${K().L('מצאת משהו? שומרים אותו למטה', 'Found something? Save it below')}`); },
      profile: profileSheet, ai: aiSheet,
      'key-off'() { K().store.set('key', ''); K().closeSheet(); K().refresh(); K().toast(K().L('🔌 Gemini נותק', '🔌 Gemini disconnected')); },
      'backup-full'() {
        const data = { app: 'jobly', v: 1, at: new Date().toISOString(), apps, prof };
        K().download('jobly-backup.json', JSON.stringify(data, null, 2), 'application/json');
        K().toast(K().L(`🗄️ הגיבוי ירד (${apps.length} הגשות)`, `🗄️ Backup downloaded (${apps.length} applications)`));
      },
      restore() {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
        inp.onchange = async () => {
          const f = inp.files && inp.files[0]; if (!f) return; const L = K().L;
          try {
            if (f.size > 5e6) throw new Error('big');
            const d = JSON.parse(await f.text());
            if (!d || d.app !== 'jobly' || !Array.isArray(d.apps)) throw new Error('shape');
            const clean = d.apps.filter(a => a && typeof a === 'object' && typeof a.id === 'string').slice(0, 2000)
              .map(a => ({ ...a, role: String(a.role || ''), company: String(a.company || ''), notes: String(a.notes || ''), link: /^https?:\/\//.test(a.link || '') ? String(a.link) : '', status: ST.some(t => t[0] === a.status) ? a.status : 'saved', updated: +a.updated || Date.now() }));
            const before = apps.slice(), prevProf = { ...prof };
            const byId = new Map(apps.map(a => [a.id, a])); clean.forEach(a => byId.set(a.id, a));
            apps = [...byId.values()]; if (d.prof && typeof d.prof === 'object') prof = { ...prof, ...d.prof };
            save(); K().refresh();
            K().toast(L(`♻️ שוחזרו ${clean.length} הגשות`, `♻️ Restored ${clean.length} applications`), { undo: () => { apps = before; prof = prevProf; save(); K().refresh(); } });
          } catch { K().toast(L('😕 זה לא קובץ גיבוי של Jobly', '😕 That is not a Jobly backup file')); }
        };
        inp.click();
      },
      backup() {
        if (!apps.length) { K().toast(K().L('עוד אין הגשות לגבות', 'No applications to back up yet')); return; }
        const q = s => `"${String(s || '').replace(/"/g, '""')}"`;
        const csv = '﻿' + [['Role', 'Company', 'Status', 'Next step', 'Link', 'Notes'].join(','), ...apps.map(a => [a.role, a.company, stLabel(a.status), a.next, a.link, a.notes].map(q).join(','))].join('\n');
        K().download('jobly-applications.csv', csv, 'text/csv'); K().toast(K().L('💾 הקובץ ירד, נפתח באקסל', '💾 Downloaded, opens in Excel'));
      }
    }
  };
})();

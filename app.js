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
  const save = () => { K().store.set('apps', apps); K().store.set('prof', prof); };
  const st = k => ST.find(s => s[0] === k) || ST[0];
  const today = () => new Date().toISOString().slice(0, 10);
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
      return `<section class="hello"><p class="date">${new Date().toLocaleDateString(K().LOC(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>${greet}${prof.name ? ', ' + esc(prof.name.split(' ')[0]) : ''} <span class="wave">🚀</span></h1><p class="sub">${L('המשרה הבאה שלך מתחילה בהגשה אחת', 'Your next job starts with one application')}</p><img src="logo.svg" alt="" class="hello-art" width="96" height="96"></section>
      <div class="stats"><button class="stat ring-card" data-go="tracker" aria-label="${L(`${pct} אחוז מההגשות הגיעו לראיון`, `${pct} percent of applications reached an interview`)}"><div class="ring" style="--p:${pct}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bgc" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42"/></svg><b>${pct}%</b></div><span class="l">${L('מההגשות הגיעו לראיון', 'of applications got an interview')}</span></button>
        <button class="stat s-shop" data-go="tracker"><span class="n">📨 ${sent.length}</span><span class="l">${L('הגשות', 'Applications')}</span></button>
        <button class="stat s-pts" data-go="tracker"><span class="n">🎤 ${inter.length}</span><span class="l">${L('ראיונות והצעות', 'Interviews and offers')}</span></button></div>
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
    const { L, esc, fmtDate } = K(), s = st(a.status), late = a.next && a.next < today();
    return `<li class="item"><button class="i-main" data-act="app" data-id="${a.id}"><span class="t-emoji" aria-hidden="true">${s[1]}</span><span class="t-txt"><b>${esc(a.role)}</b><span class="meta"><span>🏢 ${esc(a.company)}</span><span>${stLabel(a.status)}</span>${a.next ? `<span class="${late ? 'due-late' : a.next === today() ? 'due-today' : ''}">⏰ ${fmtDate(a.next, { day: 'numeric', month: 'short' })}</span>` : ''}</span></span></button>
      <button class="i-btn" data-act="write-for" data-id="${a.id}" aria-label="${L('כתיבת מכתב ל', 'Write a text for ')}${esc(a.company)}" title="${L('כתיבת מכתב', 'Write a text')}">✍️</button></li>`;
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
        <section class="card"><div class="card-h"><h2>➕ ${L('מצאת משרה? שומרים אותה', 'Found a job? Save it')}</h2></div>
          <form class="form" data-form="quick-add"><div class="grid2"><label class="field"><span>${L('תפקיד', 'Role')}</span><input name="role" required value="${esc(L(R.he, R.en))}"></label><label class="field"><span>${L('חברה', 'Company')}</span><input name="company" required placeholder="${L('שם החברה', 'Company name')}"></label></div>
          <label class="field"><span>${L('קישור למשרה', 'Job link')} <small class="hint">(${L('לא חובה', 'optional')})</small></span><input type="url" name="link" dir="ltr" placeholder="https://"></label>
          <div class="actions"><button class="btn primary">🔖 ${L('שמירה למעקב', 'Save to tracker')}</button></div></form></section>
        <section class="card"><h2 style="margin-bottom:10px">💡 ${L('טיפים להגשה', 'Application tips')}</h2><ul class="tips">
          <li>${L('מתאימים את קורות החיים לכל משרה: 3 מילות מפתח מהמודעה בשורה הראשונה.', 'Tailor your CV to every job: 3 keywords from the ad in the first line.')}</li>
          <li>${L('פרויקט עם קישור לאתר חי שווה יותר מעשר שורות של כישורים.', 'One project with a live link beats ten lines of skills.')}</li>
          <li>${L('לא ענו תוך שבוע? שולחים הודעת מעקב קצרה. Jobly כותב אותה בשבילך.', 'No answer in a week? Send a short follow up. Jobly writes it for you.')}</li></ul></section>`;
    },
    after(root) { const s = root.querySelector('#city'); if (s && !s.dataset.on) { s.dataset.on = 1; s.onchange = () => { city = +s.value; K().refresh(); }; } }
  };

  /* ---------- tracker ---------- */
  const tracker = {
    body() {
      const { L, chips, empty } = K();
      const cnt = k => apps.filter(a => a.status === k).length;
      const list = apps.filter(a => sFilter === 'all' || a.status === sFilter).sort((a, b) => (b.updated || 0) - (a.updated || 0));
      return `<div class="page-h"><h1>📌 ${L('מעקב הגשות', 'Application tracker')}</h1><div class="page-btns"><button class="btn soft" data-act="new-app" style="min-height:42px;padding:0 14px">➕<span class="bt"> ${L('הגשה', 'Application')}</span></button></div></div>
        ${chips('sf', [['all', `🗂️ ${L('הכל', 'All')} <span class="cnt">${apps.length}</span>`], ...ST.map(s => [s[0], `${s[1]} ${L(s[2], s[3])} <span class="cnt">${cnt(s[0])}</span>`])], sFilter, 'scroll')}
        ${apps.length ? `<div class="funnel" aria-hidden="true">${ST.slice(0, 4).map(s => `<div style="--w:${Math.max(8, Math.round(cnt(s[0]) / Math.max(1, apps.length) * 100))}%"><span>${s[1]}</span><i></i><b>${cnt(s[0])}</b></div>`).join('')}</div>` : ''}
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
        <div class="field" style="margin:12px 0"><span>🏢 ${L('בשביל איזו הגשה?', 'For which application?')}</span><select id="for"><option value="">${L('כללי, בלי חברה מסוימת', 'General, no company')}</option>${apps.map(x => `<option value="${x.id}" ${x.id === draftFor ? 'selected' : ''}>${esc(x.company)} · ${esc(x.role)}</option>`).join('')}</select></div>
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
  function upsert(id, data) {
    const { L, toast, refresh, confetti } = K();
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
      ['✍️', 'כותבים בלחיצה', 'מכתב מקדים, מעקב, תודה אחרי ראיון והודעה למגייס, עם הפרטים שלך.', 'Write in one tap', 'Cover letter, follow up, thank you note and a recruiter message, with your details.'],
      ['🤖', 'כתיבה עם AI', 'כל טקסט נכתב עם Gemini במיוחד למשרה, בלי מפתח ובלי הגדרות.', 'Writing with AI', 'Every text is written with Gemini for the job, no key and no setup.']],
    views: [{ id: 'home', icon: '🏠', he: 'בית', en: 'Home', ...home }, { id: 'search', icon: '🔎', he: 'חיפוש', en: 'Search', ...search }, { id: 'tracker', icon: '📌', he: 'מעקב', en: 'Tracker', ...tracker }, { id: 'write', icon: '✍️', he: 'כתיבה', en: 'Write', ...write }],
    badges: () => ({ tracker: apps.filter(a => a.next && a.next <= today() && !['offer', 'no'].includes(a.status)).length }),
    fab: t => t === 'tracker' || t === 'home' ? K().L('הגשה חדשה', 'New application') : null,
    onFab() { appSheet(); },
    onChip(g, v) { if (g === 'sf') { sFilter = v; K().refresh(); } if (g === 'role') { role = v; K().refresh(); } if (g === 'kind') { kind = v; draft = ''; K().refresh(); } },
    init() { apps = K().store.get('apps', []); prof = K().store.get('prof', {}); },
    forms: {
      'quick-add'(f, d) { upsert(null, { role: d.get('role').trim(), company: d.get('company').trim(), link: d.get('link').trim() }); f.reset(); },
      app(f, d) { const id = f.dataset.id; K().closeSheet(); upsert(id, { role: d.get('role').trim(), company: d.get('company').trim(), status: d.get('status') || 'saved', next: d.get('next') || '', link: d.get('link').trim(), notes: d.get('notes').trim() }); },
      prof(f, d) { ['name', 'degree', 'skills', 'projects', 'email', 'phone', 'linkedin'].forEach(k => prof[k] = String(d.get(k) || '').trim()); save(); K().closeSheet(); K().refresh(); K().toast(K().L('✅ הפרופיל נשמר', '✅ Profile saved')); },
      key(f, d) { const k = String(d.get('key') || '').trim(); K().store.set('key', k); K().closeSheet(); K().refresh(); K().toast(k ? K().L('🤖 Gemini מחובר', '🤖 Gemini connected') : K().L('🔌 המפתח הוסר', '🔌 Key removed')); }
    },
    acts: {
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

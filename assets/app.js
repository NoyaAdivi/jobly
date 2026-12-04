// Jobly: routing, job search links, application tracker and AI drafting. Data lives in localStorage only.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => new Date().toISOString().slice(0, 10);

  let jobs = load('jobly-jobs', []);
  let profile = load('jobly-profile', {});
  const saveJobs = () => { save('jobly-jobs', jobs); renderBoard(); renderStats(); fillJobSelect(); };

  const toast = (msg) => {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2600);
  };

  /* ---------- router + reveal ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  const route = () => {
    const name = (location.hash.replace('#/', '') || 'home').split('?')[0];
    const view = $(`[data-view="${name}"]`) ? name : 'home';
    $$('.view').forEach((v) => (v.hidden = v.dataset.view !== view));
    $$('nav a').forEach((a) => a.classList.toggle('on', a.dataset.nav === view));
    $$(`[data-view="${view}"] .reveal`).forEach((el, i) => { el.style.transitionDelay = i * 60 + 'ms'; io.observe(el); });
    if (view === 'write') updateProfileHint();
    document.title = (LANG() === 'en' ? 'Jobly · Student jobs without the headache' : 'Jobly · משרות סטודנט בלי כאב ראש');
    $('#main').focus({ preventScroll: true }); scrollTo({ top: 0 });
  };
  addEventListener('hashchange', route);

  /* ---------- statuses ---------- */
  const STATUS = [
    { id: 'saved', he: '⭐ שמורות', en: '⭐ Saved', c: 'var(--sky)' },
    { id: 'applied', he: '📨 הגשתי', en: '📨 Applied', c: 'var(--lilac)' },
    { id: 'interview', he: '🗣️ ראיון', en: '🗣️ Interview', c: 'var(--butter)' },
    { id: 'offer', he: '🎉 הצעה', en: '🎉 Offer', c: 'var(--mint)' },
    { id: 'rejected', he: '🌧️ לא הפעם', en: '🌧️ Not this time', c: 'var(--peach-deep)' },
  ];
  const sName = (s) => s[LANG()];
  const fillStatus = () => { const v = $('#dlg-status').value; $('#dlg-status').innerHTML = STATUS.map((s) => `<option value="${s.id}">${sName(s)}</option>`).join(''); if (v) $('#dlg-status').value = v; };

  /* ---------- home stats ---------- */
  const renderStats = () => {
    const count = (id) => jobs.filter((j) => j.status === id).length;
    const due = jobs.filter((j) => j.follow && j.follow <= today() && !['offer', 'rejected'].includes(j.status)).length;
    $('#home-stats').innerHTML = [
      [jobs.length, tx('משרות במעקב', 'jobs tracked')], [count('applied') + count('interview') + count('offer'), tx('הגשות', 'applications')],
      [count('interview'), tx('ראיונות', 'interviews')], [due, tx('פולואפים להיום', 'follow-ups due')],
    ].map(([n, l]) => `<a class="stat" href="#/tracker"><b data-count="${n}">${n}</b><span>${l}</span></a>`).join('');
  };

  /* ---------- search ---------- */
  const SUGGEST = ['Software Engineer Student', 'Junior Developer', 'ML Student', 'Data Student', 'QA Automation Student', 'Full Stack Student', 'Backend Student', 'סטודנט מדעי המחשב'];
  $('#q-chips').innerHTML = SUGGEST.map((s) => `<button type="button" class="chip">${esc(s)}</button>`).join('');
  $('#q').value = load('jobly-q', SUGGEST[0]);
  $('#q-chips').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    $('#q').value = b.textContent; renderSites();
  });

  const g = (q, tbs) => 'https://www.google.com/search?q=' + encodeURIComponent(q) + (tbs ? '&tbs=qdr:' + tbs : '');
  const sites = () => {
    const q = $('#q').value.trim() || SUGGEST[0], loc = $('#loc').value, age = +$('#age').value;
    const days = Math.round(age / 86400), tbs = days <= 1 ? 'd' : days <= 7 ? 'w' : 'm';
    const place = loc === 'Israel' ? 'Israel' : loc + ' Israel', e = encodeURIComponent;
    return [
      { n: 'LinkedIn Jobs', d: tx('הכי הרבה משרות סטודנט', 'The most student jobs'), i: '💼', bg: 'var(--sky-soft)', u: `https://www.linkedin.com/jobs/search/?keywords=${e(q)}&location=${e(place)}&f_TPR=r${age}` },
      { n: tx('פוסטים בלינקדין', 'LinkedIn posts'), d: tx('גיוסים שמפורסמים בפוסטים', 'Hiring posts from people'), i: '📣', bg: 'var(--lilac-soft)', u: `https://www.linkedin.com/search/results/content/?keywords=${e(q + ' hiring')}&sortBy=%22date_posted%22` },
      { n: 'Indeed', d: tx('מנוע משרות בינלאומי', 'Global job search'), i: '🔵', bg: 'var(--sky-soft)', u: `https://il.indeed.com/jobs?q=${e(q)}&l=${e(loc)}&fromage=${days}` },
      { n: 'Google Jobs', d: tx('מרכז משרות מכל האתרים', 'Jobs gathered from everywhere'), i: '🌈', bg: 'var(--mint-soft)', u: `https://www.google.com/search?q=${e(q + ' ' + place)}&ibp=htl;jobs` },
      { n: 'Comeet', d: tx('עמודי הקריירה של סטארטאפים', 'Startup career pages'), i: '🚀', bg: 'var(--peach-soft)', u: g(`site:comeet.com/jobs ${q} ${place}`, tbs) },
      { n: 'Greenhouse + Lever', d: tx('משרות ישירות מחברות הייטק', 'Straight from tech companies'), i: '🌱', bg: 'var(--mint-soft)', u: g(`(site:boards.greenhouse.io OR site:job-boards.greenhouse.io OR site:jobs.lever.co) ${q} ${place}`, tbs) },
      { n: 'AllJobs', d: tx('אתר הדרושים הישראלי', 'Israeli job board'), i: '🟠', bg: 'var(--butter-soft)', u: g(`site:alljobs.co.il ${q}`, tbs) },
      { n: 'Drushim', d: tx('משרות סטודנטים בישראל', 'Student jobs in Israel'), i: '🟣', bg: 'var(--lilac-soft)', u: g(`site:drushim.co.il ${q}`, tbs) },
      { n: 'JobMaster', d: tx('גם משרות סטודנט בהייטק', 'Tech student jobs too'), i: '🟢', bg: 'var(--mint-soft)', u: g(`site:jobmaster.co.il ${q}`, tbs) },
      { n: 'GotFriends', d: tx('השמה בהייטק', 'Tech recruiting agency'), i: '🤝', bg: 'var(--peach-soft)', u: g(`site:gotfriends.co.il ${q}`, tbs) },
    ];
  };
  const renderSites = () => {
    save('jobly-q', $('#q').value);
    $('#sites').innerHTML = sites().map((s) => `<a class="site" href="${esc(s.u)}" target="_blank" rel="noopener" aria-label="${esc(s.n)}, ${esc(s.d)} ${tx('(נפתח בחלון חדש)', '(opens in a new tab)')}"><i style="background:${s.bg}">${s.i}</i><span><b>${esc(s.n)}</b><small>${esc(s.d)}</small></span></a>`).join('');
  };
  ['input', 'change'].forEach((ev) => ['#q', '#loc', '#age'].forEach((s) => $(s).addEventListener(ev, renderSites)));
  $('#open-all').addEventListener('click', () => {
    let blocked = 0;
    sites().forEach((s) => { if (!window.open(s.u, '_blank', 'noopener')) blocked++; });
    toast(blocked ? tx('הדפדפן חסם חלק מהחלונות. אפשר ללחוץ על כל אתר למטה', 'Your browser blocked some tabs. Click each site below') : tx('פתחתי את כל האתרים 🚀', 'All sites are open 🚀'));
  });
  $('#add-from-search').addEventListener('click', () => openJob(null, { status: 'saved', source: tx('חיפוש ב-Jobly', 'Jobly search') }));

  /* ---------- tracker ---------- */
  const renderBoard = () => {
    const f = $('#filter').value.trim().toLowerCase();
    const list = jobs.filter((j) => !f || (j.company + ' ' + j.role).toLowerCase().includes(f));
    $('#board').innerHTML = STATUS.map((s) => {
      const items = list.filter((j) => j.status === s.id);
      return `<div class="col" data-status="${s.id}" role="region" aria-label="${sName(s)}"><h2 class="h3">${sName(s)}<em>${items.length}</em></h2>${items.map((j) => {
        const late = j.follow && j.follow <= today();
        return `<div class="job" draggable="true" tabindex="0" role="button" data-id="${j.id}" style="--c:${s.c}" aria-label="${esc(j.company + ', ' + j.role)}. ${tx('Enter לעריכה, חצים להזזה', 'Enter to edit, arrows to move')}">
          <b>${esc(j.company)}</b><small>${esc(j.role)}</small>
          ${j.follow && !['offer', 'rejected'].includes(j.status) ? `<span class="due ${late ? 'late' : ''}">🔔 ${late ? tx('הגיע הזמן לפולואפ', 'Follow up now') : tx('פולואפ ', 'Follow up ') + j.follow.split('-').reverse().join('.')}</span>` : ''}
        </div>`;
      }).join('') || `<p class="empty">${tx('גוררים לכאן כרטיס', 'Drag a card here')}</p>`}</div>`;
    }).join('');
  };
  $('#filter').addEventListener('input', renderBoard);
  const board = $('#board');
  board.addEventListener('click', (e) => { const c = e.target.closest('.job'); if (c) openJob(c.dataset.id); });
  board.addEventListener('keydown', (e) => {
    const c = e.target.closest('.job'); if (!c) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openJob(c.dataset.id); }
    const dir = (LANG() === 'en' ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowLeft: 1, ArrowRight: -1 })[e.key];
    if (dir) {
      const j = jobs.find((x) => x.id === c.dataset.id), i = STATUS.findIndex((s) => s.id === j.status) + dir;
      if (i >= 0 && i < STATUS.length) { moveJob(j, STATUS[i].id); $(`.job[data-id="${j.id}"]`)?.focus(); }
    }
  });
  board.addEventListener('dragstart', (e) => { const c = e.target.closest('.job'); if (!c) return; c.classList.add('dragging'); e.dataTransfer.setData('text/plain', c.dataset.id); });
  board.addEventListener('dragend', (e) => e.target.closest('.job')?.classList.remove('dragging'));
  board.addEventListener('dragover', (e) => { const col = e.target.closest('.col'); if (!col) return; e.preventDefault(); $$('.col.over').forEach((c) => c !== col && c.classList.remove('over')); col.classList.add('over'); });
  board.addEventListener('dragleave', (e) => { const col = e.target.closest('.col'); if (col && !col.contains(e.relatedTarget)) col.classList.remove('over'); });
  board.addEventListener('drop', (e) => {
    const col = e.target.closest('.col'); if (!col) return; e.preventDefault();
    const j = jobs.find((x) => x.id === e.dataTransfer.getData('text/plain'));
    if (j) moveJob(j, col.dataset.status);
  });
  const moveJob = (j, status) => {
    if (j.status === status) return renderBoard();
    j.status = status;
    if (status === 'applied' && !j.applied) { j.applied = today(); }
    if (status === 'applied' && !j.follow) { const d = new Date(); d.setDate(d.getDate() + 7); j.follow = d.toISOString().slice(0, 10); }
    saveJobs();
    if (status === 'offer' && window.confetti) confetti(innerWidth / 2, 200, 120);
    toast(status === 'offer' ? tx('מזל טוב!!! 🎉', 'Congratulations!!! 🎉') : status === 'rejected' ? tx('הבאה תהיה שלך 💜', 'The next one is yours 💜') : tx('עודכן ✔', 'Updated ✔'));
  };

  const dlg = $('#job-dlg'), form = $('#job-form');
  let editing = null;
  const openJob = (id, preset = {}) => {
    editing = id ? jobs.find((j) => j.id === id) : null;
    const data = editing || { status: 'saved', ...preset };
    form.reset();
    for (const el of form.elements) if (el.name) el.value = data[el.name] ?? '';
    fillStatus(); $('#dlg-status').value = data.status || 'saved';
    $('#dlg-title').textContent = editing ? tx('עריכת משרה', 'Edit job') : tx('משרה חדשה', 'New job');
    $('#del-job').hidden = !editing; $('#write-for-job').hidden = !editing;
    $('#open-link').hidden = !data.link; if (data.link) $('#open-link').href = data.link;
    dlg.showModal();
  };
  $('#add-job').addEventListener('click', () => openJob());
  form.addEventListener('submit', (e) => {
    if (e.submitter?.value !== 'save') return;
    const data = Object.fromEntries(new FormData(form));
    if (editing) Object.assign(editing, data);
    else jobs.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), created: today(), ...data });
    const wasNew = !editing; saveJobs(); toast(wasNew ? tx('נוספה משרה למעקב ✨', 'Job added to your tracker ✨') : tx('נשמר ✔', 'Saved ✔'));
    if (data.status === 'offer' && window.confetti) confetti(innerWidth / 2, 200, 120);
  });
  $('#del-job').addEventListener('click', () => {
    if (!editing || !confirm(tx(`למחוק את ${editing.company}?`, `Delete ${editing.company}?`))) return;
    jobs = jobs.filter((j) => j !== editing); dlg.close(); saveJobs(); toast(tx('נמחק', 'Deleted'));
  });
  $('#write-for-job').addEventListener('click', () => { const id = editing.id; dlg.close(); location.hash = '#/write'; setTimeout(() => pickJob(id), 50); });

  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ jobs, profile }, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `jobly-backup-${today()}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast(tx('הגיבוי ירד למחשב ⬇️', 'Backup downloaded ⬇️'));
  });
  $('#import').addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (!Array.isArray(d.jobs)) throw 0;
      jobs = d.jobs; if (d.profile) { profile = d.profile; save('jobly-profile', profile); fillProfile(); }
      saveJobs(); toast(tx('הגיבוי שוחזר ✔', 'Backup restored ✔'));
    } catch (err) { toast(tx('הקובץ הזה לא נראה כמו גיבוי של Jobly', 'This file does not look like a Jobly backup')); }
    e.target.value = '';
  });

  /* ---------- write ---------- */
  const KINDS = [
    { id: 'cover', he: '💌 מכתב פנייה', en: '💌 Cover letter' }, { id: 'linkedin', he: '💬 הודעה למגייס/ת', en: '💬 Recruiter message' },
    { id: 'answer', he: '❓ תשובה לשאלה', en: '❓ Answer a question' }, { id: 'followup', he: '🔔 מייל פולואפ', en: '🔔 Follow-up email' },
    { id: 'thanks', he: '🌷 תודה אחרי ראיון', en: '🌷 Thank-you note' },
  ];
  let kind = 'cover';
  const renderKinds = () => { $('#kinds').innerHTML = KINDS.map((k) => `<button type="button" class="chip" role="radio" data-kind="${k.id}" aria-checked="${k.id === kind}" tabindex="${k.id === kind ? 0 : -1}">${k[LANG()]}</button>`).join(''); };
  renderKinds();
  $('#kinds').addEventListener('keydown', (e) => {
    const next = LANG() === 'en' ? 'ArrowRight' : 'ArrowLeft', prev = LANG() === 'en' ? 'ArrowLeft' : 'ArrowRight';
    const step = { [next]: 1, ArrowDown: 1, [prev]: -1, ArrowUp: -1 }[e.key]; if (!step) return;
    e.preventDefault(); kind = KINDS[(KINDS.findIndex((k) => k.id === kind) + step + KINDS.length) % KINDS.length].id;
    renderKinds(); $(`[data-kind="${kind}"]`).focus();
  });
  $('#kinds').addEventListener('click', (e) => {
    const b = e.target.closest('[data-kind]'); if (!b) return;
    kind = b.dataset.kind; renderKinds(); $(`[data-kind="${kind}"]`).focus();
  });
  const fillJobSelect = () => {
    const v = $('#w-job').value;
    $('#w-job').innerHTML = `<option value="">${tx('בלי, אמלא ידנית', 'None, I will fill it in')}</option>` + jobs.map((j) => `<option value="${j.id}">${esc(j.company)} · ${esc(j.role)}</option>`).join('');
    $('#w-job').value = jobs.some((j) => j.id === v) ? v : '';
  };
  const pickJob = (id) => {
    const j = jobs.find((x) => x.id === id); $('#w-job').value = id || '';
    if (!j) return;
    $('#w-company').value = j.company || ''; $('#w-role').value = j.role || ''; $('#w-desc').value = j.desc || '';
  };
  $('#w-job').addEventListener('change', (e) => pickJob(e.target.value));
  const updateProfileHint = () => {
    const filled = profile.name && (profile.skills || profile.projects);
    $('#profile-hint').innerHTML = filled ? tx(`✔ מנסח לפי הפרופיל של ${esc(profile.name)}`, `✔ Writing from ${esc(profile.name)}'s profile`) : tx('💡 כדאי למלא קודם את <a href="#/profile">הפרופיל שלך</a>, ככה הניסוח יהיה אישי באמת.', '💡 Fill in <a href="#/profile">your profile</a> first so the writing is truly personal.');
  };

  const generate = async () => {
    const req = {
      kind, lang: $('#w-lang').value, tone: $('#w-tone').value, company: $('#w-company').value.trim(),
      role: $('#w-role').value.trim(), desc: $('#w-desc').value.trim(), extra: $('#w-extra').value.trim(), profile,
    };
    if (kind === 'answer' && !req.desc) { toast(tx('צריך להדביק את השאלה בתיבת התיאור', 'Paste the question into the description box')); $('#w-desc').focus(); return; }
    $('#gen').disabled = $('#regen').disabled = true; $('#loader').hidden = false; $('#out-note').textContent = '';
    try {
      const r = await fetch('/api/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.text) throw new Error(d.error || 'no-ai');
      $('#output').value = d.text; $('#out-note').textContent = tx('✨ נוסח עם Gemini. כדאי לעבור על זה ולהוסיף נגיעה אישית.', '✨ Written with Gemini. Read it over and add a personal touch.');
    } catch (err) {
      $('#output').value = template(req);
      $('#out-note').textContent = tx('📝 הבינה המלאכותית לא זמינה כרגע, אז הכנתי טיוטה מתבנית. אפשר לערוך אותה כאן.', '📝 AI is not available right now, so here is a template draft. You can edit it here.');
    } finally {
      $('#gen').disabled = $('#regen').disabled = false; $('#loader').hidden = true;
    }
  };
  $('#gen').addEventListener('click', generate);
  $('#regen').addEventListener('click', generate);
  $('#copy').addEventListener('click', async () => {
    const t = $('#output').value; if (!t) return toast(tx('עוד אין טקסט להעתיק', 'Nothing to copy yet'));
    try { await navigator.clipboard.writeText(t); } catch (e) { $('#output').select(); document.execCommand('copy'); }
    toast(tx('הועתק 📋', 'Copied 📋'));
  });
  $('#save-draft').addEventListener('click', () => {
    const t = $('#output').value, j = jobs.find((x) => x.id === $('#w-job').value);
    if (!t) return toast(tx('עוד אין טקסט לשמור', 'Nothing to save yet'));
    if (!j) return toast(tx('בחרו משרה מהמעקב כדי לשמור אליה', 'Pick a job from your tracker to save to it'));
    j.notes = (j.notes ? j.notes + '\n\n' : '') + `[${KINDS.find((k) => k.id === kind)[LANG()]} · ${today()}]\n` + t;
    saveJobs(); toast(tx(`נשמר בהערות של ${j.company} 💾`, `Saved to ${j.company}'s notes 💾`));
  });

  const template = ({ kind, lang, company, role, profile: p }) => {
    const c = company || (lang === 'en' ? 'your company' : 'החברה'), r = role || (lang === 'en' ? 'the student position' : 'משרת הסטודנט');
    const name = p.name || (lang === 'en' ? '[Your name]' : '[השם שלך]');
    const proj = (p.projects || '').split('\n').filter(Boolean)[0] || '';
    const links = [p.linkedin, p.github].filter(Boolean).join(' | ');
    const f = (fem, masc) => (p.gender === 'm' ? masc : fem);
    if (lang === 'en') return {
      cover: `Dear ${c} Hiring Team,\n\nI am ${name}, a ${p.year || ''} ${p.degree || 'Computer Science'} student, and I am excited to apply for the ${r} role.\n\n${p.skills ? `I work with ${p.skills}. ` : ''}${proj ? `Recently I built ${proj}, ` : ''}which taught me how to take an idea all the way to real users.\n\nI can commit ${p.hours || 'several days a week'} and would love to bring my curiosity and drive to ${c}.\n\nThank you for your time,\n${name}\n${links}`,
      linkedin: `Hi, I'm ${name}, a ${p.degree || 'CS'} student. I saw the ${r} opening at ${c} and it fits exactly what I love doing${p.skills ? ` (${p.skills})` : ''}. Would you be open to a quick chat or to passing my CV along? Thank you!`,
      answer: `${proj ? `In my project ${proj}, ` : ''}I learned to break big problems into small steps, ask for feedback early and keep improving. I would bring that same approach to ${c}.`,
      followup: `Hi,\n\nI applied for the ${r} position at ${c} last week and wanted to share that I am still very interested. I would be happy to send any further details.\n\nBest regards,\n${name}`,
      thanks: `Hi,\n\nThank you for taking the time to meet with me about the ${r} position. I enjoyed learning about the team and I am even more excited about the opportunity to join ${c}.\n\nBest,\n${name}`,
    }[kind];
    return {
      cover: `שלום לצוות הגיוס של ${c},\n\nשמי ${name}, ${f('סטודנטית', 'סטודנט')} ${p.year ? 'ב' + p.year + ' ' : ''}${p.degree ? 'ל' + p.degree : 'למדעי המחשב'}, ואשמח מאוד להגיש מועמדות ל${r}.\n\n${p.skills ? `${f('אני עובדת', 'אני עובד')} עם ${p.skills}. ` : ''}${proj ? `לאחרונה בניתי את ${proj}, ` : ''}ולמדתי איך לקחת רעיון עד למשתמשים אמיתיים.\n\n${f('אני זמינה', 'אני זמין')} ל${p.hours || 'כמה ימים בשבוע'}, ואשמח להביא את הסקרנות והמוטיבציה שלי ל${c}.\n\nתודה רבה,\n${name}\n${links}`,
      linkedin: `היי, נעים מאוד, אני ${name}, ${f('סטודנטית', 'סטודנט')} ${p.degree ? 'ל' + p.degree : 'למדעי המחשב'}. ראיתי את ${r} ב${c} וזה בדיוק מה שאני ${f('אוהבת', 'אוהב')} לעשות${p.skills ? ` (${p.skills})` : ''}. אשמח לשיחה קצרה או להעביר את קורות החיים שלי. תודה!`,
      answer: `${proj ? `בפרויקט ${proj} ` : ''}למדתי לפרק בעיה גדולה לצעדים קטנים, לבקש פידבק מוקדם ולהשתפר כל הזמן. את אותה גישה אביא גם ל${c}.`,
      followup: `שלום,\n\nהגשתי מועמדות ל${r} ב${c} בשבוע שעבר, ורציתי לעדכן שאני עדיין מאוד ${f('מעוניינת', 'מעוניין')}. אשמח לשלוח כל פרט נוסף.\n\nבברכה,\n${name}`,
      thanks: `שלום,\n\nתודה רבה על הזמן ועל הראיון ל${r}. נהניתי להכיר את הצוות, ואני ${f('מתרגשת', 'מתרגש')} עוד יותר מההזדמנות להצטרף ל${c}.\n\nבברכה,\n${name}`,
    }[kind];
  };

  /* ---------- profile ---------- */
  const pform = $('#profile-form');
  const fillProfile = () => { for (const el of pform.elements) if (el.name) el.value = profile[el.name] || (el.tagName === 'SELECT' ? el.options[0].value : ''); };
  pform.addEventListener('submit', (e) => {
    e.preventDefault(); profile = Object.fromEntries(new FormData(pform)); save('jobly-profile', profile);
    toast(tx('הפרופיל נשמר 💜', 'Profile saved 💜')); updateProfileHint();
  });
  $('#clear-profile').addEventListener('click', () => {
    if (!confirm(tx('לנקות את כל הפרופיל?', 'Clear your whole profile?'))) return;
    profile = {}; save('jobly-profile', profile); fillProfile(); toast(tx('הפרופיל נוקה', 'Profile cleared'));
  });


  /* ---------- FAQ ---------- */
  const FAQ = [
    ['האם Jobly עולה כסף?', 'לא. האתר חינמי לגמרי, בלי הרשמה ובלי פרסומות.', 'Does Jobly cost money?', 'No. It is completely free, with no sign up and no ads.'],
    ['איפה נשמרים הנתונים שלי?', 'רק בדפדפן שלך. כדאי ללחוץ מדי פעם על "גיבוי" במעקב, וכך אפשר להעביר הכל גם למחשב אחר.', 'Where is my data stored?', 'Only in your browser. Press "Backup" in the tracker now and then, and you can also move everything to another computer.'],
    ['איך עובד החיפוש?', 'Jobly בונה כתובת חיפוש מוכנה לכל אתר דרושים לפי התפקיד, העיר והתאריך שבחרת, ופותח את האתרים עצמם. כך תמיד רואים את המשרות העדכניות ביותר.', 'How does search work?', 'Jobly builds a ready search link for every job board from the role, city and date you picked, and opens the sites themselves, so you always see the freshest jobs.'],
    ['הבינה המלאכותית ממציאה דברים?', 'ההנחיה אומרת לה להשתמש רק במה שכתוב בפרופיל ובמשרה. ובכל זאת, תמיד כדאי לקרוא ולערוך לפני ששולחים.', 'Does the AI make things up?', 'It is told to use only what is in your profile and the job. Still, always read and edit before you send.'],
    ['מה אם הבינה המלאכותית לא זמינה?', 'מקבלים טיוטה מתבנית שמבוססת על הפרופיל שלך, ואפשר לערוך אותה ישירות.', 'What if AI is not available?', 'You get a template draft built from your profile that you can edit right away.'],
    ['אפשר להתקין את Jobly כאפליקציה?', 'כן. בכרום או ב-Edge יש כפתור התקנה בשורת הכתובת, ובאייפון: שיתוף ואז "הוספה למסך הבית".', 'Can I install Jobly as an app?', 'Yes. In Chrome or Edge use the install button in the address bar, and on iPhone: Share, then "Add to Home Screen".'],
  ];
  const renderFaq = () => {
    const he = LANG() === 'he';
    $('#faq-list').innerHTML = FAQ.map((q, i) => `<details class="card reveal in"${i === 0 ? ' open' : ''}><summary>${esc(he ? q[0] : q[2])}</summary><p>${esc(he ? q[1] : q[3])}</p></details>`).join('');
  };

  addEventListener('langchange', () => { renderSites(); renderBoard(); renderStats(); fillJobSelect(); renderKinds(); renderFaq(); updateProfileHint(); });
  fillProfile(); renderSites(); renderBoard(); renderStats(); fillJobSelect(); renderFaq(); route();
})();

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
    $('#main').focus({ preventScroll: true }); scrollTo({ top: 0 });
  };
  addEventListener('hashchange', route);

  /* ---------- statuses ---------- */
  const STATUS = [
    { id: 'saved', name: '⭐ שמורות', c: 'var(--sky)' },
    { id: 'applied', name: '📨 הגשתי', c: 'var(--lilac)' },
    { id: 'interview', name: '🗣️ ראיון', c: 'var(--butter)' },
    { id: 'offer', name: '🎉 הצעה', c: 'var(--mint)' },
    { id: 'rejected', name: '🌧️ לא הפעם', c: 'var(--peach-deep)' },
  ];
  $('#dlg-status').innerHTML = STATUS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');

  /* ---------- home stats ---------- */
  const renderStats = () => {
    const count = (id) => jobs.filter((j) => j.status === id).length;
    const due = jobs.filter((j) => j.follow && j.follow <= today() && !['offer', 'rejected'].includes(j.status)).length;
    $('#home-stats').innerHTML = [
      [jobs.length, 'משרות במעקב'], [count('applied') + count('interview') + count('offer'), 'הגשות'],
      [count('interview'), 'ראיונות'], [due, 'פולואפים להיום'],
    ].map(([n, l]) => `<a class="stat" href="#/tracker" style="text-decoration:none;color:inherit"><b>${n}</b><span>${l}</span></a>`).join('');
  };

  /* ---------- search ---------- */
  const SUGGEST = ['Software Engineer Student', 'Junior Developer', 'ML Student', 'Data Student', 'QA Automation Student', 'Full Stack Student', 'Backend Student', 'סטודנט/ית למדעי המחשב'];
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
      { n: 'LinkedIn Jobs', d: 'הכי הרבה משרות סטודנט', i: '💼', bg: 'var(--sky-soft)', u: `https://www.linkedin.com/jobs/search/?keywords=${e(q)}&location=${e(place)}&f_TPR=r${age}` },
      { n: 'פוסטים בלינקדין', d: 'גיוסים שמפורסמים בפוסטים', i: '📣', bg: 'var(--lilac-soft)', u: `https://www.linkedin.com/search/results/content/?keywords=${e(q + ' hiring')}&sortBy=%22date_posted%22` },
      { n: 'Indeed', d: 'מנוע משרות בינלאומי', i: '🔵', bg: 'var(--sky-soft)', u: `https://il.indeed.com/jobs?q=${e(q)}&l=${e(loc)}&fromage=${days}` },
      { n: 'Google Jobs', d: 'מרכז משרות מכל האתרים', i: '🌈', bg: 'var(--mint-soft)', u: `https://www.google.com/search?q=${e(q + ' ' + place)}&ibp=htl;jobs` },
      { n: 'Comeet', d: 'עמודי הקריירה של סטארטאפים', i: '🚀', bg: 'var(--peach-soft)', u: g(`site:comeet.com/jobs ${q} ${place}`, tbs) },
      { n: 'Greenhouse ו-Lever', d: 'משרות ישירות מחברות הייטק', i: '🌱', bg: 'var(--mint-soft)', u: g(`(site:boards.greenhouse.io OR site:job-boards.greenhouse.io OR site:jobs.lever.co) ${q} ${place}`, tbs) },
      { n: 'AllJobs', d: 'אתר הדרושים הישראלי', i: '🟠', bg: 'var(--butter-soft)', u: g(`site:alljobs.co.il ${q}`, tbs) },
      { n: 'Drushim', d: 'משרות סטודנטים בישראל', i: '🟣', bg: 'var(--lilac-soft)', u: g(`site:drushim.co.il ${q}`, tbs) },
      { n: 'JobMaster', d: 'גם משרות סטודנט בהייטק', i: '🟢', bg: 'var(--mint-soft)', u: g(`site:jobmaster.co.il ${q}`, tbs) },
      { n: 'GotFriends', d: 'השמה בהייטק', i: '🤝', bg: 'var(--peach-soft)', u: g(`site:gotfriends.co.il ${q}`, tbs) },
    ];
  };
  const renderSites = () => {
    save('jobly-q', $('#q').value);
    $('#sites').innerHTML = sites().map((s) => `<a class="site" href="${esc(s.u)}" target="_blank" rel="noopener"><i style="background:${s.bg}">${s.i}</i><span><b>${esc(s.n)}</b><small>${esc(s.d)}</small></span></a>`).join('');
  };
  ['input', 'change'].forEach((ev) => ['#q', '#loc', '#age'].forEach((s) => $(s).addEventListener(ev, renderSites)));
  $('#open-all').addEventListener('click', () => {
    let blocked = 0;
    sites().forEach((s) => { if (!window.open(s.u, '_blank', 'noopener')) blocked++; });
    toast(blocked ? 'הדפדפן חסם חלק מהחלונות. אפשר ללחוץ על כל אתר למטה' : 'פתחתי את כל האתרים 🚀');
  });
  $('#add-from-search').addEventListener('click', () => openJob(null, { status: 'saved', source: 'חיפוש ב-Jobly' }));

  /* ---------- tracker ---------- */
  const renderBoard = () => {
    const f = $('#filter').value.trim().toLowerCase();
    const list = jobs.filter((j) => !f || (j.company + ' ' + j.role).toLowerCase().includes(f));
    $('#board').innerHTML = STATUS.map((s) => {
      const items = list.filter((j) => j.status === s.id);
      return `<div class="col" data-status="${s.id}"><h3>${s.name}<em>${items.length}</em></h3>${items.map((j) => {
        const late = j.follow && j.follow <= today();
        return `<div class="job" draggable="true" tabindex="0" role="button" data-id="${j.id}" style="--c:${s.c}" aria-label="${esc(j.company + ', ' + j.role)}. Enter לעריכה">
          <b>${esc(j.company)}</b><small>${esc(j.role)}</small>
          ${j.follow && !['offer', 'rejected'].includes(j.status) ? `<span class="due ${late ? 'late' : ''}">🔔 ${late ? 'הגיע הזמן לפולואפ' : 'פולואפ ' + j.follow.split('-').reverse().join('.')}</span>` : ''}
        </div>`;
      }).join('') || '<p class="empty">גוררים לכאן כרטיס</p>'}</div>`;
    }).join('');
  };
  $('#filter').addEventListener('input', renderBoard);
  const board = $('#board');
  board.addEventListener('click', (e) => { const c = e.target.closest('.job'); if (c) openJob(c.dataset.id); });
  board.addEventListener('keydown', (e) => {
    const c = e.target.closest('.job'); if (!c) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openJob(c.dataset.id); }
    const dir = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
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
    toast(status === 'offer' ? 'מזל טוב!!! 🎉' : status === 'rejected' ? 'הבאה תהיה שלך 💜' : 'עודכן ✔');
  };

  const dlg = $('#job-dlg'), form = $('#job-form');
  let editing = null;
  const openJob = (id, preset = {}) => {
    editing = id ? jobs.find((j) => j.id === id) : null;
    const data = editing || { status: 'saved', ...preset };
    form.reset();
    for (const el of form.elements) if (el.name) el.value = data[el.name] ?? '';
    $('#dlg-title').textContent = editing ? 'עריכת משרה' : 'משרה חדשה';
    $('#del-job').hidden = !editing; $('#write-for-job').hidden = !editing;
    dlg.showModal();
  };
  $('#add-job').addEventListener('click', () => openJob());
  form.addEventListener('submit', (e) => {
    if (e.submitter?.value !== 'save') return;
    const data = Object.fromEntries(new FormData(form));
    if (editing) Object.assign(editing, data);
    else jobs.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), created: today(), ...data });
    saveJobs(); toast(editing ? 'נשמר ✔' : 'נוספה משרה למעקב ✨');
  });
  $('#del-job').addEventListener('click', () => {
    if (!editing || !confirm(`למחוק את ${editing.company}?`)) return;
    jobs = jobs.filter((j) => j !== editing); dlg.close(); saveJobs(); toast('נמחק');
  });
  $('#write-for-job').addEventListener('click', () => { const id = editing.id; dlg.close(); location.hash = '#/write'; setTimeout(() => pickJob(id), 50); });

  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ jobs, profile }, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `jobly-backup-${today()}.json` });
    a.click(); URL.revokeObjectURL(a.href); toast('הגיבוי ירד למחשב ⬇️');
  });
  $('#import').addEventListener('change', async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (!Array.isArray(d.jobs)) throw 0;
      jobs = d.jobs; if (d.profile) { profile = d.profile; save('jobly-profile', profile); fillProfile(); }
      saveJobs(); toast('הגיבוי שוחזר ✔');
    } catch (err) { toast('הקובץ הזה לא נראה כמו גיבוי של Jobly'); }
    e.target.value = '';
  });

  /* ---------- write ---------- */
  const KINDS = [
    { id: 'cover', name: '💌 מכתב פנייה' }, { id: 'linkedin', name: '💬 הודעה למגייס/ת' },
    { id: 'answer', name: '❓ תשובה לשאלה' }, { id: 'followup', name: '🔔 מייל פולואפ' }, { id: 'thanks', name: '🌷 תודה אחרי ראיון' },
  ];
  let kind = 'cover';
  $('#kinds').innerHTML = KINDS.map((k) => `<button type="button" class="chip" role="radio" data-kind="${k.id}" aria-checked="${k.id === kind}">${k.name}</button>`).join('');
  $('#kinds').addEventListener('click', (e) => {
    const b = e.target.closest('[data-kind]'); if (!b) return;
    kind = b.dataset.kind; $$('#kinds .chip').forEach((c) => c.setAttribute('aria-checked', String(c === b)));
  });
  const fillJobSelect = () => {
    const v = $('#w-job').value;
    $('#w-job').innerHTML = '<option value="">בלי, אמלא ידנית</option>' + jobs.map((j) => `<option value="${j.id}">${esc(j.company)} · ${esc(j.role)}</option>`).join('');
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
    $('#profile-hint').innerHTML = filled ? `✔ מנסח לפי הפרופיל של ${esc(profile.name)}` : '💡 כדאי למלא קודם את <a href="#/profile">הפרופיל שלך</a>, ככה הניסוח יהיה אישי באמת.';
  };

  const generate = async () => {
    const req = {
      kind, lang: $('#w-lang').value, tone: $('#w-tone').value, company: $('#w-company').value.trim(),
      role: $('#w-role').value.trim(), desc: $('#w-desc').value.trim(), extra: $('#w-extra').value.trim(), profile,
    };
    if (kind === 'answer' && !req.desc) { toast('צריך להדביק את השאלה בתיבת התיאור'); $('#w-desc').focus(); return; }
    $('#gen').disabled = $('#regen').disabled = true; $('#loader').hidden = false; $('#out-note').textContent = '';
    try {
      const r = await fetch('/api/draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.text) throw new Error(d.error || 'no-ai');
      $('#output').value = d.text; $('#out-note').textContent = '✨ נוסח עם Gemini. כדאי לעבור על זה ולהוסיף נגיעה אישית.';
    } catch (err) {
      $('#output').value = template(req);
      $('#out-note').textContent = '📝 הבינה המלאכותית לא זמינה כרגע, אז הכנתי טיוטה מתבנית. אפשר לערוך אותה כאן.';
    } finally {
      $('#gen').disabled = $('#regen').disabled = false; $('#loader').hidden = true;
    }
  };
  $('#gen').addEventListener('click', generate);
  $('#regen').addEventListener('click', generate);
  $('#copy').addEventListener('click', async () => {
    const t = $('#output').value; if (!t) return toast('עוד אין טקסט להעתיק');
    try { await navigator.clipboard.writeText(t); } catch (e) { $('#output').select(); document.execCommand('copy'); }
    toast('הועתק 📋');
  });
  $('#save-draft').addEventListener('click', () => {
    const t = $('#output').value, j = jobs.find((x) => x.id === $('#w-job').value);
    if (!t) return toast('עוד אין טקסט לשמור');
    if (!j) return toast('בחרי משרה מהמעקב כדי לשמור אליה');
    j.notes = (j.notes ? j.notes + '\n\n' : '') + `[${KINDS.find((k) => k.id === kind).name} · ${today()}]\n` + t;
    saveJobs(); toast(`נשמר בהערות של ${j.company} 💾`);
  });

  const template = ({ kind, lang, company, role, profile: p }) => {
    const c = company || (lang === 'en' ? 'your company' : 'החברה'), r = role || (lang === 'en' ? 'the student position' : 'משרת הסטודנט');
    const name = p.name || (lang === 'en' ? '[Your name]' : '[השם שלך]');
    const proj = (p.projects || '').split('\n').filter(Boolean)[0] || '';
    const links = [p.linkedin, p.github].filter(Boolean).join(' | ');
    if (lang === 'en') return {
      cover: `Dear ${c} Hiring Team,\n\nI am ${name}, a ${p.year || ''} ${p.degree || 'Computer Science'} student, and I am excited to apply for the ${r} role.\n\n${p.skills ? `I work with ${p.skills}. ` : ''}${proj ? `Recently I built ${proj}, ` : ''}which taught me how to take an idea all the way to real users.\n\nI can commit ${p.hours || 'several days a week'} and would love to bring my curiosity and drive to ${c}.\n\nThank you for your time,\n${name}\n${links}`,
      linkedin: `Hi, I'm ${name}, a ${p.degree || 'CS'} student. I saw the ${r} opening at ${c} and it fits exactly what I love doing${p.skills ? ` (${p.skills})` : ''}. Would you be open to a quick chat or to passing my CV along? Thank you!`,
      answer: `${proj ? `In my project ${proj}, ` : ''}I learned to break big problems into small steps, ask for feedback early and keep improving. I would bring that same approach to ${c}.`,
      followup: `Hi,\n\nI applied for the ${r} position at ${c} last week and wanted to share that I am still very interested. I would be happy to send any further details.\n\nBest regards,\n${name}`,
      thanks: `Hi,\n\nThank you for taking the time to meet with me about the ${r} position. I enjoyed learning about the team and I am even more excited about the opportunity to join ${c}.\n\nBest,\n${name}`,
    }[kind];
    return {
      cover: `שלום לצוות הגיוס של ${c},\n\nשמי ${name}, סטודנטית ${p.year ? 'ב' + p.year + ' ' : ''}${p.degree ? 'ל' + p.degree : 'למדעי המחשב'}, ואשמח מאוד להגיש מועמדות ל${r}.\n\n${p.skills ? `אני עובדת עם ${p.skills}. ` : ''}${proj ? `לאחרונה בניתי את ${proj}, ` : ''}ולמדתי איך לקחת רעיון עד למשתמשים אמיתיים.\n\nאני זמינה ל${p.hours || 'כמה ימים בשבוע'}, ואשמח להביא את הסקרנות והמוטיבציה שלי ל${c}.\n\nתודה רבה,\n${name}\n${links}`,
      linkedin: `היי, נעים מאוד, אני ${name}, סטודנטית ${p.degree ? 'ל' + p.degree : 'למדעי המחשב'}. ראיתי את ${r} ב${c} וזה בדיוק מה שאני אוהבת לעשות${p.skills ? ` (${p.skills})` : ''}. אשמח לשיחה קצרה או להעביר את קורות החיים שלי. תודה!`,
      answer: `${proj ? `בפרויקט ${proj} ` : ''}למדתי לפרק בעיה גדולה לצעדים קטנים, לבקש פידבק מוקדם ולהשתפר כל הזמן. את אותה גישה אביא גם ל${c}.`,
      followup: `שלום,\n\nהגשתי מועמדות ל${r} ב${c} בשבוע שעבר, ורציתי לעדכן שאני עדיין מאוד מעוניינת. אשמח לשלוח כל פרט נוסף.\n\nבברכה,\n${name}`,
      thanks: `שלום,\n\nתודה רבה על הזמן ועל הראיון ל${r}. נהניתי להכיר את הצוות, ואני מתרגשת עוד יותר מההזדמנות להצטרף ל${c}.\n\nבברכה,\n${name}`,
    }[kind];
  };

  /* ---------- profile ---------- */
  const pform = $('#profile-form');
  const fillProfile = () => { for (const el of pform.elements) if (el.name) el.value = profile[el.name] || ''; };
  pform.addEventListener('submit', (e) => {
    e.preventDefault(); profile = Object.fromEntries(new FormData(pform)); save('jobly-profile', profile);
    toast('הפרופיל נשמר 💜'); updateProfileHint();
  });
  $('#clear-profile').addEventListener('click', () => {
    if (!confirm('לנקות את כל הפרופיל?')) return;
    profile = {}; save('jobly-profile', profile); fillProfile(); toast('הפרופיל נוקה');
  });

  fillProfile(); renderSites(); renderBoard(); renderStats(); fillJobSelect(); route();
})();

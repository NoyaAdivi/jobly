// Hebrew and English. Elements carry the English in data-en (text or simple HTML), data-en-ph (placeholder)
// and data-en-label (aria-label); the Hebrew original is remembered the first time we switch.
(() => {
  const root = document.documentElement;
  const TITLES = { he: 'Jobly · משרות סטודנט בלי כאב ראש', en: 'Jobly · Student jobs without the headache' };
  window.LANG = () => (root.lang === 'en' ? 'en' : 'he');
  window.tx = (he, en) => (LANG() === 'en' ? en : he);

  const swap = (el, attr, key) => {
    const en = el.getAttribute(key);
    const heKey = key.replace('-en', '-he');
    if (!el.hasAttribute(heKey)) el.setAttribute(heKey, attr === 'html' ? el.innerHTML : el.getAttribute(attr) || '');
    const v = LANG() === 'en' ? en : el.getAttribute(heKey);
    if (attr === 'html') el.innerHTML = v; else el.setAttribute(attr, v);
  };
  window.applyLang = () => {
    document.querySelectorAll('[data-en]').forEach((el) => swap(el, 'html', 'data-en'));
    document.querySelectorAll('[data-en-ph]').forEach((el) => swap(el, 'placeholder', 'data-en-ph'));
    document.querySelectorAll('[data-en-label]').forEach((el) => swap(el, 'aria-label', 'data-en-label'));
    document.querySelectorAll('[data-lang]').forEach((el) => (el.hidden = el.dataset.lang !== LANG()));
    document.title = TITLES[LANG()];
  };
  const setLang = (l) => {
    root.lang = l; root.dir = l === 'en' ? 'ltr' : 'rtl';
    try { localStorage.setItem('jobly-lang', l); } catch (e) {}
    applyLang();
    const b = document.getElementById('lang'); b.textContent = l === 'en' ? 'עב' : 'EN';
    dispatchEvent(new Event('langchange'));
  };
  document.getElementById('lang').addEventListener('click', () => setLang(LANG() === 'en' ? 'he' : 'en'));
  if (LANG() === 'en') setLang('en'); else applyLang();
})();

// Jobly AI writer (Vercel serverless function).
// Writes a cover letter / message for a student job with Gemini, using the site owner's key
// (GEMINI_API_KEY in Vercel), so visitors don't need a key of their own.
// The prompt is built here, so this endpoint can only be used for Jobly texts.
// POST /api/ai  { kind, en, job: {role, company, notes}, profile: {name, degree, skills, projects, email, phone, linkedin} }

const ALLOWED_ORIGINS = ['https://noyaadivi.github.io', 'http://localhost:5500', 'http://127.0.0.1:5500'];
// "latest" follows Google's newest Flash model, so a model shutdown can't break the site again
const MODELS = (process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []).concat(['gemini-flash-lite-latest', 'gemini-flash-latest']); // Lite first: fast, so answers come in a few seconds
const PER_IP_PER_DAY = Number(process.env.DAILY_LIMIT || 15);
const KINDS = {
  cover: ['מכתב מקדים', 'cover letter'],
  follow: ['מייל מעקב מנומס אחרי הגשה', 'polite follow-up email after applying'],
  thanks: ['מייל תודה אחרי ראיון', 'thank-you email after an interview'],
  recruiter: ['הודעה קצרה למגייס/ת', 'short message to a recruiter'],
  about: ['פסקת "קצת עליי" לפרופיל', 'short "about me" paragraph for a profile']
};

const hits = new Map(); // ip -> {day, n}  (per server instance, a soft limit)
function allowed(ip) {
  const day = new Date().toISOString().slice(0, 10);
  const h = hits.get(ip);
  if (!h || h.day !== day) { hits.set(ip, { day, n: 1 }); return true; }
  if (h.n >= PER_IP_PER_DAY) return false;
  h.n++; return true;
}
const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n) || '-';

function buildPrompt(b) {
  const en = !!b.en, k = KINDS[b.kind] || KINDS.cover, j = b.job || {}, p = b.profile || {};
  return `${en ? 'Write in English' : 'כתוב בעברית טבעית ומקצועית, בלי מקפים ארוכים'}. ${en ? 'Write a' : 'כתוב'} ${en ? k[1] : k[0]} ${en ? 'for a student job application' : 'למועמדות למשרת סטודנט'}.
${en ? 'Role' : 'תפקיד'}: ${clip(j.role, 120)} | ${en ? 'Company' : 'חברה'}: ${clip(j.company, 120)} | ${en ? 'Notes about the job' : 'הערות על המשרה'}: ${clip(j.notes, 800)}
${en ? 'Candidate' : 'המועמד/ת'}: ${clip(p.name, 80)}, ${clip(p.degree, 160)}. ${en ? 'Skills' : 'כישורים'}: ${clip(p.skills, 500)}. ${en ? 'Projects' : 'פרויקטים'}: ${clip(p.projects, 800)}. ${en ? 'Contact' : 'פרטי קשר'}: ${clip([p.email, p.phone, p.linkedin].filter(Boolean).join(', '), 200)}.
${en ? 'Keep it short, warm and specific. Return only the text.' : 'קצר, חם וספציפי. החזר רק את הטקסט עצמו.'}`;
}

async function gemini(prompt, temperature, models = MODELS) {
  let last;
  for (const model of models) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature, maxOutputTokens: 1200 } }),
      signal: AbortSignal.timeout(40000)
    });
    if (r.status === 404) { last = new Error('model ' + model); continue; } // model gone, try the next one
    if (!r.ok) {
      const msg = await r.text().catch(() => '');
      throw Object.assign(new Error(`gemini ${r.status} ${model}: ${msg.replace(/\s+/g, ' ').slice(0, 200)}`), { status: r.status });
    }
    const j = await r.json();
    return (j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('').trim();
  }
  throw last || new Error('no model');
}

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!ALLOWED_ORIGINS.includes(origin)) return res.status(403).json({ error: 'origin' });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'not configured' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!allowed(ip)) return res.status(429).json({ error: 'daily limit' });
  try {
    const prompt = buildPrompt(req.body || {}), temperature = 0.8;
    const text = await gemini(prompt, temperature);
    if (!text) return res.status(502).json({ error: 'empty' });
    // the fast model sometimes slips a stray Arabic letter into Hebrew text: then ask the full model once more
    const ARABIC = /[\u0600-\u06FF]/;
    let clean = text;
    if (!(req.body && req.body.en) && ARABIC.test(clean)) {
      try { const again = await gemini(prompt, temperature, MODELS.filter(m => !m.includes('lite'))); if (again) clean = again; } catch { /* keep the first answer */ }
      clean = clean.replace(/[\u0600-\u06FF]/g, '');
    }
    return res.status(200).json({ text: clean.replace(/[—–]/g, ',') });
  } catch (e) {
    console.error(e.message);
    return res.status(e.status === 429 ? 429 : 502).json({ error: e.status === 429 ? 'busy' : 'failed', detail: String(e.name === 'TimeoutError' ? 'timeout' : e.message).slice(0, 240) });
  }
}

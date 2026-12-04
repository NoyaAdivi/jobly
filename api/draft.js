// Vercel serverless function: turns the form into a prompt and asks Gemini for a draft.
// The key stays on the server (Vercel environment variable GEMINI_API_KEY), never in the browser.
const KINDS = {
  cover: 'a cover letter for a student position (max 230 words)',
  linkedin: 'a short LinkedIn message to a recruiter (max 90 words, no subject line)',
  answer: 'an answer to the application question given in the job description field (max 150 words)',
  followup: 'a polite follow-up email about an application sent about a week ago (max 110 words)',
  thanks: 'a thank-you email after a job interview (max 120 words)',
};
const TONES = { professional: 'professional and pleasant', warm: 'warm and personal', short: 'short and to the point', confident: 'confident and enthusiastic' };
const clip = (s, n) => String(s || '').slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'missing-key' });

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const p = b.profile || {};
  const he = b.lang !== 'en';
  const profile = ['name', 'degree', 'year', 'hours', 'target', 'skills', 'projects', 'experience', 'linkedin', 'github', 'gender']
    .map((k) => p[k] && `${k}: ${clip(p[k], 800)}`).filter(Boolean).join('\n');

  const prompt = `You help a university student apply for student jobs in Israel.
Write ${KINDS[b.kind] || KINDS.cover}.
Language: ${he ? `Hebrew (natural, modern Israeli Hebrew, written by a ${p.gender === 'm' ? 'male student, masculine' : 'female student, feminine'} verb forms)` : 'English'}.
Tone: ${TONES[b.tone] || TONES.professional}.
Rules: use only facts from the profile, never invent experience or numbers. Connect 1 or 2 real projects or skills to what the job needs.
No placeholders in brackets unless a detail is truly missing. Never use em dashes or en dashes. No markdown, plain text only. Return only the text itself.

Company: ${clip(b.company, 120) || 'unknown'}
Role: ${clip(b.role, 160) || 'student position'}
Job description or question:
${clip(b.desc, 5000) || 'not given'}
Extra request from the student: ${clip(b.extra, 400) || 'none'}

Student profile:
${profile || 'not filled in'}`;

  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.8 } }),
    });
    const d = await r.json();
    let text = d?.candidates?.[0]?.content?.parts?.map((x) => x.text).join('') || '';
    text = text.replace(/[–—]/g, ',').replace(/\*\*/g, '').trim();
    if (!r.ok || !text) return res.status(502).json({ error: d?.error?.message || 'empty' });
    return res.status(200).json({ text });
  } catch (e) {
    return res.status(500).json({ error: 'gemini-failed' });
  }
};

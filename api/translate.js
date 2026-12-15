// Free translation via MyMemory. Set MYMEMORY_EMAIL in Vercel to raise the daily quota (5k -> 50k chars).
// GET /api/translate?q=hello&langpair=en|id
export default async function handler(req, res) {
  const u = new URL(req.url, 'http://local');
  const q = (u.searchParams.get('q') || '').slice(0, 480);
  const langpair = (u.searchParams.get('langpair') || '').slice(0, 16);
  if (!q || !/^[a-zA-Z-]{2,5}\|[a-zA-Z-]{2,5}$/.test(langpair)) {
    return res.status(400).json({ error: 'bad_request' });
  }
  const p = new URLSearchParams({ q, langpair });
  if (process.env.MYMEMORY_EMAIL) p.set('de', process.env.MYMEMORY_EMAIL);
  try {
    const r = await fetch('https://api.mymemory.translated.net/get?' + p);
    const j = await r.json();
    res.setHeader('cache-control', 's-maxage=86400');
    res.status(200).json({ text: j?.responseData?.translatedText || null, responseData: j?.responseData || null });
  } catch {
    res.status(502).json({ error: 'translate_unreachable' });
  }
}

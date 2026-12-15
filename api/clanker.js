// Proxy to the public Clanker token list (avoids browser CORS issues).
// GET /api/clanker?sortBy=volume-h24&sort=desc&limit=20&includeMarket=true
const ALLOWED = ['q', 'sort', 'sortBy', 'limit', 'cursor', 'offset', 'includeMarket', 'chainId', 'startDate', 'pair', 'type'];

export default async function handler(req, res) {
  const inUrl = new URL(req.url, 'http://local');
  const out = new URLSearchParams();
  for (const k of ALLOWED) {
    const v = inUrl.searchParams.get(k);
    if (v != null && v.length <= 120) out.set(k, v);
  }
  if (!out.has('chainId')) out.set('chainId', '8453');
  if (!out.has('includeMarket')) out.set('includeMarket', 'true');

  const headers = { accept: 'application/json', 'user-agent': 'babel-terminal/1.0' };
  if (process.env.CLANKER_API_KEY) headers['x-api-key'] = process.env.CLANKER_API_KEY;

  try {
    const r = await fetch('https://www.clanker.world/api/tokens?' + out, { headers });
    const body = await r.text();
    res.setHeader('content-type', 'application/json');
    res.setHeader('cache-control', 's-maxage=20, stale-while-revalidate=60');
    res.status(r.status).send(body);
  } catch (e) {
    res.status(502).json({ error: 'clanker_unreachable' });
  }
}

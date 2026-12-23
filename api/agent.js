// Polyclank agent — Google Gemini.
// Env: GEMINI_API_KEY (free key at aistudio.google.com), GEMINI_MODEL (default gemini-3.5-flash-lite),
//      AGENT_LIMIT (messages per IP per hour, default 20).
// Without a key it returns 501 and the page falls back to its built-in agent.
const NAMES = { en: 'English', es: 'Spanish', pt: 'Portuguese', fr: 'French', de: 'German', tr: 'Turkish', vi: 'Vietnamese', ru: 'Russian', ar: 'Arabic', hi: 'Hindi', zh: 'Simplified Chinese', ja: 'Japanese', ko: 'Korean' };

// Best-effort per-IP limit (per server instance) so nobody can burn through your quota.
const hits = new Map();
function limited(ip, max) {
  const now = Date.now(), hour = 3600e3;
  const list = (hits.get(ip) || []).filter(t => now - t < hour);
  if (list.length >= max) { hits.set(ip, list); return true; }
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < hour)) hits.delete(k);
  return false;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(501).json({ error: 'no_key' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  const max = Math.max(1, parseInt(process.env.AGENT_LIMIT || '20', 10) || 20);
  if (limited(ip, max)) return res.status(429).json({ error: 'rate_limited' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const message = String(body?.message || '').slice(0, 1000);
  if (!message) return res.status(400).json({ error: 'empty' });
  const lang = NAMES[body?.lang] ? body.lang : 'en';
  const market = JSON.stringify(body?.market || {}).slice(0, 12000);

  const contents = [];
  for (const h of (Array.isArray(body?.history) ? body.history : []).slice(-10)) {
    const role = h?.role === 'assistant' ? 'model' : 'user';
    const text = String(h?.content || '').slice(0, 1500);
    if (!text) continue;
    if (!contents.length && role !== 'user') continue;
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts[0].text += '\n' + text;
    else contents.push({ role, parts: [{ text }] });
  }
  if (contents.length && contents[contents.length - 1].role === 'user') contents.pop();
  contents.push({ role: 'user', parts: [{ text: message }] });

  const system = `You are the Polyclank agent, inside a trading terminal for Clanker tokens on Base (chain 8453).
Always reply in ${NAMES[lang]}, even if the user writes in another language.
Talk like a sharp, friendly trader: short, plain, no hype. Use at most ~120 words unless asked for more. Plain text, no markdown tables.
Only state numbers that appear in the market snapshot below; if you don't have data, say so.
Tokens are referenced as $TICKER. Mcap/vol/liq are USD, chg is 24h %.
Users can also launch their own token on Clanker (Base) from this chat: tell them to type something like "launch $TICKER called Name" and a launch card appears; they pick the tax and sign the deploy in their own wallet, and the new token gets its own chat room. Never claim a launch happened yourself. You can prepare swaps right inside this chat: when a user wants to buy or sell, tell them to type a command like "buy 0.01 ETH of $TICKER" or "sell 50% $TICKER" (any amount, any ticker or 0x address) and a swap card appears in the chat; they confirm in their own wallet on Base. Never claim a trade happened yourself. Users can also type "check $TICKER" (or ask if a token is safe) to get an instant risk card built from live liquidity, age, volume and price data, and every token has its own chat room in the lounge (the "$TICKER chat room" button on the token panel).
Point out risks (thin liquidity, brand-new launches, huge 24h moves). Never promise profit or give financial advice. Never ask for seed phrases or private keys.
Market snapshot (JSON): ${market}`;

  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').replace(/[^a-z0-9.\-]/gi, '');
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { maxOutputTokens: 1024, temperature: 0.7 }
      })
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: 'llm_error', detail: j?.error?.message?.slice(0, 200) });
    const reply = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    res.status(200).json({ reply: reply || null });
  } catch {
    res.status(502).json({ error: 'llm_unreachable' });
  }
}

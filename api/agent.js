// Polyclank agent. Uses Claude when ANTHROPIC_API_KEY is set in Vercel.
// Without a key it returns 501 and the page falls back to its built-in agent.
const NAMES = { en: 'English', es: 'Spanish', pt: 'Portuguese', fr: 'French', de: 'German', tr: 'Turkish', vi: 'Vietnamese', ru: 'Russian', ar: 'Arabic', hi: 'Hindi', zh: 'Simplified Chinese', ja: 'Japanese', ko: 'Korean' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(501).json({ error: 'no_key' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const message = String(body?.message || '').slice(0, 1000);
  if (!message) return res.status(400).json({ error: 'empty' });
  const lang = NAMES[body?.lang] ? body.lang : 'en';
  const market = JSON.stringify(body?.market || {}).slice(0, 12000);

  const history = Array.isArray(body?.history) ? body.history : [];
  const msgs = [];
  for (const h of history.slice(-10)) {
    const role = h?.role === 'assistant' ? 'assistant' : 'user';
    const content = String(h?.content || '').slice(0, 1500);
    if (!content) continue;
    if (!msgs.length && role !== 'user') continue;
    if (msgs.length && msgs[msgs.length - 1].role === role) msgs[msgs.length - 1].content += '\n' + content;
    else msgs.push({ role, content });
  }
  if (msgs.length && msgs[msgs.length - 1].role === 'user') msgs.pop();
  msgs.push({ role: 'user', content: message });

  const system = `You are the Polyclank agent, the agent inside a trading terminal for Clanker tokens on Base (chain 8453).
Always reply in ${NAMES[lang]}, even if the user writes in another language.
Talk like a sharp, friendly trader: short, plain, no hype, no emojis spam. Use at most ~120 words unless asked for more.
Only state numbers that appear in the market snapshot below; if you don't have data, say so.
Tokens are referenced as $TICKER. Mcap/vol/liq are USD, chg is 24h %.
You cannot execute trades; tell users to open the token in the Market panel and confirm the swap in their own wallet (it routes through Uniswap on Base).
Point out risks (thin liquidity, brand-new launches, huge 24h moves). Never promise profit. Never ask for seed phrases or private keys.
Market snapshot (JSON): ${market}`;

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: process.env.AGENT_MODEL || 'claude-haiku-5-5', max_tokens: 600, system, messages: msgs })
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: 'llm_error' });
    const reply = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
    res.status(200).json({ reply: reply || null });
  } catch {
    res.status(502).json({ error: 'llm_unreachable' });
  }
}

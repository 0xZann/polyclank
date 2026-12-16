// In-site swaps on Base through the 0x Swap API (v2, AllowanceHolder).
// Env: ZEROX_API_KEY (required), FEE_RECIPIENT (your wallet, optional), FEE_BPS (default 30 = 0.3%, max 100).
// GET /api/swap?type=price|quote&sellToken=&buyToken=&sellAmount=&taker=&slippageBps=
const ETH = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE';
const ADDR = /^0x[0-9a-fA-F]{40}$/;

export default async function handler(req, res) {
  const key = process.env.ZEROX_API_KEY;
  if (!key) return res.status(501).json({ error: 'no_key' });

  const u = new URL(req.url, 'http://local');
  const q = Object.fromEntries(u.searchParams);
  const type = q.type === 'quote' ? 'quote' : 'price';
  const sellToken = q.sellToken, buyToken = q.buyToken;
  if (!ADDR.test(sellToken || '') || !ADDR.test(buyToken || '')) return res.status(400).json({ error: 'bad_token' });
  if (sellToken.toLowerCase() !== ETH.toLowerCase() && buyToken.toLowerCase() !== ETH.toLowerCase()) return res.status(400).json({ error: 'eth_pair_only' });
  if (!/^[0-9]{1,40}$/.test(q.sellAmount || '') || q.sellAmount === '0') return res.status(400).json({ error: 'bad_amount' });
  if (q.taker && !ADDR.test(q.taker)) return res.status(400).json({ error: 'bad_taker' });
  if (type === 'quote' && !q.taker) return res.status(400).json({ error: 'taker_required' });

  const slip = Math.min(1500, Math.max(10, parseInt(q.slippageBps || '300', 10) || 300));
  const p = new URLSearchParams({ chainId: '8453', sellToken, buyToken, sellAmount: q.sellAmount, slippageBps: String(slip) });
  if (q.taker) p.set('taker', q.taker);

  const recipient = process.env.FEE_RECIPIENT;
  const bps = Math.min(100, Math.max(0, parseInt(process.env.FEE_BPS || '30', 10) || 0));
  const withFee = recipient && ADDR.test(recipient) && bps > 0;
  // Prefer collecting the fee in ETH (whichever side is ETH); fall back to the buy token if 0x refuses.
  const ethSide = sellToken.toLowerCase() === ETH.toLowerCase() ? sellToken : buyToken;
  const attempts = withFee ? [ethSide, buyToken] : [null];

  let last = null;
  for (const feeToken of attempts) {
    const params = new URLSearchParams(p);
    if (feeToken) { params.set('swapFeeRecipient', recipient); params.set('swapFeeBps', String(bps)); params.set('swapFeeToken', feeToken); }
    try {
      const r = await fetch(`https://api.0x.org/swap/allowance-holder/${type}?${params}`, {
        headers: { '0x-api-key': key, '0x-version': 'v2', accept: 'application/json' }
      });
      const j = await r.json();
      last = { status: r.status, body: j };
      if (r.ok) {
        res.setHeader('cache-control', 'no-store');
        return res.status(200).json({ ...j, feeBps: feeToken ? bps : 0, feeToken });
      }
    } catch (e) {
      last = { status: 502, body: { error: 'zerox_unreachable' } };
    }
  }
  res.status(last?.status || 502).json(last?.body || { error: 'zerox_error' });
}

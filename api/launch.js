// Launch a Clanker v5 token from Polyclank. The server only BUILDS the deploy transaction
// (clanker-sdk getDeployTransaction); the user signs and sends it from their own wallet.
// Polyclank takes an integrator share of the token tax (after the Clanker fee).
// Env: LAUNCH_INTEGRATOR (wallet, falls back to FEE_RECIPIENT), LAUNCH_SHARE (percent, default 5), BASE_RPC_URL (optional)
// GET  /api/launch?policy=1                         -> live tax policy + whether launches are on
// GET  /api/launch?dry=1&name=&symbol=&account=      -> build a tx without anything else (debug)
// POST /api/launch {name,symbol,account,image,description,buyFee,sellFee,x,telegram,website}
import { createPublicClient, http, encodeFunctionData } from 'viem';
import { base } from 'viem/chains';

const ADDR = /^0x[0-9a-fA-F]{40}$/;
const big = (_, v) => (typeof v === 'bigint' ? v.toString() : v);
const safe = o => JSON.parse(JSON.stringify(o ?? null, big));
const hexv = v => (v == null ? '0x0' : typeof v === 'bigint' ? '0x' + v.toString(16) : /^0x/.test(String(v)) ? String(v) : '0x' + BigInt(v).toString(16));

let C = null;
async function client() {
  if (!C) C = (await import('clanker-sdk/v5')).Clanker;
  const publicClient = createPublicClient({ chain: base, transport: http(process.env.BASE_RPC_URL || 'https://mainnet.base.org') });
  return new C({ publicClient });
}

function clean(s, max) { return String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max); }

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  const integ = [process.env.LAUNCH_INTEGRATOR, process.env.FEE_RECIPIENT].find(a => ADDR.test(a || ''));
  const share = Math.min(100, Math.max(0, parseFloat(process.env.LAUNCH_SHARE || '5') || 0));
  const u = new URL(req.url, 'http://local');
  const q = Object.fromEntries(u.searchParams);
  try {
    const clanker = await client();
    if (req.method === 'GET' && q.policy) {
      let policy = null;
      try { policy = safe(await clanker.taxPolicy()); } catch (e) { policy = { error: String(e?.message || e).slice(0, 200) }; }
      return res.status(200).json({ ok: true, on: !!integ, share, policy });
    }
    if (!integ) return res.status(req.method === 'GET' ? 200 : 501).json({ error: 'launch_off' });
    let b = q;
    if (req.method === 'POST') b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    else if (!q.dry) return res.status(405).json({ error: 'post_only' });

    const name = clean(b.name, 50), symbol = clean(b.symbol, 25).replace(/^\$/, '').replace(/[^A-Za-z0-9]/g, '');
    const account = String(b.account || '');
    if (!name) return res.status(400).json({ error: 'bad_name' });
    if (!symbol) return res.status(400).json({ error: 'bad_symbol' });
    if (!ADDR.test(account)) return res.status(400).json({ error: 'bad_account' });
    const image = clean(b.image, 400);
    if (image && !/^(https:\/\/|ipfs:\/\/)/i.test(image)) return res.status(400).json({ error: 'bad_image' });
    const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? Math.round(n * 100) / 100 : undefined; };
    const buyFee = num(b.buyFee), sellFee = num(b.sellFee);
    const urls = ['x', 'telegram', 'website'].map(k => clean(b[k], 200)).filter(s => /^https:\/\//i.test(s));

    const token = {
      name, symbol, tokenAdmin: account,
      ...(image ? { image } : {}),
      metadata: { description: clean(b.description, 500) || `${name} launched on Clanker from Polyclank.`, socialMediaUrls: urls, auditUrls: [] },
      context: { interface: 'Polyclank', platform: 'polyclank.fun' },
      ...(buyFee != null ? { buyFee } : {}),
      ...(sellFee != null ? { sellFee } : {}),
      ...(share > 0 ? { integrator: { address: integ, share } } : {})
    };
    const raw = await clanker.getDeployTransaction(token, { account });
    // Normalise whatever shape the SDK returns into { to, data, value }.
    let to = raw?.to || raw?.address, data = raw?.data, value = raw?.value;
    if (!data && raw?.abi && raw?.functionName) data = encodeFunctionData({ abi: raw.abi, functionName: raw.functionName, args: raw.args || [] });
    if (!ADDR.test(to || '') || !/^0x[0-9a-fA-F]+$/.test(data || '')) return res.status(req.method === 'GET' ? 200 : 500).json({ error: 'sdk_shape', keys: Object.keys(raw || {}) });
    return res.status(200).json({ ok: true, tx: { to, data, value: hexv(value), chainId: 8453 }, expectedAddress: raw?.expectedAddress || null, share });
  } catch (e) {
    return res.status(req.method === 'GET' ? 200 : 400).json({ error: String(e?.shortMessage || e?.message || e).slice(0, 300), details: String(e?.details || '').slice(0, 300), more: String(e?.message || '').slice(0, 900) });
  }
}

# Polyclank — multilingual chat + Clanker token terminal on Base

English is the default language. Visitors can switch to 13 other languages from the header.

## What's inside
- `index.html` — the whole site (market, agent, lounge, wallet).
- `api/clanker.js` — proxy to `https://www.clanker.world/api/tokens` (Base, chain 8453).
- `api/translate.js` — free translation (MyMemory).
- `assets/clanker.jpg` — Clanker logo used in the "Built for Clanker" badge, the community section and the footer.
- `assets/lenis.min.js` — smooth scrolling (Lenis).
- `og.png` — 1200×630 link preview for X/Telegram/Discord. After you have a domain, change `og:image` and `twitter:image` in `index.html` to the full URL (e.g. `https://yourdomain.com/og.png`), because X needs an absolute URL.
- `api/agent.js` — AI agent (Claude). Without an API key the site uses its built-in agent.

## Deploy to Vercel
1. Push this folder to a new GitHub repo.
2. Import the repo in Vercel → Framework preset: **Other** → Deploy. No build command needed.
3. Optional environment variables:
   - `ANTHROPIC_API_KEY` — turns the agent into a full AI that can chat freely in 14 languages.
   - `AGENT_MODEL` — defaults to `claude-haiku-5-5`.
   - `MYMEMORY_EMAIL` — your email; raises the free translation quota to 50k characters/day.
   - `CLANKER_API_KEY` — if you have a Clanker partner key.

## Visuals
- Hero globe is drawn with plain WebGL2 (no libraries): glowing dot sphere, message arcs between cities, arrival rings and greeting tags. Drag to spin. Falls back to a 2D canvas when WebGL2 is unavailable.
- Intro animation once per visit, Lenis smooth scroll, cursor glow, 3D tilt cards, magnetic buttons, parallax glyph background.

## How it works
- **Market**: Trending = `sortBy=volume-h24`, Bullish = `price-percent-h24 desc`, Bearish = `price-percent-h24 asc`, New = latest launches. Refreshes every 30 seconds.
- **Trade**: Connect wallet (auto-switches to Base) → Buy/Sell → the button opens a Uniswap swap on Base with the token and amount prefilled. The site never holds user funds.
- **Wallets**: desktop shows every installed wallet (EIP-6963). On phones the picker opens Polyclank inside Coinbase Wallet, MetaMask, Trust, OKX or Phantom, where connecting works.
- **Chart**: token card embeds a live 15m chart (GeckoTerminal when a pool address is known, otherwise DexScreener).
- **Lounge**: real-time global chat over public Nostr relays (no server or database). Each message carries the sender's language code and is translated into each reader's language.
- If the feed or relays can't be reached, the page keeps working with clearly labeled sample data.

Keyboard shortcuts: `/` search, `1–4` switch market tabs.

Meme tokens are extremely risky. Nothing on the site is financial advice.

Polyclank is an independent project and is not affiliated with Clanker.

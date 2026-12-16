# Polyclank — multilingual chat + Clanker token terminal on Base

English is the default language. Visitors can switch to 13 other languages from the header.

## What's inside
- `index.html` — the whole site (market, agent, lounge, wallet).
- `api/clanker.js` — proxy to `https://www.clanker.world/api/tokens` (Base, chain 8453).
- `api/translate.js` — free translation (MyMemory).
- `assets/clanker.jpg` — Clanker logo used in the "Built for Clanker" badge, the community section and the footer.
- `assets/lenis.min.js` — smooth scrolling (Lenis).
- `og.png` — 1200×630 link preview for X/Telegram/Discord. After you have a domain, change `og:image` and `twitter:image` in `index.html` to the full URL (e.g. `https://yourdomain.com/og.png`), because X needs an absolute URL.
- `api/config.js` — exposes the public Reown Project ID to the page.
- `api/swap.js` — 0x Swap API proxy; keeps your 0x key and fee wallet on the server.
- `terms.html`, `privacy.html` — legal pages.
- `api/agent.js` — AI agent (Google Gemini). Without an API key the site uses its built-in agent.

## Deploy to Vercel
1. Push this folder to a new GitHub repo.
2. Import the repo in Vercel → Framework preset: **Other** → Deploy. No build command needed.
3. Optional environment variables:
   - `GEMINI_API_KEY` — turns the agent into a full AI (Google Gemini) that chats freely in 13 languages. Free key at aistudio.google.com.
   - `GEMINI_MODEL` — defaults to `gemini-3.5-flash-lite`.
   - `AGENT_LIMIT` — agent messages per visitor IP per hour (default `20`).
   - `MYMEMORY_EMAIL` — your email; raises the free translation quota to 50k characters/day.
   - `CLANKER_API_KEY` — if you have a Clanker partner key.
   - `REOWN_PROJECT_ID` — turns on WalletConnect (free at cloud.reown.com → create project → copy Project ID; add your domain, e.g. polyclank.vercel.app, under the project's allowed domains). Without it, Connect falls back to wallets detected in the browser.
   - `ZEROX_API_KEY` — turns on in-site swaps (free key at dashboard.0x.org). Without it, Buy/Sell opens Uniswap.
   - `FEE_RECIPIENT` — your wallet address that receives the swap fee.
   - `FEE_BPS` — fee in basis points (default `30` = 0.3%, max `100` = 1%).
4. Analytics: in Vercel open the project → **Analytics** → **Enable**. The script is already in the pages.

## Build
Vercel runs `npm run vercel-build` (`scripts/build.mjs`): it writes `assets/config.json` (public Reown Project ID) and bundles WalletConnect into `assets/wc/` so the Connect popup opens fast. If bundling fails the deploy still succeeds and the page loads WalletConnect from a CDN instead. After changing `REOWN_PROJECT_ID`, redeploy.

## Visuals
- Hero globe is drawn with plain WebGL2 (no libraries): glowing dot sphere, message arcs between cities, arrival rings and greeting tags. Drag to spin. Falls back to a 2D canvas when WebGL2 is unavailable.
- Intro animation once per visit, Lenis smooth scroll, cursor glow, 3D tilt cards, magnetic buttons, parallax glyph background.

## How it works
- **Market**: Trending = `sortBy=volume-h24`, Bullish = `price-percent-h24 desc`, Bearish = `price-percent-h24 asc`, New = latest launches. Refreshes every 30 seconds.
- **Trade**: Connect wallet (auto-switches to Base) → Buy/Sell → the button opens a Uniswap swap on Base with the token and amount prefilled. The site never holds user funds.
- **Wallets**: WalletConnect via Reown AppKit (QR code on desktop, opens any wallet app on phones, 300+ wallets), themed dark/purple. Falls back to browser-detected wallets (EIP-6963) when no Project ID is set.
- **Chart**: token card embeds a live 15m chart (GeckoTerminal when a pool address is known, otherwise DexScreener).
- **Swap**: live 0x quotes (you get / minimum / fee / slippage 1–3–5%), token approval when selling, then the swap — all signed in the user's wallet. Fee is collected in ETH when possible.
- **Moderation**: links hidden, slurs masked, flood and duplicate messages dropped, per-user mute, and the send box refuses anything that looks like a seed phrase or private key.
- **Legal**: `terms.html` and `privacy.html` (not legal advice — have a lawyer review before a big launch).
- **Lounge**: real-time global chat over public Nostr relays (no server or database). Each message carries the sender's language code and is translated into each reader's language.
- If the feed or relays can't be reached, the page keeps working with clearly labeled sample data.

Keyboard shortcuts: `/` search, `1–4` switch market tabs.

Meme tokens are extremely risky. Nothing on the site is financial advice.

Polyclank is an independent project and is not affiliated with Clanker.

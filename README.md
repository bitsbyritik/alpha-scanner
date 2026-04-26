# Alpha Scanner — Solana Token Intelligence Dashboard

[![Built for Birdeye BIP Competition Sprint 2](https://img.shields.io/badge/Built%20for-Birdeye%20BIP%20Sprint%202-a78bfa?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTIgMkw0IDZMMTIgMTBMMjAgNkwxMiAyWiIgZmlsbD0iI2E3OGJmYSIvPjwvc3ZnPg==)](https://birdeye.so)

Real-time Solana token intelligence powered by the Birdeye Data API. Discover alpha before the crowd — new listings, trending tokens, whale movements, and synthesized signals all in one terminal-aesthetic dashboard.

---

## Screenshot

> _Add a screenshot at `public/screenshot.png` and replace this placeholder._

```
┌─────────────────────────────────────────────────┐
│  ALPHA SCANNER  powered by Birdeye Data API  LIVE │
├──────────────────────────────────────────────────┤
│  ◎ New Token Radar  ▲ Trending  ⬡ Whales  ⚡ Alpha│
├──────────────────────────────────────────────────┤
│  [82] BONK  Bonk   $0.0000234  ▲23.45%  $45.2M  │
│  [91] mSOL  Marinade SOL  $168  ▼1.23%  $8.9M   │
│  ...                                             │
└─────────────────────────────────────────────────-┘
```

---

## Birdeye API Endpoints Used

| Endpoint | Tab | Purpose |
|---|---|---|
| `GET /defi/tokenlist?sort_by=v24hUSD&sort_type=desc&min_liquidity=500&max_liquidity=300000` | New Token Radar | Low-liquidity high-volume tokens (new listing proxy) |
| `GET /defi/token_trending?sort_by=rank&sort_type=asc&offset=0&limit=20` | Trending | Top 20 tokens by rank |
| `GET /defi/txs/token?address={address}&tx_type=swap&sort_type=desc&limit=50` | Whale Tracker | Large swap monitoring on SOL + BONK |
| `GET /defi/history_price?address={address}&address_type=token&type=1H` | All tabs | 24h sparkline price history |

All calls route through Next.js API routes — the API key is **never** exposed client-side.

---

## Features

- **New Token Radar** — Low-liquidity high-volume tokens as new listing proxy, 0–100 safety score (SVG ring). Filter: All / Safe ≥70 / Hot Volume / Just Listed. 24h sparkline chart. Auto-refreshes every 30s.
- **Trending** — Top 20 tokens by rank with gold/silver/bronze medals for top 3. 24h change, volume, safety badge, sparkline chart.
- **Whale Tracker** — Large swap monitoring on SOL + BONK via Birdeye token trade data. Sorted by USD size.
- **Alpha Signals** — Synthesized BREAKOUT / WHALE IN / NEW LISTING / DUMP ALERT signals with conviction scores 0–100.
- **AI Alpha Copilot** — Streaming AI assistant (Anthropic Claude) with live market context injected automatically. Press `/` to open.
- **Telegram Alerts** — Configure alert types (breakout, whale, dump) and receive signals via Telegram bot.
- Loading skeletons on every panel (no spinners).
- Graceful fallback to demo data if the API key is missing or a call fails.
- Sticky blurred header with UTC clock and animated live badge.
- Mobile-responsive stacked layout.

---

## Setup

### 1. Clone & install

```bash
git clone https://github.com/bitsbyritik/birdeye-alpha-scanner
cd birdeye-alpha-scanner
npm install
```

### 2. Add your API key

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```
BIRDEYE_API_KEY=your_birdeye_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here   # optional — AI Copilot
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here # optional — Telegram alerts
```

Get a Birdeye key at [bds.birdeye.so](https://bds.birdeye.so).
Get an Anthropic key at [console.anthropic.com](https://console.anthropic.com).

> Without API keys, the app runs on realistic demo data — all UI features remain functional.

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> Without an API key, the app runs on realistic demo data so the UI is always functional.

---

## Deploy to Vercel

```bash
npm i -g vercel
vercel deploy
```

Set environment variables in the Vercel dashboard under **Settings → Environment Variables**:

| Variable | Required | Purpose |
|---|---|---|
| `BIRDEYE_API_KEY` | Yes | Live market data |
| `ANTHROPIC_API_KEY` | Optional | AI Alpha Copilot |
| `TELEGRAM_BOT_TOKEN` | Optional | Telegram alert notifications |

---

## Tech Stack

- **Next.js 16** (App Router, Route Handlers)
- **React 19**
- **TypeScript**
- **Tailwind CSS v4** (CSS-first config, no tailwind.config.js)
- **Space Mono** (numbers / addresses) + **Syne** (headings) via `next/font/google`
- Zero runtime dependencies beyond Next.js

---

## Safety Score Formula

```
score = 100
if mintAuthority enabled:  score -= 30
if freezeAuthority enabled: score -= 20
holderBonus = min(30, floor(holderCount / 50))
score = clamp(score + holderBonus, 0, 100)
```

- **≥ 70** → SAFE (green ring)
- **40–69** → RISKY (amber ring)
- **< 40** → DANGER (red ring)

---

Built with ♥ for **Birdeye BIP Competition Sprint 2**

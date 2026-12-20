# NaijaPulse 2027

A bright, playful, zero-login community pulse app for Nigeria's **January 16, 2027** presidential election — built with **Vite + React 19 + TypeScript + Tailwind CSS v4 + Hono** on **Cloudflare Workers + D1**.

> Unofficial community poll for fun and civic engagement — not affiliated with INEC.

## Features

- **2-Tap Flow:** Ask *"Do you have your PVC?"* (`Yes`, `No`, or `I don't care about voting`) → everyone proceeds to pick from all **18 official INEC 2027 presidential tickets** (in neutral alphabetical order by party acronym) plus **Undecided / None**.
- **Live Metrics Arena:** Pre-aggregated Cloudflare D1 counters updated atomically on every vote, cached for 3s at the edge, and auto-polled every 5s when the tab is visible.
- **PVC vs. Non-PVC Breakdown:** Filter presidential pulse rankings by **All Voters**, **PVC Holders**, or **No PVC / Don't Care**.
- **State & Diaspora Leaderboard:** Optional 1-tap picker covering all 36 Nigerian states, FCT (Abuja), and Diaspora.
- **Celebration & Shareable Badge:** Rubber-stamp + confetti celebration and a client-side `1080×1080` PNG badge card generator (candidate pick hidden by default for privacy) with WhatsApp, X, and Copy Link sharing.
- **Zero-Login Anti-Spam:** HMAC-SHA256 signed `HttpOnly` cookie (1 vote per browser) + salted hashed-IP daily rate limit (default `5` votes/day for Nigerian mobile CGNAT friendliness).

## Local Development

```bash
pnpm install
cp .dev.vars.example .dev.vars   # set a random COOKIE_SECRET
pnpm run db:migrate:local
pnpm run dev
```

## Checks & Tests

```bash
pnpm run cf-typegen
pnpm run typecheck
pnpm test
pnpm run build
```

## Deploy to Cloudflare Workers + D1

1. Create your production D1 database:
   ```bash
   npx wrangler d1 create naijapulse-2027-db
   ```
2. Update `d1_databases[0].database_id` in `wrangler.jsonc` with the ID returned above.
3. Set a strong cookie signing secret:
   ```bash
   npx wrangler secret put COOKIE_SECRET
   ```
4. Apply the D1 migration remotely and deploy:
   ```bash
   pnpm run db:migrate:remote
   pnpm run deploy
   ```

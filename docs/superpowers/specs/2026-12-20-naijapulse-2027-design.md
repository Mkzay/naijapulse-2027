# NaijaPulse 2027 — Design Spec

**Date:** 2026-12-20
**Status:** Approved

## 1. Overview & Purpose

**NaijaPulse 2027** is a bright, playful, zero-login community pulse web app built for Nigerians ahead of the **January 16, 2027** presidential election. Every visitor answers one quick check-in question about their PVC status and then casts an unofficial fun vote for any of the **18 official INEC 2027 presidential candidates** (or **Undecided / None**), updating live metrics for everyone.

> Unofficial community poll for fun and civic engagement — not affiliated with INEC.

## 2. Visual Identity (Strictly Light Mode)

- **Canvas & Surfaces:** Warm sunlit ivory-white (`#FCFAF4`) with crisp white cards (`#FFFFFF`). Zero dark mode surfaces.
- **Accents:** Naija Emerald (`#008751`), Celebration Marigold (`#F5B700`), Jollof Coral (`#F25C3B`), and Sky (`#0284C7`), paired with deep forest-green ink (`#0C3324` / `#3B5C4E`) for WCAG AA+ contrast.
- **Craft:** Subtle Ankara/Adire geometric top stripe, tactile rubber-stamp card press feedback, expressive display typography (`Bricolage Grotesque` + `Plus Jakarta Sans`), and `@phosphor-icons/react` iconography.

## 3. User Flow

1. **Top Civic Bar:** Live countdown to **January 16, 2027** (8:00 AM WAT), live total check-ins pill, and view toggle (**Live Results** / **Cast Your Pulse**).
2. **Step 1 — PVC Check-In:** *"Do you have your PVC?"* with three vibrant cards:
   - **Yes, I have my PVC!** (*I Get My PVC!*)
   - **No, I don't have my PVC** (*No PVC Yet*)
   - **I don't care about voting** (*I No Send*)
   Every option proceeds to Step 2 so everyone can participate.
3. **Step 2 — 2027 Presidential Pulse:** Equal-weight ballot grid of all **18 official INEC 2027 candidates** in neutral alphabetical order by party acronym (`AA` -> `ZLP`) plus **Undecided / None**, live search across candidate, running mate, and party, plus an **optional State / Diaspora** picker (36 States + FCT + Diaspora).
4. **Celebration:** Pressing **"Stamp My Vote!"** plays a confetti burst and **"PULSE STAMPED!"** seal animation (respecting `prefers-reduced-motion`).
5. **Live Metrics Arena (auto-polls every 5s when tab is visible):**
   - Hero live PVC breakdown (total, counts, percentages, 3-segment proportional bar).
   - Presidential Pulse Board with filter tabs: **All Voters** | **PVC Holders Only** | **No PVC / Don't Care**.
   - State & Diaspora Leaderboard showing check-ins and PVC-ready %.
   - Privacy-first **Shareable Badge Card** (`1080×1080` PNG via Canvas API) with optional toggle to show candidate pick (OFF by default), plus Download PNG, WhatsApp, X, and Copy Link buttons.

## 4. Technical Architecture

- **Stack:** Vite + React 19 + TypeScript + Tailwind CSS v4 + Hono + `@cloudflare/vite-plugin` on **Cloudflare Workers + D1**.
- **Pre-Aggregated D1 Schema:**
  - `pvc_counts (status PK, count)` — 3 rows.
  - `candidate_counts (candidate_id, pvc_status, count)` — up to 57 rows.
  - `state_counts (state_code, pvc_status, count)` — up to 114 rows.
  - `ip_buckets (ip_hash, day_bucket, count)` — stores salted SHA-256 hash of IP + UTC date (never raw IPs).
- **Caching & Performance:** `GET /api/metrics` cached for 3 seconds via Cloudflare's Cache API (bypassable with `?fresh=1` immediately after voting, and invalidated on write). Optimistic client updates give instant feedback.
- **Anti-Spam (Zero-Login, CGNAT-Friendly):**
  - 1 vote per browser enforced by HMAC-SHA256 signed `HttpOnly` cookie (`naijapulse_voted`) + `localStorage` mirror.
  - Up to **5 votes per hashed IP per UTC day** (configurable via `MAX_VOTES_PER_IP_DAY`) so shared Nigerian mobile/office networks are not unfairly blocked.
  - Strict allowlist validation on `pvcStatus`, `candidateId`, and optional `stateCode`.

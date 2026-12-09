# Screwfix Spin-to-Win Wheel

An Astro + Cloudflare Workers **100% static** tablet spin-to-win wheel application styled with Screwfix branding (navy `#0B1F3F`, electric blue `#1D28FF`, red `#E31823`, chamfered corners, Google Fonts `Barlow Condensed` & `Material Symbols Sharp`), managed via Decap CMS at `/admin`.

## Features

- **100% Static Prerendered Wheels**: Zero Worker requests for any wheel page (`/` and `/<urlSlug>`). Only GitHub OAuth (`/oauth` & `/oauth/callback`) invokes the Worker.
- **Custom Static URLs via Decap CMS (`/admin`)**: Create any wheel in Decap CMS, set its `URL Path (Slug)` (e.g. `v1`, `v2`, `v3`), configure 4–12 equal-sized segments, Material Symbols Sharp icons, colors, landing probability weights, sound settings, auto-reset timer, T&Cs footer, and win/miss popup messages.
- **3 Spin Triggers**: Press the **SPIN THE WHEEL** button, tap directly on the wheel, or swipe/fling the wheel in either direction.

## Static Routes

- `/` — Wheel selector index linking to every configured wheel version
- `/v1`, `/v2`, `/v3` — Three preconfigured prize wheel iterations (editable in `/admin`)
- `/admin` — Hidden Decap CMS editor

## Local Development

```bash
npm install
npm run dev
```

To test Decap CMS locally alongside Astro dev:

```bash
npm run cms:local
```

To preview the Cloudflare Worker locally:

```bash
npm run preview
```

## Cloudflare Worker & GitHub OAuth Setup

This Worker hosts Decap CMS GitHub OAuth at `/oauth` and `/oauth/callback`.

1. Create a GitHub OAuth App with Authorization Callback URL:
   `https://<your-worker-domain>/oauth/callback`
2. Set Worker environment variables / secrets in Cloudflare (or `.dev.vars` locally):
   - `GITHUB_CLIENT_ID`
   - `GITHUB_CLIENT_SECRET`
3. Deploy with:
   ```bash
   npm run deploy
   ```

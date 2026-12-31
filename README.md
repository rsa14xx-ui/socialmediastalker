# SocialMediaStalker

Look up publicly available social media profile info via the Nexray API.
Next.js 15 (App Router) + TypeScript + Tailwind CSS v3. Ready for Vercel.

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

## How requests work

The browser calls `GET /api/stalk?platform={id}&username={name}` (same origin, so no CORS).
`src/app/api/stalk/route.ts` validates the platform against a fixed whitelist and forwards to
the exact Nexray URL:

| Platform  | Upstream URL |
|-----------|--------------|
| TikTok    | https://api.nexray.loc.cc/detail/stalker/tiktok?username={USERNAME} |
| Threads   | https://api.nexray.loc.cc/detail/stalker/threads?username={USERNAME} |
| Instagram | https://api.nexray.loc.cc/detail/stalker/instagram?username={USERNAME} |
| GitHub    | https://api.nexray.loc.cc/detail/stalker/github?username={USERNAME} |
| Twitter/X | https://api.nexray.loc.cc/detail/stalker/twitter?username={USERNAME} |
| YouTube   | https://api.nexray.loc.cc/detail/stalker/youtube?username={USERNAME} |

## Verify endpoints

```bash
curl -s "https://api.nexray.loc.cc/detail/stalker/github?username=torvalds" | head -c 1500
curl -s "http://localhost:3000/api/stalk?platform=github&username=torvalds" | head -c 1500
```

Or use the **VIEW RAW JSON** button in the UI.

## Deploy to Vercel

1. Push to GitHub.
2. Import the repo in Vercel (framework preset: Next.js). No env vars needed.

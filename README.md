# RS TRADER SABBIR — links page

Static page + Vercel serverless `/api`. Links and the hero photo live in `content.json` / `assets/` and are edited at `/admin` (email/password) → Save commits `content.json`, Vercel redeploys. An empty link hides its button; TikTok (empty by default) stays visible but is not clickable.

Vercel env vars: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `GITHUB_TOKEN` (fine-grained, this repo only, Contents: Read and write), `SESSION_SECRET` (16+ random chars), `GITHUB_REPO` (default `pagelanding70/sk`), `GITHUB_BRANCH` (default `main`).

Previous design (trrajonpro landing page) is kept on branch `trrajonpro-landing`.

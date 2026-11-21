# Landing page (Telegram link editable)

Static page + Vercel serverless `/api`. `/admin` → email/password → edit the Telegram button link → Save (commits `content.json`, Vercel redeploys).

Vercel env vars: `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `GITHUB_TOKEN` (fine-grained, this repo only, Contents: Read and write), `SESSION_SECRET` (16+ random chars), `GITHUB_REPO` (e.g. `pagelanding70/rajon`, optional), `GITHUB_BRANCH` (optional, default `main`).

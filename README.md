# SK Trader Asif Official — landing page + admin (Vercel)

Static site + Vercel serverless functions (`/api`). Content lives in `content.json`; `/admin/` logs in with email/password and commits changes to this repo via the GitHub API. Vercel redeploys automatically.

## Vercel Environment Variables (Project → Settings → Environment Variables), then Redeploy
| Name | Value |
|---|---|
| `ADMIN_EMAIL` | admin login email |
| `ADMIN_PASSWORD` | strong password (12+ chars) |
| `GITHUB_TOKEN` | fine-grained token: only repo `sk`, Contents: Read and write |
| `SESSION_SECRET` | any random string, 16+ chars |
| `GITHUB_REPO` | optional, default `nazim11121/sk` |
| `GITHUB_BRANCH` | optional, default `main` |

Never put these in code or the repo. Admin: `/admin/`. Sessions last 2 hours.

# SK Trader Asif Official — landing page + admin

Static site on GitHub Pages. Content lives in `content.json`; `/admin/` edits it through the GitHub API (no database/server).

## Deploy
Repo → Settings → Pages → Source: `main` / root. Site: `https://<user>.github.io/<repo>/`

## Admin token (one time)
GitHub → Settings → Developer settings → Fine-grained tokens → Generate:
- Repository access: **Only select repositories** → this repo
- Permissions: **Contents: Read and write**

Open `/admin/` → enter `owner/repo` + token → edit → **Save**. Live in ~1–2 min.

Keep the token private. On a shared computer, press Logout. If leaked, revoke it on GitHub.

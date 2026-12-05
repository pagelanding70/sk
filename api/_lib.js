const crypto = require("crypto");

const REPO = process.env.GITHUB_REPO || "pagelanding70/sk";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const COOKIE = "sk_admin";
const TTL = 2 * 60 * 60; // 2 hours

const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();
const safeEq = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const sign = (v) => crypto.createHmac("sha256", process.env.SESSION_SECRET || "").update(v).digest("hex");

function configured() {
  return ["ADMIN_EMAIL", "ADMIN_PASSWORD", "GITHUB_TOKEN", "SESSION_SECRET"].every((k) => process.env[k]) &&
    process.env.SESSION_SECRET.length >= 16;
}

function makeCookie() {
  const exp = Math.floor(Date.now() / 1000) + TTL;
  return `${COOKIE}=${exp}.${sign(String(exp))}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${TTL}`;
}
const clearCookie = () => `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0`;

function authed(req) {
  if (!configured()) return false;
  const m = (req.headers.cookie || "").split(/;\s*/).find((c) => c.startsWith(COOKIE + "="));
  if (!m) return false;
  const [exp, sig] = m.slice(COOKIE.length + 1).split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const good = sign(exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}

function guard(req, res, method) {
  if (req.method !== method) { res.status(405).json({ error: "Method not allowed" }); return false; }
  if (!configured()) { res.status(500).json({ error: "Server env variables সেট করা নেই" }); return false; }
  if (method === "POST" && !String(req.headers["content-type"] || "").includes("application/json")) {
    res.status(415).json({ error: "JSON only" }); return false;
  }
  return true;
}

async function gh(path, opt = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...opt,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "sk-admin",
    },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || `GitHub ${r.status}`);
  return j;
}

async function putFile(path, contentB64, message) {
  let sha;
  try { sha = (await gh(`/contents/${path}?ref=${BRANCH}`)).sha; } catch (e) {}
  return gh(`/contents/${path}`, {
    method: "PUT",
    body: JSON.stringify({ message, content: contentB64, branch: BRANCH, sha }),
  });
}

const httpUrl = (v) => {
  if (typeof v !== "string" || v.length < 10 || v.length > 500 || /\s/.test(v)) return null;
  const low = v.toLowerCase();
  return low.startsWith("https://") || low.startsWith("http://") ? v : null;
};
const KEYS = { telegram_url: "Telegram", facebook_url: "Facebook", youtube_url: "YouTube", tiktok_url: "TikTok", quotex_url: "Quotex", exness_url: "Exness", support_url: "Support" };

// each link: empty (hides the button) or a valid http(s) URL
function clean(c) {
  if (!c || typeof c !== "object") throw new Error("Invalid content");
  const out = {};
  for (const k of Object.keys(KEYS)) {
    const v = typeof c[k] === "string" ? c[k].trim() : "";
    if (v === "") { out[k] = ""; continue; }
    const u = httpUrl(v);
    if (!u) throw new Error(KEYS[k] + " link অবশ্যই http(s):// দিয়ে শুরু হতে হবে");
    out[k] = u;
  }
  // hero photo: an uploaded file under assets/ (or a full http(s) URL); falls back to the default photo
  const p = typeof c.photo_url === "string" ? c.photo_url.trim() : "";
  if (p === "") out.photo_url = "assets/photo.jpg";
  else if (p.startsWith("assets/") && /^[A-Za-z0-9._-]+$/.test(p.slice(7)) && !p.includes("..")) out.photo_url = p;
  else if (httpUrl(p)) out.photo_url = p;
  else throw new Error("Photo path ঠিক নয়");
  return out;
}

module.exports = { safeEq, makeCookie, clearCookie, authed, guard, gh, putFile, clean, configured, BRANCH };

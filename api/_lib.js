const crypto = require("crypto");

const REPO = process.env.GITHUB_REPO || "nazim11121/sk";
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

const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
const httpUrl = (v) => (/^https?:\/\/[^\s]+$/i.test(v) ? v.slice(0, 500) : null);

function clean(c) {
  if (!c || typeof c !== "object") throw new Error("Invalid content");
  const b = (x, name) => {
    const url = httpUrl(str(x && x.url, 500));
    if (!url) throw new Error(`${name} link অবশ্যই http(s):// দিয়ে শুরু হতে হবে`);
    return { text: str(x.text, 80), url };
  };
  const logo = str(c.logo_url, 500);
  if (!/^assets\/[\w.-]+$/.test(logo) && !httpUrl(logo)) throw new Error("Invalid logo");
  return {
    page_title: str(c.page_title, 120),
    meta_description: str(c.meta_description, 300),
    logo_url: logo,
    badge: str(c.badge, 80),
    title: str(c.title, 120),
    subtitle: str(c.subtitle, 500),
    button1: b(c.button1, "Button 1"),
    desc: str(c.desc, 800),
    features_title: str(c.features_title, 80),
    features_title_span: str(c.features_title_span, 80),
    features: (Array.isArray(c.features) ? c.features : []).slice(0, 12).map((f) => ({
      icon: str(f && f.icon, 40).replace(/[^a-z0-9-]/gi, "").toLowerCase() || "star",
      label: str(f && f.label, 60),
    })),
    button2: b(c.button2, "Button 2"),
    info: str(c.info, 400),
    privacy_title: str(c.privacy_title, 80),
    privacy: (Array.isArray(c.privacy) ? c.privacy : []).slice(0, 20).map((p) => str(p, 500)).filter(Boolean),
    footer: str(c.footer, 200),
  };
}

module.exports = { safeEq, makeCookie, clearCookie, authed, guard, gh, putFile, clean, configured, BRANCH };

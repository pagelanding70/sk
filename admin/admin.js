const $ = (id) => document.getElementById(id);
const show = (id, on) => $(id).classList.toggle("hidden", !on);
const msg = (t, ok = true) => { $("msg").className = ok ? "ok" : "err"; $("msg").textContent = t; };
const get = (o, p) => p.split(".").reduce((a, k) => (a ? a[k] : undefined), o);
const put = (o, p, v) => { const ks = p.split("."); const l = ks.pop(); ks.reduce((a, k) => (a[k] = a[k] || {}), o)[l] = v; };
const clone = (x) => JSON.parse(JSON.stringify(x));
const fixLogo = (u) => (/^https?:/.test(u) ? u : "../" + u);
const enc = (s) => btoa(unescape(encodeURIComponent(s)));
const dec = (b) => decodeURIComponent(escape(atob(b.replace(/\n/g, ""))));
const ls = {
  get: (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  del: (k) => { try { localStorage.removeItem(k); } catch (e) {} },
};

let state = clone(DEFAULT_CONTENT), REPO = "", TOKEN = "", BRANCH = "main";

async function gh(path, opt = {}) {
  const r = await fetch("https://api.github.com/repos/" + REPO + path, Object.assign({}, opt, {
    headers: { Authorization: "Bearer " + TOKEN, Accept: "application/vnd.github+json" },
  }));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || "GitHub error " + r.status);
  return j;
}

function guessRepo() {
  const h = location.hostname;
  if (!h.endsWith(".github.io")) return "";
  const p = location.pathname.split("/").filter(Boolean)[0];
  return h.split(".")[0] + "/" + (p && p !== "admin" ? p : h);
}

function render() {
  document.querySelectorAll("[data-k]").forEach((el) => (el.value = get(state, el.dataset.k) || ""));
  $("privacy").value = (state.privacy || []).join("\n");
  $("logoPrev").src = fixLogo(state.logo_url);
  const fl = $("featList"); fl.innerHTML = "";
  (state.features || []).forEach((f, i) => {
    const r = document.createElement("div"); r.className = "row";
    r.innerHTML = '<div><label>Icon</label><input class="fi"></div><div><label>Label</label><input class="fl"></div><button class="del" title="Remove">✕</button>';
    r.querySelector(".fi").value = f.icon; r.querySelector(".fl").value = f.label;
    r.querySelector(".fi").oninput = (e) => (state.features[i].icon = e.target.value.trim());
    r.querySelector(".fl").oninput = (e) => (state.features[i].label = e.target.value);
    r.querySelector(".del").onclick = () => { state.features.splice(i, 1); render(); };
    fl.append(r);
  });
}

function collect() {
  document.querySelectorAll("[data-k]").forEach((el) => put(state, el.dataset.k, el.value));
  state.privacy = $("privacy").value.split("\n").map((s) => s.trim()).filter(Boolean);
  for (const b of [state.button1, state.button2])
    if (!/^https?:\/\//i.test(b.url)) throw new Error("Button link অবশ্যই http(s):// দিয়ে শুরু হতে হবে");
}

async function load() {
  try {
    const f = await gh("/contents/content.json?ref=" + BRANCH + "&t=" + Date.now());
    state = Object.assign(clone(DEFAULT_CONTENT), JSON.parse(dec(f.content)));
  } catch (e) { msg("content.json load হয়নি, default দেখাচ্ছে: " + e.message, false); }
  render();
}

async function enter() { show("login", false); show("panel", true); await load(); }

async function tryLogin(repo, token) {
  REPO = repo.trim(); TOKEN = token.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(REPO)) throw new Error("Repo হবে owner/repo ফরম্যাটে");
  const r = await gh("");
  if (!r.permissions || !r.permissions.push) throw new Error("এই token-এর write permission নেই");
  BRANCH = r.default_branch || "main";
  ls.set("gh_repo", REPO); ls.set("gh_token", TOKEN);
}

(async function init() {
  $("repo").value = ls.get("gh_repo") || guessRepo();
  const t = ls.get("gh_token");
  if (t && $("repo").value) { try { await tryLogin($("repo").value, t); return enter(); } catch (e) { ls.del("gh_token"); } }
  show("login", true);
})();

$("loginBtn").onclick = async () => {
  $("loginMsg").textContent = "";
  try { await tryLogin($("repo").value, $("token").value); enter(); } catch (e) { $("loginMsg").textContent = e.message; }
};
$("token").addEventListener("keydown", (e) => e.key === "Enter" && $("loginBtn").click());
$("logout").onclick = () => { ls.del("gh_token"); TOKEN = ""; $("token").value = ""; show("panel", false); show("login", true); };
$("addFeat").onclick = () => { state.features.push({ icon: "star", label: "New feature" }); render(); };
$("reset").onclick = () => { if (confirm("Defaults-এ ফিরে যাবেন? (Save না করা পর্যন্ত live হবে না)")) { state = clone(DEFAULT_CONTENT); render(); } };

async function putFile(path, contentB64, message) {
  let sha;
  try { sha = (await gh("/contents/" + path + "?ref=" + BRANCH + "&t=" + Date.now())).sha; } catch (e) {}
  return gh("/contents/" + path, { method: "PUT", body: JSON.stringify({ message, content: contentB64, branch: BRANCH, sha }) });
}

$("logoFile").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 1024 * 1024) return msg("Logo 1MB-এর কম হতে হবে", false);
  msg("Uploading…");
  try {
    const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(",")[1]); r.onerror = rej; r.readAsDataURL(f); });
    const ext = (f.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = "assets/logo-" + Date.now() + "." + ext;
    await putFile(path, data, "admin: upload logo");
    state.logo_url = path;
    $("logoPrev").src = URL.createObjectURL(f);
    msg("Logo uploaded — Save চাপুন");
  } catch (err) { msg(err.message, false); }
};

$("save").onclick = async () => {
  try { collect(); } catch (e) { return msg(e.message, false); }
  msg("Saving…");
  try {
    await putFile("content.json", enc(JSON.stringify(state, null, 2) + "\n"), "admin: update content");
    msg("Saved ✓ — ১-২ মিনিটে site-এ live হবে");
  } catch (e) { msg(e.message, false); }
};

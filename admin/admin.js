const $ = (id) => document.getElementById(id);
const show = (id, on) => $(id).classList.toggle("hidden", !on);
const msg = (t, ok = true) => { $("msg").className = ok ? "ok" : "err"; $("msg").textContent = t; };
const get = (o, p) => p.split(".").reduce((a, k) => (a ? a[k] : undefined), o);
const put = (o, p, v) => { const ks = p.split("."); const l = ks.pop(); ks.reduce((a, k) => (a[k] = a[k] || {}), o)[l] = v; };
const clone = (x) => JSON.parse(JSON.stringify(x));
const fixLogo = (u) => (/^https?:/.test(u) ? u : "../" + u);

let state = clone(DEFAULT_CONTENT);

async function api(path, body) {
  const r = await fetch("/api/" + path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Error " + r.status);
  return j;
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
  try { state = Object.assign(clone(DEFAULT_CONTENT), await api("content")); }
  catch (e) { msg("Content load হয়নি, default দেখাচ্ছে: " + e.message, false); }
  render();
}

async function enter() { show("login", false); show("panel", true); await load(); }

(async function init() {
  try { await api("session"); enter(); } catch (e) { show("login", true); }
})();

$("loginBtn").onclick = async () => {
  $("loginMsg").textContent = "";
  try { await api("login", { email: $("email").value, password: $("pass").value }); $("pass").value = ""; enter(); }
  catch (e) { $("loginMsg").textContent = e.message; }
};
$("pass").addEventListener("keydown", (e) => e.key === "Enter" && $("loginBtn").click());
$("logout").onclick = async () => { try { await api("session", {}); } catch (e) {} show("panel", false); show("login", true); };
$("addFeat").onclick = () => { state.features.push({ icon: "star", label: "New feature" }); render(); };
$("reset").onclick = () => { if (confirm("Defaults-এ ফিরে যাবেন? (Save না করা পর্যন্ত live হবে না)")) { state = clone(DEFAULT_CONTENT); render(); } };

$("logoFile").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 1024 * 1024) return msg("Logo 1MB-এর কম হতে হবে", false);
  msg("Uploading…");
  try {
    const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(",")[1]); r.onerror = rej; r.readAsDataURL(f); });
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    const out = await api("logo", { ext, data });
    state.logo_url = out.path;
    $("logoPrev").src = URL.createObjectURL(f);
    msg("Logo uploaded — Save চাপুন");
  } catch (err) { msg(err.message, false); }
};

$("save").onclick = async () => {
  try { collect(); } catch (e) { return msg(e.message, false); }
  msg("Saving…");
  try { await api("content", { content: state }); msg("Saved ✓ — Vercel redeploy-এর পর (~30 সেকেন্ড) live হবে"); }
  catch (e) { msg(e.message, false); }
};

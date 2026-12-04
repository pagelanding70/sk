const $ = (id) => document.getElementById(id);
const show = (id, on) => $(id).classList.toggle("hidden", !on);
const msg = (t, ok = true) => { $("msg").className = ok ? "ok" : "err"; $("msg").textContent = t; };
const fields = () => document.querySelectorAll("[data-k]");

async function api(path, body) {
  const r = await fetch("/api/" + path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Error " + r.status);
  return j;
}

async function enter() {
  show("login", false); show("panel", true);
  try { const c = await api("content"); fields().forEach((el) => (el.value = c[el.dataset.k] || "")); }
  catch (e) { msg(e.message, false); }
}

(async function init() { try { await api("session"); enter(); } catch (e) { show("login", true); } })();

$("loginBtn").onclick = async () => {
  $("loginMsg").textContent = "";
  try { await api("login", { email: $("email").value, password: $("pass").value }); $("pass").value = ""; enter(); }
  catch (e) { $("loginMsg").textContent = e.message; }
};
$("pass").addEventListener("keydown", (e) => e.key === "Enter" && $("loginBtn").click());
$("logout").onclick = async () => { try { await api("session", {}); } catch (e) {} show("panel", false); show("login", true); };

$("save").onclick = async () => {
  const content = {};
  fields().forEach((el) => (content[el.dataset.k] = el.value.trim()));
  for (const [k, v] of Object.entries(content))
    if (v && !/^https?:\/\//i.test(v)) return msg("সব link http(s):// দিয়ে শুরু হতে হবে (" + k.replace("_url", "") + ")", false);
  msg("Saving…");
  try { await api("content", { content }); msg("Saved ✓ — ~30 সেকেন্ডে site-এ live হবে"); }
  catch (e) { msg(e.message, false); }
};

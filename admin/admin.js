const $ = (id) => document.getElementById(id);
const show = (id, on) => $(id).classList.toggle("hidden", !on);
const msg = (t, ok = true) => { $("msg").className = ok ? "ok" : "err"; $("msg").textContent = t; };

async function api(path, body) {
  const r = await fetch("/api/" + path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Error " + r.status);
  return j;
}

async function enter() {
  show("login", false); show("panel", true);
  try { $("tg").value = (await api("content")).telegram_url || ""; } catch (e) { msg(e.message, false); }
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
  const url = $("tg").value.trim();
  if (!/^https?:\/\//i.test(url)) return msg("Link অবশ্যই http(s):// দিয়ে শুরু হতে হবে", false);
  msg("Saving…");
  try { await api("content", { content: { telegram_url: url } }); msg("Saved ✓ — ~30 সেকেন্ডে site-এ live হবে"); }
  catch (e) { msg(e.message, false); }
};

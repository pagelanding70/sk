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

let photoUrl = "assets/photo.jpg";
const showPhoto = (src) => { $("photoPrev").src = /^https?:/.test(src) ? src : "/" + src; };

async function enter() {
  show("login", false); show("panel", true);
  try {
    const c = await api("content");
    fields().forEach((el) => (el.value = c[el.dataset.k] || ""));
    photoUrl = c.photo_url || "assets/photo.jpg";
    showPhoto(photoUrl);
  } catch (e) { msg(e.message, false); }
}

// shrink big phone photos in the browser (max 1200px wide, JPEG) before uploading
function shrink(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1200 / img.width);
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      resolve(cv.toDataURL("image/jpeg", 0.8).split(",")[1]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("ছবিটি খোলা যায়নি")); };
    img.src = url;
  });
}

$("photoFile").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  if (!/^image\//.test(f.type)) return msg("শুধু ছবি দিন", false);
  msg("Uploading…");
  try {
    const out = await api("photo", { ext: "jpg", data: await shrink(f) });
    photoUrl = out.path; showPhoto(photoUrl);
    msg("ছবি upload হয়েছে — এবার Save চাপুন");
  } catch (err) { msg(err.message, false); }
  e.target.value = "";
};

(async function init() { try { await api("session"); enter(); } catch (e) { show("login", true); } })();

$("loginBtn").onclick = async () => {
  $("loginMsg").textContent = "";
  try { await api("login", { email: $("email").value, password: $("pass").value }); $("pass").value = ""; enter(); }
  catch (e) { $("loginMsg").textContent = e.message; }
};
$("pass").addEventListener("keydown", (e) => e.key === "Enter" && $("loginBtn").click());
$("logout").onclick = async () => { try { await api("session", {}); } catch (e) {} show("panel", false); show("login", true); };

$("save").onclick = async () => {
  const content = { photo_url: photoUrl };
  fields().forEach((el) => (content[el.dataset.k] = el.value.trim()));
  for (const [k, v] of Object.entries(content))
    if (k !== "photo_url" && v && !/^https?:\/\//i.test(v)) return msg("সব link http(s):// দিয়ে শুরু হতে হবে (" + k.replace("_url", "") + ")", false);
  msg("Saving…");
  try { await api("content", { content }); msg("Saved ✓ — ~30 সেকেন্ডে site-এ live হবে"); }
  catch (e) { msg(e.message, false); }
};

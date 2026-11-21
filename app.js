(async function () {
  const $ = (id) => document.getElementById(id);
  let c = window.DEFAULT_CONTENT;

  try {
    const r = await fetch("content.json?t=" + Date.now(), { cache: "no-store" });
    if (r.ok) c = Object.assign({}, window.DEFAULT_CONTENT, await r.json());
  } catch (e) { console.warn("Using default content", e); }

  // only allow http(s) links
  const safe = (u) => (/^https?:\/\//i.test(u) ? u : "#");
  const set = (id, v) => { $(id).textContent = v || ""; };

  document.title = c.page_title;
  document.querySelector('meta[name="description"]').setAttribute("content", c.meta_description || "");
  $("logo").src = c.logo_url;
  set("badge", c.badge); set("title", c.title); set("subtitle", c.subtitle);
  set("desc", c.desc); set("info", c.info); set("footer", c.footer);
  set("ft-pre", c.features_title); set("ft-span", c.features_title_span);
  set("privacy-title", c.privacy_title);

  [["btn1", c.button1], ["btn2", c.button2]].forEach(([id, b]) => {
    const a = $(id);
    a.href = safe(b.url);
    a.querySelector("span").textContent = b.text;
  });

  const fw = $("features"); fw.innerHTML = "";
  (c.features || []).forEach((f) => {
    const d = document.createElement("div"); d.className = "feature-item";
    const i = document.createElement("img");
    i.src = "https://img.icons8.com/ios-filled/50/53ffd0/" + encodeURIComponent(f.icon) + ".png";
    i.alt = f.label;
    const s = document.createElement("span"); s.textContent = f.label;
    d.append(i, s); fw.append(d);
  });

  const pw = $("privacy"); pw.innerHTML = "";
  (c.privacy || []).forEach((t) => { const p = document.createElement("p"); p.textContent = t; pw.append(p); });
})();

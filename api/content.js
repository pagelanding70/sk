const { authed, guard, gh, clean, putFile, BRANCH } = require("./_lib");

// GET  -> current content.json (fresh from GitHub)
// POST -> save content {content: {...}}
module.exports = async (req, res) => {
  const method = req.method === "POST" ? "POST" : "GET";
  if (!guard(req, res, method)) return;
  if (!authed(req)) return res.status(401).json({ error: "Login করুন" });
  try {
    if (method === "GET") {
      const f = await gh(`/contents/content.json?ref=${BRANCH}`);
      return res.status(200).json(JSON.parse(Buffer.from(f.content, "base64").toString("utf8")));
    }
    const data = clean((req.body || {}).content);
    await putFile("content.json", Buffer.from(JSON.stringify(data, null, 2) + "\n").toString("base64"), "admin: update content");
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};

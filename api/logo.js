const { authed, guard, putFile } = require("./_lib");

const TYPES = { png: [0x89, 0x50, 0x4e, 0x47], jpg: [0xff, 0xd8, 0xff], jpeg: [0xff, 0xd8, 0xff], webp: [0x52, 0x49, 0x46, 0x46] };

module.exports = async (req, res) => {
  if (!guard(req, res, "POST")) return;
  if (!authed(req)) return res.status(401).json({ error: "Login করুন" });
  try {
    const { ext, data } = req.body || {};
    const e = String(ext || "").toLowerCase();
    if (!TYPES[e]) throw new Error("শুধু png/jpg/webp");
    const buf = Buffer.from(String(data || ""), "base64");
    if (!buf.length || buf.length > 1024 * 1024) throw new Error("Logo 1MB-এর কম হতে হবে");
    if (!TYPES[e].every((b, i) => buf[i] === b)) throw new Error("ফাইলটি ছবি নয়");
    const path = `assets/logo-${Date.now()}.${e}`;
    await putFile(path, buf.toString("base64"), "admin: upload logo");
    res.status(200).json({ path });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

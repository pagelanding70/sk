const { authed, guard, putFile } = require("./_lib");

// first bytes of each allowed image type
const MAGIC = { jpg: [0xff, 0xd8, 0xff], jpeg: [0xff, 0xd8, 0xff], png: [0x89, 0x50, 0x4e, 0x47], webp: [0x52, 0x49, 0x46, 0x46] };
const MAX = 3 * 1024 * 1024; // 3 MB (the admin page downsizes before uploading)

module.exports = async (req, res) => {
  if (!guard(req, res, "POST")) return;
  if (!authed(req)) return res.status(401).json({ error: "Login করুন" });
  try {
    const { ext, data } = req.body || {};
    const e = String(ext || "").toLowerCase();
    if (!MAGIC[e]) throw new Error("শুধু jpg/png/webp ছবি দিন");
    const buf = Buffer.from(String(data || ""), "base64");
    if (!buf.length) throw new Error("ছবি পাওয়া যায়নি");
    if (buf.length > MAX) throw new Error("ছবি 3MB-এর কম হতে হবে");
    if (!MAGIC[e].every((b, i) => buf[i] === b)) throw new Error("ফাইলটি ছবি নয়");
    const path = `assets/photo-${Date.now()}.${e}`;
    await putFile(path, buf.toString("base64"), "admin: upload photo");
    res.status(200).json({ path });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

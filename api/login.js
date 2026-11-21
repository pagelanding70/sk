const { safeEq, makeCookie, guard } = require("./_lib");

module.exports = async (req, res) => {
  if (!guard(req, res, "POST")) return;
  const { email, password } = req.body || {};
  const ok =
    safeEq(String(email || "").trim().toLowerCase(), process.env.ADMIN_EMAIL.trim().toLowerCase()) &
    safeEq(String(password || ""), process.env.ADMIN_PASSWORD);
  if (!ok) {
    await new Promise((r) => setTimeout(r, 1000)); // slow down guessing
    return res.status(401).json({ error: "Email বা password ভুল" });
  }
  res.setHeader("Set-Cookie", makeCookie());
  res.status(200).json({ ok: true });
};

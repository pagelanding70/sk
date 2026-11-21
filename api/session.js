const { authed, clearCookie } = require("./_lib");

// GET -> is the visitor logged in?   POST -> logout
module.exports = (req, res) => {
  if (req.method === "POST") {
    res.setHeader("Set-Cookie", clearCookie());
    return res.status(200).json({ ok: true });
  }
  res.status(authed(req) ? 200 : 401).json({ ok: authed(req) });
};

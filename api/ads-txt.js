// GET /ads.txt (rewritten here in vercel.json). AdSense checks this file to confirm the site is yours.
import { adsConfig } from "../lib/ads.js";

export default function handler(req, res) {
  const { client } = adsConfig();
  res.statusCode = client ? 200 : 404;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.end(client ? `google.com, ${client.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n` : "No ads on this site yet.\n");
}

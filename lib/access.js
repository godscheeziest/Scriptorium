// Who may use the paid or rate-limited parts of the site (NLT/ESV through the site's keys, Claude questions).
//
//  1. Staff passcode: the x-app-passcode header matches APP_PASSCODE → allowed, not counted.
//  2. Free account: a Supabase sign-in token (Authorization: Bearer …) → allowed up to a daily limit per person.
//  3. Nothing set up (no passcode and no SUPABASE_SECRET_KEY, e.g. local preview) → open, as before.
//  Otherwise → 401 { error: "account_required" }.
import { sendJson } from "./http.js";

export const SB_URL = process.env.SUPABASE_URL || "https://flxsbmrwameevpoqcenc.supabase.co";

// Daily limits per account. Override in Vercel: LIMIT_QUESTIONS, LIMIT_DEEPER, LIMIT_NLT, LIMIT_ESV.
export function limits() {
  const n = (v, d) => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : d);
  return {
    questions: n(process.env.LIMIT_QUESTIONS, 10),
    deeper: n(process.env.LIMIT_DEEPER, 30),
    nlt: n(process.env.LIMIT_NLT, 150),
    esv: n(process.env.LIMIT_ESV, 150),
  };
}

const secret = () => (process.env.SUPABASE_SECRET_KEY || "").trim();
export const accountsOn = () => !!secret();

function bearer(req) {
  const h = String(req.headers.authorization || "");
  const m = h.match(/^Bearer\s+([A-Za-z0-9._-]{20,4096})$/);
  return m ? m[1] : "";
}

// Short-lived cache so a chapter of NLT doesn't re-check the same token every time.
const seen = new Map();
async function userFromToken(token, fetchImpl) {
  const hit = seen.get(token);
  if (hit && hit.until > Date.now()) return hit.user;
  const r = await fetchImpl(`${SB_URL}/auth/v1/user`, { headers: { apikey: secret(), Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  const user = u && u.id ? { id: u.id } : null;
  if (user) {
    seen.set(token, { user, until: Date.now() + 5 * 60 * 1000 });
    if (seen.size > 2000) seen.delete(seen.keys().next().value);
  }
  return user;
}

// Returns the new count, or -1 when the limit is reached.
async function bump(userId, kind, limit, fetchImpl) {
  const r = await fetchImpl(`${SB_URL}/rest/v1/rpc/bump_usage`, {
    method: "POST",
    headers: { apikey: secret(), Authorization: `Bearer ${secret()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_user: userId, p_kind: kind, p_limit: limit }),
  });
  if (!r.ok) throw new Error(`usage ${r.status}`);
  return +(await r.json());
}

const KIND_NAME = { questions: "discussion question sets", deeper: "“Go deeper” follow-ups", nlt: "NLT chapters", esv: "ESV passages" };

// kind: "questions" | "deeper" | "nlt" | "esv". Resolves true when the request may go ahead; otherwise it has answered.
export async function requireAccess(req, res, kind, fetchImpl = fetch) {
  const pass = process.env.APP_PASSCODE;
  if (pass && req.headers["x-app-passcode"] === pass) return true;

  const token = bearer(req);
  if (token && accountsOn()) {
    let user = null;
    try { user = await userFromToken(token, fetchImpl); } catch { /* treated as signed out */ }
    if (!user) { sendJson(res, 401, { error: "account_required", detail: "signed_out" }); return false; }
    const limit = limits()[kind];
    let n;
    try { n = await bump(user.id, kind, limit, fetchImpl); }
    catch { sendJson(res, 503, { error: "Couldn't check today's usage. Try again in a minute." }); return false; }
    if (n < 0) {
      sendJson(res, 429, { error: "daily_limit", limit, message: `You've reached today's limit of ${limit} ${KIND_NAME[kind]}. It resets at midnight (Arizona time).` });
      return false;
    }
    res.setHeader("X-Usage-Left", String(Math.max(0, limit - n)));
    return true;
  }

  if (!pass && !accountsOn()) return true;
  sendJson(res, 401, { error: "account_required" });
  return false;
}

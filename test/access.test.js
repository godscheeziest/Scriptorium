import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { requireAccess, limits } from "../lib/access.js";
import { adsConfig } from "../lib/ads.js";

function fakeRes() {
  return { statusCode: 200, headers: {}, body: null,
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(b) { this.body = b ? JSON.parse(b) : null; } };
}
const req = (headers = {}) => ({ headers });

// A pretend Supabase: two valid tokens, and a usage counter that enforces the limit like bump_usage does.
function fakeSupabase() {
  const counts = new Map();
  const users = { "tok_aaaaaaaaaaaaaaaaaaaaaaaa": "u1", "tok_bbbbbbbbbbbbbbbbbbbbbbbb": "u2" };
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    calls.push(url);
    if (url.endsWith("/auth/v1/user")) {
      const t = opts.headers.Authorization.replace("Bearer ", "");
      return users[t] ? new Response(JSON.stringify({ id: users[t] }), { status: 200 }) : new Response("{}", { status: 401 });
    }
    if (url.endsWith("/rest/v1/rpc/bump_usage")) {
      const { p_user, p_kind, p_limit } = JSON.parse(opts.body);
      const k = p_user + p_kind, n = counts.get(k) || 0;
      if (n >= p_limit) return new Response("-1", { status: 200 });
      counts.set(k, n + 1);
      return new Response(String(n + 1), { status: 200 });
    }
    return new Response("{}", { status: 404 });
  };
  return { fetchImpl, calls };
}

beforeEach(() => {
  delete process.env.APP_PASSCODE; delete process.env.SUPABASE_SECRET_KEY;
  delete process.env.LIMIT_QUESTIONS; delete process.env.ADSENSE_CLIENT; delete process.env.SUPPORT_URL;
});

test("nothing configured (local preview): open", async () => {
  const res = fakeRes();
  assert.equal(await requireAccess(req(), res, "nlt"), true);
});

test("staff passcode passes without counting", async () => {
  process.env.APP_PASSCODE = "zion"; process.env.SUPABASE_SECRET_KEY = "sb_secret_x";
  const sb = fakeSupabase(), res = fakeRes();
  assert.equal(await requireAccess(req({ "x-app-passcode": "zion" }), res, "questions", sb.fetchImpl), true);
  assert.equal(sb.calls.length, 0);
});

test("no passcode and no sign-in: account required", async () => {
  process.env.APP_PASSCODE = "zion"; process.env.SUPABASE_SECRET_KEY = "sb_secret_x";
  const res = fakeRes();
  assert.equal(await requireAccess(req({ "x-app-passcode": "wrong" }), res, "nlt", fakeSupabase().fetchImpl), false);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error, "account_required");
});

test("signed in: allowed until the daily limit, then 429", async () => {
  process.env.SUPABASE_SECRET_KEY = "sb_secret_x"; process.env.LIMIT_QUESTIONS = "2";
  const sb = fakeSupabase();
  const r = () => req({ authorization: "Bearer tok_aaaaaaaaaaaaaaaaaaaaaaaa" });
  let res = fakeRes(); assert.equal(await requireAccess(r(), res, "questions", sb.fetchImpl), true); assert.equal(res.headers["x-usage-left"], "1");
  res = fakeRes(); assert.equal(await requireAccess(r(), res, "questions", sb.fetchImpl), true);
  res = fakeRes(); assert.equal(await requireAccess(r(), res, "questions", sb.fetchImpl), false);
  assert.equal(res.statusCode, 429); assert.equal(res.body.error, "daily_limit"); assert.equal(res.body.limit, 2);
  // a different person still has their own allowance
  res = fakeRes(); assert.equal(await requireAccess(req({ authorization: "Bearer tok_bbbbbbbbbbbbbbbbbbbbbbbb" }), res, "questions", sb.fetchImpl), true);
});

test("expired or fake sign-in is refused", async () => {
  process.env.SUPABASE_SECRET_KEY = "sb_secret_x";
  const res = fakeRes();
  assert.equal(await requireAccess(req({ authorization: "Bearer tok_zzzzzzzzzzzzzzzzzzzzzzzz" }), res, "nlt", fakeSupabase().fetchImpl), false);
  assert.equal(res.statusCode, 401); assert.equal(res.body.detail, "signed_out");
});

test("default limits", () => {
  assert.deepEqual(limits(), { questions: 10, deeper: 30, nlt: 150, esv: 150 });
});

test("ads stay off unless a valid AdSense ID is set", () => {
  assert.equal(adsConfig().client, "");
  process.env.ADSENSE_CLIENT = "<script>"; assert.equal(adsConfig().client, "");
  process.env.ADSENSE_CLIENT = "ca-pub-1234567890123456"; assert.equal(adsConfig().client, "ca-pub-1234567890123456");
  process.env.SUPPORT_URL = "javascript:alert(1)"; assert.equal(adsConfig().support, "");
  process.env.SUPPORT_URL = "https://buymeacoffee.com/scriptorium"; assert.equal(adsConfig().support, "https://buymeacoffee.com/scriptorium");
});

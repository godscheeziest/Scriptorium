// Ads and the support link are off until you add these in Vercel → Settings → Environment Variables:
//   ADSENSE_CLIENT     your AdSense publisher ID, like ca-pub-1234567890123456
//   ADSENSE_SLOT_HOME  ad unit ID for the website's home page (optional)
//   ADSENSE_SLOT_APP   ad unit ID for the quiet spot in the app's study panel (optional)
//   SUPPORT_URL        a donation page (Buy Me a Coffee, Stripe, PayPal…) shown as "Support Scriptorium"
const ok = (v, re) => (re.test(String(v || "").trim()) ? String(v).trim() : "");

export function adsConfig() {
  const client = ok(process.env.ADSENSE_CLIENT, /^ca-pub-\d{10,20}$/);
  return {
    client,
    slotHome: client ? ok(process.env.ADSENSE_SLOT_HOME, /^\d{5,20}$/) : "",
    slotApp: client ? ok(process.env.ADSENSE_SLOT_APP, /^\d{5,20}$/) : "",
    support: ok(process.env.SUPPORT_URL, /^https:\/\/[^\s"'<>]{4,300}$/),
  };
}

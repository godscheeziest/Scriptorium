# Scriptorium

A Bible study and sermon-notes app: read and compare translations, look up cross-references and Strong's Hebrew/Greek, search a concordance, take sermon notes that link to each other, and turn those notes into small-group discussion questions.

## What's inside

| Part | Where | Notes |
|---|---|---|
| App (one page) | `index.html` | Plain HTML/JS, no build step |
| Built-in Bibles | `data/BSB.json`, `KJV.json`, `ASV.json`, `YLT.json`, `BBE.json`, `GNV.json` | Public domain, bundled |
| Cross-references | `data/xref.json` | OpenBible.info, CC-BY |
| Word-by-word tagging | `data/tags/<book>.json` | BSB with a Strong's number on each word (public domain, from BSB-publishing/bsb2usfm). Exact word study and Strong's searches. Loaded one book at a time |
| Commentaries | loaded live from `bible.helloao.org` | Matthew Henry, Jamieson-Fausset-Brown, Gill, Clarke, Calvin, Keil & Delitzsch, Barnes (public domain) and Tyndale Open Study Notes (CC BY-SA 4.0), via AO Lab's Free Use Bible API, one chapter at a time |
| Dictionary & topics | `data/dict/` | Easton's Bible Dictionary (public domain, CCEL text via neuu-org/bible-dictionary-dataset) and Nave's Topical Bible (public domain; BibleData by Brady Stephenson, CC BY 4.0), split by letter, plus a verse-to-topics lookup per book |
| People | `data/people/` | BibleData by Brady Stephenson (CC BY 4.0): people, family relationships, verses per person and per verse |
| Places and maps | `data/places/` | OpenBible.info Bible Geocoding Data (CC BY 4.0): places, best-supported coordinates with confidence, verses. Maps use Leaflet (from cdnjs) and OpenStreetMap tiles |
| Full lexicons | `data/lex/` | Abbott-Smith Manual Greek Lexicon (public domain, biblicalhumanities/Abbott-Smith) and Brown-Driver-Briggs (public domain text, Open Scriptures HebrewLexicon CC BY 4.0), keyed by Strong's number, 400 entries per file |
| Original text | `data/orig/<book>.json` | Hebrew: WLC (public domain) with Open Scriptures Hebrew Bible lemmas and morphology (CC BY 4.0). Greek: SBLGNT (© 2010 SBL and Logos Bible Software, CC BY 4.0) with MorphGNT morphology (CC BY-SA). English glosses matched from the BSB interlinear; verses aligned to English numbering |
| Strong's lexicon | `data/lexicon.json` | Strong's dictionaries (public domain); digital edition © Open Scriptures, CC BY-SA, so this file is shared under CC BY-SA too |
| ESV and NLT | `api/bible.js`, `lib/licensed.js` | Fetched live from Crossway and Tyndale. Each person can add their own free key in **Settings** (kept on their device, sent per request, never stored on the server); the site's own `ESV_API_KEY` / `NLT_API_KEY` in Vercel are an optional default for everyone. People using their own key don't need `APP_PASSCODE`. |
| Discussion questions | `api/questions.js` | Calls Claude with your Anthropic key and streams questions back |
| Website | `index.html`, `privacy.html`, `terms.html`, `site.css` | The public home page at `/`, with privacy and terms pages. The app itself is `app.html`, served at `/app`. Old links (`/#read`, `/#share=…`) and Home Screen installs go straight into the app. |
| Free accounts and limits | `lib/access.js`, `supabase/usage.sql` | NLT, ESV and Claude questions through the site's keys need a free account (or the staff passcode). Each account gets a daily limit. |
| Ads and support link | `lib/ads.js`, `api/ads-txt.js` | Off until you set the AdSense and support variables below. |

Notes are saved in the browser you write them in. Use **Back up notes** regularly, and **Restore from backup** to move them to another device.

**Keeping it simple.** By default the verse panel shows just the verse, Add to note, Copy and a commentary; the rest (cross-references, other versions, word study, original Hebrew/Greek, people/places/topics) sits under **Go deeper**. In **Settings** (tap your name) people can switch **Study tools** to *Full* to open everything, and choose **Appearance**: Automatic, Light or Dark. Backup, restore, sync, translation keys, the tour and About & sources also live in Settings.

**Daily reading plans.** Under **More → Daily reading plan**: the Bible in a year (an Old Testament passage plus one from the New Testament, Psalms or Proverbs each day), the New Testament in 90 days, the Gospels in 30 days, and Psalms and Proverbs in a month. The days are built from the BSB text so each day has about the same amount of reading, without splitting chapters. Today's reading shows at the top of the Read tab. Progress is kept in the profile, included in backups, and synced as a hidden `_plan` row in the `notes` table.

Other features: a formatting toolbar for notes, selecting several verses at once to add to a note, a verse panel with previous/next and passage look-up, answer boxes under each discussion question, and **Share / Export** to save a note as Word (.docx) or PDF.

## Sync across devices (optional)

People can create a sync account with a username and password (no email) to keep the same notes on their phone, iPad and computer. Usernames are stored as `<username>@users.scriptorium.app` sign-in addresses, which are never emailed. This uses a Supabase project (`scriptorium`, in the Team Cheezy organization):

- Table `public.notes`: one row per note per person, with row-level security so each person can only read and change their own rows. Deleted notes are kept as small "deleted" markers so deletions sync too.
- The page uses Supabase's publishable key, which is safe to include in the page; the database's security rules do the protecting.
- The Supabase browser library is bundled in `vendor/` (MIT licence).

Sync accounts are created by the site's server (`api/sync-account.js`) through Supabase's admin API, so no email is ever sent, whatever Supabase's email settings are. This needs `SUPABASE_SECRET_KEY` (Supabase → Project Settings → API Keys → Secret keys) in Vercel's Environment Variables. Forgotten passwords: the owner can set a new one for a user in **Authentication → Users**.

## Free accounts and daily limits

Anyone can use the six built-in Bibles, study tools and notes with no account. The parts that cost money to run (NLT or ESV through the site's keys, and Claude's discussion questions) need one of:

- **A free account** (the same username-and-password sync account). Each account gets a daily limit, reset at midnight Arizona time. Change the limits with these Vercel variables: `LIMIT_QUESTIONS` (default 10 question sets), `LIMIT_DEEPER` (30 "Go deeper" follow-ups), `LIMIT_NLT` (150 NLT chapters or verses), `LIMIT_ESV` (150).
- **The staff passcode** (`APP_PASSCODE`): no limits, not counted. Good for your church staff.
- **Their own NLT or ESV key** in Settings: no account or passcode needed for that version.

Daily counts are kept in the `usage` table in Supabase (`supabase/usage.sql`, already applied). Only the server can read or write it. Accounts need `SUPABASE_SECRET_KEY` in Vercel.

## Ads and support (optional)

Nothing shows until you add these in Vercel and redeploy:

- `ADSENSE_CLIENT`: your AdSense publisher ID (`ca-pub-…`). This also turns on `/ads.txt`, which AdSense checks.
- `ADSENSE_SLOT_HOME`: an ad unit for the home page, below the features.
- `ADSENSE_SLOT_APP`: an ad unit at the bottom of the app's study panel. It never appears inside the Bible text or notes.
- `SUPPORT_URL`: a donation page. Adds a "Support Scriptorium" button to the home page and Settings.
- `CONTACT_EMAIL`: shown on the privacy and terms pages.

## Install it like an app

Once deployed, open your site's `/app` page and:
- **iPhone/iPad (Safari):** tap Share, then **Add to Home Screen**.
- **Android (Chrome):** tap the ⋮ menu, then **Install app** or **Add to Home screen**.
- **Computer (Chrome or Edge):** click the install icon in the address bar.

It opens in its own window with the Scriptorium icon.

## Set up (about 15 minutes)

### 1. Get the API keys

All three are free to start. Only use them for non-commercial purposes.

- **ESV**: create an account and an application at <https://api.esv.org/>. Copy the token.
- **NLT**: request a key at <https://api.nlt.to/>.
- **Claude**: create a key at <https://console.anthropic.com/> and add a small amount of credit. Each set of questions costs a few cents.

### 2. Deploy to Vercel

1. Sign in at <https://vercel.com> with your GitHub account.
2. **Add New → Project**, and import this repository. Leave the framework preset as **Other**. No build command is needed.
3. Before deploying, open **Environment Variables** and add:
   - `ESV_API_KEY`
   - `NLT_API_KEY`
   - `ANTHROPIC_API_KEY`
   - `SUPABASE_SECRET_KEY` (for free accounts, sync and daily limits)
   - `APP_PASSCODE` (optional: a staff passcode that skips accounts and limits)
4. Deploy. If you change a variable later, redeploy so it takes effect.

Any version whose key is missing simply doesn't appear in the menus. Without a Claude key, questions come from built-in templates.

### 3. Run it on your own computer (optional)

```bash
cp .env.example .env    # then fill in your keys
npm install
npm run dev             # http://localhost:3000
npm test                # parser tests
```

## Licensing rules this app follows

- **ESV (Crossway)**: free for non-commercial use. No more than 500 verses can be stored. The app keeps at most 500 ESV verses in memory and never saves them, so the API routes send `Cache-Control: no-store`. The copyright notice appears wherever ESV text is shown. Any commercial use, or putting it in an app store, needs a license from Crossway.
- **NLT (Tyndale)**: free key for non-commercial use, with daily limits. The copyright notice appears wherever NLT text is shown.
- **Sermon notes keep the verse text you add to them.** That's ordinary quotation, but keep each note well under 500 verses.
- If you ever charge for the app or publish it in an app store, contact Crossway and Tyndale for licenses first.

## Troubleshooting

- **"ESV/NLT is not set up yet"**: the key's environment variable is missing. Add it and redeploy.
- **NLT text looks wrong or empty**: open `/api/bible?v=NLT&b=42&c=3&raw=1` on your site (with the passcode header if you set one). It returns the raw response from Tyndale so the parser in `lib/licensed.js` can be adjusted.
- **Questions fall back to the built-in set**: check `ANTHROPIC_API_KEY` and that the account has credit. The model is `claude-opus-5-5` at low effort. Set `CLAUDE_EFFORT=medium` for deeper questions that take longer to start.

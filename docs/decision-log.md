# MyTournament.PB — Decision Log

Running daily record of what happened, what was decided, and what's next.
Format: newest entry at the top.

---

## Dec 6, 2026 (Sun) — files organized

**What happened:**
- Tidied the repo. Root now holds only the live site, `README.md`, the agent guides
  (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`) and the design briefs (`DESIGN.md`,
  `PRODUCT.md`).
- `WORKFLOWS.md`, `decision-log.md` and `APPLICATION_READINESS.md` moved into `docs/`.
- Tournament import CSVs and sheet-correction notes moved from `posts/` to
  `data/sheet-imports/`. New scans save there too.
- The retired Instagram carousels moved from `posts/` to `archive/social-posts/`.
- Deleted (still in git history): `pipeline/`, its GitHub Action `ingest.yml`,
  `data/ai-notes.json`, `docs/skills-archive-2026-08-24/` and `START-HERE.md`. The
  file map now lives in `AGENTS.md` section 9 and the README.

---

## Dec 5, 2026 (Sat) — content launch

**What happened:**
- 12 videos ready: launch film in 3 cuts + 9 explainer reels (01–09). Plan written up
  in `docs/content-ops.md`.
- Built the **Admin PB Studio**, a private ops page: Today (one job at a time with
  upload steps), This week, Pipeline board, Videos, Sunday batch, Tournaments, Setup.
  First as a claude.ai page, then moved to Mike's Mac (localhost:8765) because the
  Claude subscription ends; private repo `nainaii1/admin-pb-studio`.

**Decisions:**
- Instagram is home; Facebook via Share to Facebook; every video also goes to YouTube
  as a Short; TikTok gets the explainers (AI-content label on); XHS only as a later
  test with Chinese captions.
- 10-day run from 5 Dec: launch cut 1 on Day 1, then one explainer a day; cut 2 as a
  Trial Reel + YouTube on Day 3; cut 3 on YouTube on Day 5.
- Weekly rhythm: Sunday batch (~45 min) to review and schedule; Monday scan +
  kitchen Story; Thursday deadline check. Numbers logged by hand, never estimated.

**Still pending:**
- [ ] Create the YouTube channel (steps in `docs/content-ops.md`).
- [ ] Pick and script the next explainers before Day 10.

---

## Jun 19, 2026 (Fri) — Day 50

**What happened:**
- **Doc-sync session** — reviewed every md/file/folder and brought the status docs back in line with reality (master context, roadmap, this log).
- **Publishing gap confirmed:** nothing went live between Post 10 (May 30) and today. The whole June carousel pipeline (Oriental Daily News Jun 13, AmBank, Picklefy) **lapsed and was never posted** — now abandoned. Post 10 is still the latest published.
- **Post 11 reassigned to a July drop:** brief built → `posts/2026-07_post-11_app-asia-penang/brief.md`. "July's Already Loading" · 7-slide carousel · **THE PICK = Leapmotor APP Asia Penang Open** (Jul 22–26, RM137.9K, reg closes 15 Jul) + a "Last Call This Week" Closing Soon companion. Ready for Claude Design.
- **Sportssync blocked the founder again** (logged to `project-sportssync-blocking` memory) — scan still overdue since ~May 30; use the `tournament-scraper` subagent, not manual browsing.
- **Numbers update:** Instagram followers **112 → 173**. Last 30d reach: ~12K views · 151 interactions · 3,050 accounts reached · Stories 7.6K · Posts 4.3K · 712 profile visits · 105 bio-link taps.

**Done since Jun 4:**
- ✅ Sheet — new tournaments added (MTPB-0067 Starz KL, MTPB-0068 Selangor Grand Slam, MTPB-0069 BRAGG).
- ✅ Sheet — fixes done (duplicate MTPB-0064 → MTPB-0070, "Intermdiate" typo fixed, BRAGG date verified).

**Decisions / direction:**
- **Build automation agents** for the recurring manual workflows (scan, sheet hygiene, editorial, deadlines) instead of doing them by hand — logged as a new Automation Roadmap section. Dogfood the existing skills/subagents on the overdue scan + Post 11 next.

**Still pending:**
- [ ] Run the overdue tournament scan (via `tournament-scraper` subagent).
- [ ] Send Post 11 brief to Claude Design → build carousel + companion.
- [ ] Partner Board go-live — Google Form + `PARTNERS_FORM_URL` in `app.js` + merge PR #5.

---

## Jun 4, 2026 (Thu) — Day 35

**What happened:**
- **Partner Matching Board shipped** ✅ — `Partners` tab live on mytournamentpb.com
  - DUPR-first cards · "Your DUPR" compatibility highlight · filters (DUPR band · event type · search) · auto-expiry
  - Contact via Reclub username only — private contact never reaches the web
  - Pending founder action: create Google Form + replace `PARTNERS_FORM_URL` placeholder in `app.js`
  - Setup guide: `docs/partner-board-setup.md`
- **Calendar legibility overhaul** shipped alongside:
  - Neutral weekend shading, brighter Sportssync navy `#2F6FA8`, closing-soon amber ring + reg-closed grey on calendar bars, THE PICK row accent, two-group legend
  - Landing polish: `RM` prefix on entry/prize, intermediate skill dot recolored teal so amber stays urgency-only
- **ThePickleBase decision made:** minimum maintenance only. Not texting Ian. If they want to collaborate, they initiate. Focus back on own brand + real income (crypto). Site dev resumed independently.
- **PR #5 opened:** `feat/partner-matching-board` — partner board + calendar legibility + docs update

**Pending from May 30 (still to do):**
- [ ] Create Google Form for Partner Board + replace `PARTNERS_FORM_URL` in `app.js`
- [ ] Add 3 new tournaments to sheet: MTPB-0067 Starz KL, MTPB-0068 Selangor Grand Slam, MTPB-0069 BRAGG
- [ ] Fix duplicate MTPB-0064 — rename Pickle Nova → MTPB-0070
- [ ] Fix MTPB-0030 skill level typo: "Intermdiate" → "Intermediate"
- [ ] Verify BRAGG tournament date (Aug 8 vs Sep 6 conflict in source)

**Next content:**
- [ ] Post 11: Oriental Daily News Open — Fri Jun 13 · RM120K+ · THE PICK · reg closes Jun 10

---

## May 30, 2026 (Sat) — Day 30

**What happened:**
- **Post 10 published** ✅ — Alliance Bank Malaysia Open · Reel format · Instagram
  - IG: https://www.instagram.com/p/DY9NloLzjrp/
  - Format: **Reel** (first reel for the brand — new format unlocked)
  - Subject: MTPB-0029 — Alliance Bank Malaysia Open · Jun 5–7 · RM129.5K · THE PICK
  - Timing: posted May 30, 2 days before reg closes Jun 1. Smart window — drives registrations.
- **Weekly scan completed** (Sportssync via browser + Baseline browser + SWP blocked/login wall)
  - 3 new tournaments found: MTPB-0067 Starz KL (Jul 4), MTPB-0068 Selangor Grand Slam (Jul 18), MTPB-0069 BRAGG Challenge (Aug 8)
  - BRAGG date conflict flagged: header Aug 8 vs schedule Sep 6 — verify before publishing
  - Leapmotor title sponsor confirmed for MTPB-0052 APP Penang Open
  - 1 Utama dates confirmed: May 30–Jun 7 correct
- **Editorial data clean** — Pick Priority + Editorial Angle assigned to all 22 June tournaments
  - Standardised scale: THE PICK / STRONG PICK / WORTH KNOWING / LOW PRIORITY
  - 3× THE PICK: Alliance Bank, Oriental Daily News, AmBank
  - Viral post ideas surfaced: "Your prize is a holiday" (Oriental), June prize pool map, 3 charities carousel, 70+ Golden Master reel

**Next actions:**
- [ ] Add 3 new tournaments (MTPB-0067/0068/0069) to Google Sheet
- [ ] Fix duplicate MTPB-0064 — rename Pickle Nova → MTPB-0070
- [ ] Fix MTPB-0030 skill level typo: "Intermdiate" → "Intermediate"
- [ ] Verify BRAGG date (Aug 8 vs Sep 6)
- [ ] Alliance Bank reg closes **Jun 1** — post Closing Soon Story today or Sun May 31
- [ ] PB Wrapped — Sun Jun 1
- [ ] Post 11: Oriental Daily News Open — Fri Jun 13 (reg closes Jun 10)

---

## May 28, 2026 (Thu) — Day 28

**What happened:**
- **ThePickleBase meeting** — met Ian (founder) and Grace (marketing) in person. Originally framed as a MyTournament.PB × ThePickleBase data collab. Turned into something bigger.
- **Ian's background:** ex-Zalora product (OG team). Builds the whole ThePickleBase platform himself using Claude Code + code review tools. Solo. Systems/ecosystem thinker.
- **What ThePickleBase actually is:** Not a media site — a full pickleball ecosystem in build. News, coach directory + bookings + payments, courts directory, tournament directory (next 2 months), DUPR API integration, video editing, watermarking, future ecommerce, future app.
- **Tech stack confirmed:** Next.js + Vercel, headless CMS, separate `courts.thepicklebase.com` subdomain for courts directory.
- **The pivot:** Ian didn't ask about my tournament data. He saw the builder energy and invited me to potentially contribute to the **tournament directory module**. Mentioned setting up Git branching so we can work alongside each other. He'll guide me through the build.
- **Conversation ended open** — Ian gave his contact, asked me to think about it and reach out.
- **My read:** He needs builders, not data. I'm not begging for a role — I'm testing whether I can become useful in a real product ecosystem.

**Decisions made:**
- Text Ian tonight (8–10pm window) — short, enthusiastic, "I'm in", ask for branching setup + first task
- 1–2 week exploration sprint, focused on tournament directory product work (player journey, organiser flow, data fields, MVP scope, QA)
- Position myself as **"product operator for tournament discovery and player utility"** — NOT a part-time developer
- Keep MyTournament.PB running in parallel during the trial (don't break the IG/website cadence)
- Money conversation deferred to end of week 2

**Meeting notes saved:** `docs/picklebase-meeting-notes.md` — full mindset doc + sprint plan + pay framework + boundaries

**Risks acknowledged:**
- Going 16hr/day will break the Friday drop streak (Post 10 Alliance Bank Jun 6 at risk)
- MyTournament.PB growth pauses at 112
- Must keep the trial sprint bounded — passion is free for 1–2 weeks, ownership needs pay

**Next actions:**
- [ ] **Tonight (May 28, 8–10pm):** Text Ian — "I'm in. Two weeks of full commitment. When can you set me up on branching?"
- [ ] Wait for Ian's reply, schedule scoping call this weekend
- [ ] Keep posting Post 10 (Alliance Bank, Jun 6) — don't drop the streak
- [ ] Sunday Jun 7 self-checkpoint — hours spent, what I shipped, is it clicking
- [ ] End of week 2 (~Jun 11): money conversation with Ian if work is real and recurring

---

## May 27, 2026 (Wed) — Day 27

**What happened:**
- **Post 9 published** ✅ — June 2026 Tournament Calendar · 6 slides · Instagram, Threads, Facebook
  - 22 open tournaments · RM692,403 in prizes · sorted by tournament date
  - THE PICK: Alliance Bank Malaysia Open (Jun 5–7, RM129.5K, Tomaz Pickleball Club)
  - Website launch CTA on Slide 6 — first public announcement of mytournamentpb.com in a post
  - Urgency on cover: ISEIGUR CUP closes 28 May (tomorrow), 1 Utama closes 29 May
- **Sheet corrections made** during session:
  - States filled in for all tournaments (LAC = KV, Lions Cup = JHR, AmBank = KV, Court of Hearts = PNG, Picklefy = KV, DinkFest = JHR)
  - Court of Hearts platform confirmed: Sportssync (not SWP)
  - 1 Utama added to sheet (MTPB-0066) — 2-weekend format, LG Oval, RM39K, closes 29 May, registered via Instagram
- **New June tournaments discovered** vs previous session: Syok Pickle Golden Master, He Rallies Penang, EMPTA, Pickle Vibe Clash, Pickle Collective Sabah, Paddle Power Cup, Pickle Power Superstar
- **Stories posted** today with tags to Tomaz Pickleball Club, ISEIGUR organizer, Alliance Bank, 1 Utama, Baseline, Sportssync
- **4 IG Stories** (urgency, post announcement, THE PICK/Tomaz feature, website reveal)

**Key numbers (updated):**
- Posts: **9 published**
- Followers: 112
- June tracker: 22 open tournaments · RM692,403
- Website: live, now publicly mentioned in Post 9

**Next actions:**
- [ ] **ThePickleBase meeting — Thu May 28, 10am** · PJ or Kuchai · read `docs/picklebase-meeting-prep.md`
- [ ] ISEIGUR CUP — check if reg filled/closed after May 28 deadline (update sheet)
- [ ] 1 Utama — check if reg filled/closed after May 29 deadline (update sheet)
- [ ] PB Wrapped — Sun Jun 1 · May recap + June pipeline tease
- [ ] Post 10: Alliance Bank Malaysia Open — Fri Jun 6
- [ ] Thursday data sweep (May 28) — check new June listings

---

## May 26, 2026 (Mon) — Day 26

**What happened:**
- Followers hit **112** on Instagram 🎯 — up from ~12 on May 19. Significant jump, likely from Post 7 (Worth the Bag?) and Post 8 (Empire Nextgen).
- Major website upgrade shipped to mytournamentpb.com:
  - **Filter drawer** (mobile): bottom sheet slides up from "Filters" button. Month, Location, Skill Level, Sort — all in one panel. Badge shows active filter count.
  - **Sticky sidebar** (desktop ≥1024px): 240px persistent left sidebar, always visible. Filters apply instantly.
  - **Calendar + About views**: sidebar/drawer auto-hides — clean full-width layout.
  - **About tab**: third nav tab with Who We Are, How It Works, and Find Us sections.
- Updated `brand/claude.md` to v1.2 — follower count, post count, website features, content calendar.
- ThePickleBase meeting prep done — created `docs/picklebase-meeting-prep.md` with full script.

**Key numbers to know for May 28 meeting:**
- Followers: 112
- Posts: 8 published
- Tournaments tracked: ~45+ in sheet
- Website: live at mytournamentpb.com with search, filter, calendar, about

**Next actions:**
- [ ] Post 9: Website Launch post (May 27 or after ThePickleBase meeting May 28)
- [ ] ThePickleBase meeting Thu May 28, 10am — read `docs/picklebase-meeting-prep.md`
- [ ] PB Wrapped — Sun Jun 1 (May recap + June pipeline)
- [ ] Post 10: Alliance Bank Malaysia Open — Fri Jun 6

---

## May 23, 2026 (Sat) — Day 23

**What happened:**
- Added favicon to website — SVG Court Mark (32×32, Court Green bg, white lines, amber ball) in `favicon.svg`. Linked in `index.html` with apple-touch-icon fallback. Shows in browser tab on Chrome/Safari/Firefox.
- Added state filter chips to website — auto-builds from live sheet data. Chips appear below month row (All · KL/SGR · Penang · Johor etc). Wired into `init()` and resets on calendar mode switch. Reuses `month-tab` CSS.
- Removed stats strip (stats bar below header) — founder decision: players looking for tournaments don't care about aggregate numbers.
- Removed OG/Twitter meta tags — premature for current audience size.
- All changes committed and pushed to GitHub. Auto-deployed to mytournamentpb.com via Cloudflare Pages.
- Designed Post 7 — "Worth the Bag? Team ROI Edition". 8-slide IG carousel covering 3 team events (Iconic Cup 2026, Putrajaya Team Event 2026, The Dink MiLP @ Wing Hin Sports). ROI analysis: entry fee vs prize payout per player, cross-bracket breakdown for MiLP.
- MiLP key insight: DUPR 16 (7 teams, 80% payout) and 50+ (8 teams, 70% payout) brackets are hidden gems — small field, high payout ratio. Not +1,471% ROI but statistically closest to podium.
- Written MD brief `posts/post7-worth-the-bag.md` for Claude Design. Full 8-slide spec with chart specs, typography, colours, admin notes.
- Post 7 reviewed from Claude Design PDF output — all 8 slides approved. Posting tomorrow afternoon.
- Wrote full social media package: IG caption, Threads, Facebook, 3 Stories plan, song guide (Lagu Raya vibes / hype tracks), marketer checklist.
- Brainstormed website launch timing. Recommendation: Admin Notes stories as soft seed Sun May 25 → proper website launch post Fri May 30 (day after ThePickleBase meeting May 28) → keeps Alliance Bank (Jun 6) as its own Tournament Drop.
- Updated `brand/claude.md` v1.1 — domain, website live status, content calendar, new franchise, ThePickleBase section.
- Created `docs/roadmap.md`.

**Key decisions:**
- "Worth the Bag?" confirmed as a permanent franchise (9th type, not one-off)
- Website launch post = Fri May 30, not post 8 = Jun 6 (separate events)
- PB Wrapped pushed to Sun May 31 or removed — low priority now that site is live

**Next actions:**
- [ ] Post 7 tomorrow afternoon (phone upload, IG first, Threads + FB same day)
- [ ] Stories: tease with Story 1 (poll "masuk or skip?") 1-2 hrs before post
- [ ] Add song to Reel if using music
- [ ] Admin Notes story Sun May 25 — soft-seed website (don't announce, just show it)
- [ ] ThePickleBase meeting prep: numbers, pitch, ask (Thu May 28)
- [ ] Website launch post Fri May 30
- [ ] Update Linktree to include mytournamentpb.com

---

## May 22, 2026 (Fri) — Day 22

**What happened:**
- Post 6 published — Tournament Drop "May + June Panoramic" ✅ Streak 2/3.
- Fixed platform dot colours in website to match actual brand logos: Sportssync = `#2B5873` (teal/slate from logo), Baseline = court-green, SWP = rally-amber.
- Fixed weekend column shading in calendar view — changed from amber tint to neutral deep-court tint `rgba(13,31,26,0.04)`. Amber-on-amber was washing out SWP bars.
- Fixed "Reg closed" button visual — changed from near-transparent grey to court-green at 62% opacity, matching the open "Register" button. Same component, two states.
- Updated calendar legend dots to match new bar colours.
- All fixes committed and pushed to GitHub. Auto-deployed to mytournamentpb.com.

**Key decisions:**
- Domain bought as `mytournamentpb.com` (not `.my`) via Cloudflare. DNS auto-configured. SSL live within minutes.
- Website at mytournamentpb.com fully working with live sheet data.

**Next actions:**
- [ ] Post 7 "Worth the Bag?" — design brief and carousel

---

## May 20, 2026 (Tue) — Day 20

**What happened:**
- Updated sheet ID across all brand files (BrandSpec_v3.md × 1, claude.md × 2) from old ID to `1fBi6Mxz0pY8IFCP9hhLWB_R_i9J7obMEA5YoA6PkpDg`
- Website at nainaii1.github.io already has correct sheet ID in app.js — data loading issue is NOT the sheet ID, likely JavaScript parsing or Google Sheet not published to web
- Live sheet confirmed public and readable via gviz endpoint (40 tournaments, May–Jul)
- Planning Friday post: "Worth It or Not?" targeting Men's Doubles Novice <3.0 audience with ISEIGUR CUP as the pick
- Decision pending: buy mytournamentpb.my domain before May 28 ThePickleBase meeting

**Next actions:**
- [ ] Build "Worth It or Not?" carousel — Men's Doubles <3.0, ISEIGUR CUP as pick (for Thu/Fri posting)
- [ ] Post 6 live on Fri May 22 (IG + Threads + FB + 3 Stories)
- [ ] Closing Soon for EMPTA (closes May 22 — TODAY is last chance to push it)
- [ ] Buy mytournamentpb.my domain + connect Cloudflare Pages
- [ ] Fix website data loading (investigate JS error or publish-to-web setting in Sheet)
- [ ] Prep ThePickleBase meeting May 28 — know your numbers

---

## May 19, 2026 (Mon) — Day 19

**What happened:**
- Organizer from Reclub DM'd requesting their tournament be posted. Created a Story in brand spec format and published on IG Stories, Threads, and Facebook. First organizer-initiated contact.
- ThePickleBase (@thepicklebase) DM'd — said they love what we're building and want to connect on a potential collaboration. They are Southeast Asia's pickleball lifestyle platform (coaching, courts, gear, news, tournaments). Founder also owns BASE Pickleball and Padel court in KL.
- Replied to ThePickleBase, confirmed meeting: **Thursday May 28, 10am, PJ or Kuchai** (their choice of venue).
- Reorganized project folder structure with Claude Code (brand/ data/ posts/ archive/).
- Post 6 slides (7 slides, May+June panoramic drop) confirmed ready for posting.

**Status:**
- Streak: 2/3 (Post 6 goes live Fri May 22 = streak 2/3 if posted → actually this is streak 2)
- Followers: ~12
- Website: live at https://nainaii1.github.io/mytournament-pb/ but data not loading (JS issue)

**Key decisions:**
- Meeting ThePickleBase May 28. Going in as a potential data/content partner, not a competitor.
- Diary file created here to track daily progress going forward.

**Next actions:**
- [ ] Post 6 live on Fri May 22 (IG + Threads + FB + 3 Stories)
- [ ] Post Closing Soon for EMPTA (closes Fri May 22)
- [ ] Fix website data loading issue (tournaments not showing, "Last updated: loading…")
- [ ] Prep for ThePickleBase meeting May 28 — know your numbers, your pitch, your ask

---

<!-- Add new entries above this line, oldest entries stay at the bottom -->

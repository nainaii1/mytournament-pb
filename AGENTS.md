# MyTournament.PB — Agent guide

Instructions for any AI coding agent (Codex, Gemini CLI, or others) working in this
repo. Codex reads this file automatically; `GEMINI.md` imports it for Gemini CLI.
*Written 2 Dec 2026, when work on this project moved off Claude Code.*

---

## 1. What this is, and what it's for now

MyTournament.PB (mytournamentpb.com) is a free calendar of Malaysian pickleball
tournaments. Players normally check several booking platforms to find events. This
site lists them in one place, with dates, fees, prize pools and registration
deadlines, and flags deadlines that are about to close.

**Current purpose: a portfolio project for job interviews.** The owner, Mike, built it
with AI coding tools starting in May 2026. The old Instagram carousels (May–Jul 2026)
are retired and kept in `archive/social-posts/`; ignore their briefs and carousel
specs. Social now runs as short videos (`docs/content-ops.md`, section 6). The work
on this repo is to:

1. **Keep the page working and looking credible** to someone who opens it during an
   interview.
2. **Improve the page** where it makes the project a better showcase.

## 2. Working with the owner

- Mike is a finance professional, **not a software engineer**. Explain what you did in
  one plain-English line. Don't expect him to debug code.
- If a request is vague, ask your questions **all at once in one list** before building.
- **Check it works before saying it's done.** Run the page locally and look at it.
- **Never make up a number** (prize, fee, date, count). Read it from the data or say
  it isn't available.
- Dates in chat: `DD Mon YYYY`. Times: Malaysia time (GMT+8). Currency: RM.

## 3. The live site: how it's deployed

- **Cloudflare Pages serves the GitHub `main` branch of `nainaii1/mytournament-pb`.**
  Anything pushed to `main` goes live within about a minute.
- **The repo is public, and every file in it can be opened on the live domain.** Never
  commit personal documents, bank or ID details, follower or revenue figures that
  haven't been checked, API keys, or `.env` files. Check the diff before every commit.
- **Website changes go branch → pull request → merge.** Never commit straight to `main`.
- `index.html`, `style.css`, `app.js` and `assets/` are the live site. **Don't move or
  rename them**: Cloudflare serves them by path.
- Stack: plain HTML, CSS and JavaScript. **No framework, no npm, no build step.** Keep
  it that way unless Mike agrees otherwise. It's part of the story (simple, cheap, fast).

### Run it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. (Opening `index.html` directly mostly works, but the
Google Fonts and the sheet feed need a network connection.)

## 4. How the page works

```
Google Sheet ("Tournaments" tab, public read)
   └─ gviz CSV feed ──► app.js fetches it on every page load
                          ├─ keeps rows where Status = "Verified" (or legacy "Published")
                          ├─ splits events into Closing this week / Coming up /
                          │  Recently played (finished; newest 6, or all when a month
                          │  or search filter is on)
                          └─ renders the "Centre Court" page: list view (kitchen /
                             service courts / behind the baseline), calendar ("The
                             season", upcoming only), About, filters (month, state,
                             level, search, sort)
```

- Feed URL:
  `https://docs.google.com/spreadsheets/d/1fBi6Mxz0pY8IFCP9hhLWB_R_i9J7obMEA5YoA6PkpDg/gviz/tq?tqx=out:csv&sheet=Tournaments`
- **The Google Sheet is the source of truth and the only database.** There is no backend.
- The sheet's first header cell is merged with the sheet title, so it only *ends in*
  "Status". `app.js` normalizes it (`HEADER_ALIASES`). Don't "fix" this in code by
  assuming a clean header.
- "Today" is Malaysia time (`todayMYT()`, UTC+8).
- Every view, filter and layout is in the URL, so links can be shared:
  `/?state=penang`, `/?view=calendar&level=novice`, `/?month=2027-01&layout=list`,
  `/?id=MTPB-0193` (one event). Params: `view` (calendar|about), `state` (slug),
  `month` (YYYY-MM), `level` (novice,intermediate,advanced,open), `sort`
  (deadline|prize), `q`, `layout` (list). Old `#/calendar` links still work.

### Fields that render as pills: keep them short

| Column | Rendered by | Rule |
|---|---|---|
| `Entry Fee (RM) per team` | `withRM()` | Short token with a unit: `RM200/team`, `RM45/player`, `RM230–RM300/team`, `TBC` |
| `Skill Level` | `parseSkillLevel()` | Level tokens only: `Novice <3`, `Intermediate <3.5`, `Advanced <4.0`, `Open`, `Unranked`, `Combined {N}`. A stray number > 4.5 renders as "combined N". |
| `Event Type` | `renderBox()` | Splits on `,` **and** `/`. Comma-separated full names: `Men's Doubles, Women's Doubles, Mixed Doubles`. Never `Men's/Women's/Mixed Doubles`. |
| `Age Group` | `renderBox()` | `35+`, `50+`, `U18`, `U8–U18` |

Long text belongs in `Format Note`, `Player Note`, `Prize Pool Note` or `Notes`.

## 5. Data rules (if you touch tournament data)

- **Never write to the Google Sheet.** Put new or changed rows in a CSV at
  `data/sheet-imports/new-tournaments-YYYY-MM-DD.csv` in the sheet's column order. Mike imports it:
  File → Import → Upload → *Append to current sheet*, with **"Convert text to numbers,
  dates and formulas" left ticked.** (If it's unticked, dates are stored as text, the
  feed returns them blank, and the site drops the events. Older notes in
  `.claude/skills/` say "untick". That is wrong.)
- After any import, re-fetch the feed (not just the sheet) and check no dates are blank.
- Dates in the sheet: `DD-Mon-YYYY` (`1-Jul-2026`), never ISO.
- `ID` = `MTPB-XXXX`, one higher than the current highest. Never reuse an ID.
- `State` = state name, never a city. `Klang Valley` = KL + Selangor.
- Money columns: plain numbers with comma thousands (`18,600`), no currency symbol.
- **Read each tournament's own page before writing its row.** Never copy data from a
  list page or an aggregator (ThePickleBase is a cross-check, never a source). Only mark
  `Status = Verified` if the source page was actually read.
- Sanity checks: End Date − Start Date > 4 days is almost always a platform typo (it
  wrecks the calendar bar). Reg Deadline must not be after Start Date.
- Sources: **Sportssync** `https://www.sportssync.asia/tournament/{id}` (the `.net`
  domain is dead; link the info page, never `register_tournament_simplified`).
  **Baseline** `https://my.baseline.live/tournaments/{uuid}` (blocks plain fetchers;
  needs a real browser). **Sports We Play** stopped being scanned on 24 Aug 2026.
- Columns, in order (27): Status · ID · Tournament Name · Organizer · Title Sponsor ·
  Start Date · End Date · Reg Deadline · State · Venue · Entry Fee (RM) per team ·
  Prize Pool (RM) · Cash Prize (RM) · Merch Value (RM) · Prize Pool Note · Skill Level ·
  Event Type · Age Group · Pick Priority · Editorial Angle · Format Note · Player Note ·
  Source Platform · Registration URL · Date Added · Last Checked · Notes
- Full data contract, with the bug behind each rule:
  `.claude/skills/tournament-ops/REFERENCE.md` (exists on Mike's machine only; that
  folder is gitignored).

## 6. Where things stand (checked 2 Dec 2026)

**Few upcoming events.** The live feed has 33 verified events and only **1** is still
upcoming (MTPB-0180, ends 13 Dec 2026).

- **Done (2 Dec 2026):** the page no longer goes blank. Finished events move to a
  "Recently played" section, and an empty upcoming list shows a plain message instead
  of an empty section. The card grid was also fixed so the Share button and long fee
  text no longer spill out of cards.
- **Still to do (data):** `data/sheet-imports/new-tournaments-2026-11-05.csv` (from a 5 Nov scan,
  merged 2 Dec) has 18 rows, 8 of them still upcoming (5 Dec 2026 – 17 Jan 2027). They
  came from the ThePickleBase aggregator, so check each against its Sportssync page,
  set `Status` to `Verified`, and hand Mike a corrected CSV to import. Or run a fresh
  scan for Dec 2026 – Mar 2027. Seven corrections to existing rows are in
  `data/sheet-imports/sheet-corrections-2026-11-05.md`.

**Social content (5 Dec 2026)**

- 12 videos are finished: 3 launch cuts of the website film and 9 explainer reels.
  The plan (platforms, 10-day posting run starting 5 Dec, weekly Sunday batch) is in
  `docs/content-ops.md`. Mike runs it from the Admin PB Studio, a private local page
  in the private repo `nainaii1/admin-pb-studio` (open with its launcher; served at
  http://localhost:8765). Don't copy the studio or its videos into this public repo.
- Only 9 explainers exist, so the run ends on Day 10. The next scripts need picking
  from the studio's Pipeline ideas.

**Other open items**

- PRs #11, #12 (contact email is now hello@mytournamentpb.com) and #13 were merged on
  2 Dec 2026. **#5** Partner Matching Board is still open: it conflicts with later
  changes to `app.js`, and its form link is a placeholder because the Google Form and
  `Partners` sheet tab were never created (`docs/partner-board-setup.md`). Rebuild it
  or close it. Don't merge it as it stands.
- `MTPB-0140` (Regal Rally) has a full sentence in `Entry Fee`. Shorten it in the
  sheet to `RM300–RM1,200/team` and move the detail to `Format Note`.
- Sheet issue: Data Validation on `Age Group` and `Reg Deadline` wipes values like
  `35+` and `Closed` on import. Mike has to fix this in Google Sheets (Data → Data
  validation).
- Rows left out on purpose (in `data/sheet-imports/new-tournaments-2026-10-09.csv`): MTPB-0145 and
  0146 (no date announced), 0154 and 0179 (overseas, prizes not in RM), 0168 (no state).

## 7. Ideas for improving the page (portfolio value)

Suggestions only. Check with Mike before starting any of these.

1. Keep the data fresh (section 6). A calendar with real upcoming events is the best
   demo.
2. A short "How this was built" section in the About tab: Google Sheet as the
   database, no backend, monthly running cost (**ask Mike for the real figure; don't
   guess**), verification rules, built by a non-engineer with AI agents.
3. Phase 1 from `docs/roadmap.md`: better skill/category filtering.
4. Phase 2: map view (Leaflet.js, no build step needed).
5. Accessibility and Lighthouse pass (contrast, focus states, alt text, load speed).

## 8. Brand and design

- **The site's look is "Centre Court" (Dec 2026): the page is a pickleball court.**
  Tokens, components, motion and sound rules are in `DESIGN.md`; read it before any
  visual change. Brand Court Green `#1A6B4A` is the playing surface, Rally Amber
  `#F0A500` is the ball, the kitchen line and the Register button.
- Font: **Archivo** everywhere (expanded black for headlines and scoreboard digits).
  Sora and DM Sans are retired. Brand Spec v4.0 in `brand/brand-guidelines.md`
  applies Centre Court to social and print as well.
- Logo: the "Court Mark", three stacked lines with an amber ball. Master file
  `brand/assets/court_mark_500.svg`; site copy `assets/logo.svg`.
- Voice: "Admin PB", the group-chat admin who checks every platform so players don't
  have to. Direct, practical, player-first, never organiser marketing copy.
- Public copy must never say "Malaysia's #1", "ESPN of pickleball" or "premier
  destination", and must never promise a specific posting date.
- Full detail: `brand/brand-kit.md`, `brand/brand-guidelines.md`,
  `docs/specs/2026-05-16-mytournament-pb-ui-design.md`.

## 9. File map

| Path | What it is |
|---|---|
| `index.html`, `style.css`, `app.js`, `assets/` | The live site |
| `data/sheet-imports/` | Import CSVs from tournament scans, and sheet-correction notes |
| `docs/content-ops.md` | Social plan: platforms, posting run, weekly routine |
| `docs/roadmap.md`, `docs/decision-log.md` | Direction and history of decisions |
| `docs/WORKFLOWS.md` | Step-by-step recurring jobs (scan, import, content) |
| `docs/project-notes.md` | Data sources, sheet schema, website history |
| `docs/specs/` | UI design spec; PRD v1 (frozen, historical) |
| `archive/social-posts/` | Retired Instagram carousels (May–Jul 2026): slides and briefs |
| `DESIGN.md`, `PRODUCT.md`, `.impeccable/` | Design language and product brief, read by design tools |
| `CLAUDE.md`, `brand/claude.md`, `.claude/` | Claude Code instructions. Read for history; this file replaces them. |
| `docs/APPLICATION_READINESS.md` | Notes from an Oct 2026 startup-program application |

Removed on 6 Dec 2026 (still in git history): `pipeline/` (a Claude API script that
never ran live), its GitHub Action `ingest.yml`, `data/ai-notes.json` and
`START-HERE.md` (this table replaces it).

Gitignored on purpose (private): `docs/rebuild-plan.md`, `*.xlsx`, `.env`,
`admin-pb-hq-workflow.html`. Keep them out of commits.

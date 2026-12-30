# 🔁 WORKFLOWS — MyTournament.PB

Your step-by-step playbook. For each recurring job: when to use it, whether to start a new
session, exactly what to type, which agent runs, and what you get back.
*Last updated: 24 August 2026 — skill references updated to `tournament-ops`*

---

## Tournament data quality

The founder imports approved new rows. Agents use read-only access to the Tournaments
tab. Each scan starts from the complete CSV export, including hidden history.
Keep the 27 existing columns. If added later, append Prize Currency, Reward Type
and Edition ID. The posted price and prize pool are advertisements. Record
the original currency, explicit units, confirmed zeros and any conditions.

### Scan and review

Run from the checkout root with Python 3.10+ and curl. Use a private folder outside
all repositories. Replace the example candidate filename with the scan output.

```sh
python3 scripts/validate_tournaments.py --reports ../operations
python3 scripts/validate_tournaments.py --candidates posts/new-tournaments-YYYY-MM-DD.csv --reports ../operations
```

The second command checks the combined history and candidates in memory. Candidate
reports live under candidates/. Check the exit status and review exceptions.csv.
S flags evidence or freshness, T dates, E duplicates, P prize scope and F fees.
Review imminent deadlines first. Dates are MYT. With day-level verification dates
the two-day trigger is conservative. The 14-day trigger covers all upcoming events.
Review rows stay visible where possible. Unresolved amounts are withheld from the
affected calculations. A failed structural check blocks replacement.

For reviewed Sportssync pages, append public facts only to data/observations.csv
in date order per ID. Use the numeric listing ID, ISO check date, start and
deadline, and the advertised total, cash and non-cash in MYR. Use plain decimal
amounts, a blank for unknown, 0 for explicit zero, unvalued for unpriced goods,
and | between conflicting claims. Use fee amounts as amount/unit[/tier] separated
by |, e.g. 150/player/early|170/player/standard. Keep deposits separate.
The condition column records scope conflicts. Use a common edition ID for related
registrations. The source page is https://sportssync.asia/tournament/{listing}.
Newer Sheet checks supersede older observations. Other platforms use the original
Sheet URL and Last Checked until their evidence formats are validated.

### Corrections and publication

Archive each distinct full export privately by content hash. Review corrections.csv
against the source and preserve earlier observations. The report contains competing
claims and is unsuitable for append. Send Mike existing-ID revisions separately.
For new rows use File → Import → Append to current sheet with conversion ticked.
After Mike confirms the import, refresh on a branch and review the diff.

```sh
python3 scripts/validate_tournaments.py --reports ../operations --write
python3 scripts/validate_tournaments.py --check
python3 scripts/version_site.py  # Commit index.html with the snapshot so returning tabs detect it.
python3 -m unittest discover -s tests
```

Only --write replaces the snapshot, after reconciliation. Use --csv with an archived
full export for offline validation. Each private run appends counts to run-history.jsonl.
Matched corrections count prior date and prize proposals subsequently seen in the
Sheet. Proposed changes, warnings and verified corrections are separate measures.
Keep the reports and source archives private. Check the public projection for sensitive
content before committing. Review the PR with Mike before merging. The read-only CI
job checks for drift on PRs and daily at 09:17 MYT. After deployment it compares
the production JSON to the committed snapshot with --deployed. A drift alert needs
a reviewed refresh. It cannot publish changes itself.

## 1. Scan tournaments

**Goal:** find tournaments on Sportssync / Baseline that aren't in your sheet yet.
**Cadence:** Monday + Thursday (your sweep schedule).

| | |
|---|---|
| **Session** | New session |
| **Type this** | `/tournament-ops`  *(or: "scan for new tournaments")* |
| **Runs** | `tournament-scraper` agent + `tournament-ops` skill (Scan mode) |
| **You get** | A list of NEW tournaments not in your sheet + an importable CSV (`posts/new-tournaments-<date>.csv`) + a manual-check list for anything it couldn't auto-verify |
| **Next step** | Go to workflow 2 to clean + import them |

**Bonus:** `/tournament-ops` -> "which tournaments are closing soon" (Deadlines mode) — a prioritised urgency list. Or "find unknowns" (Unknowns audit) to catch TBCs and data-contract violations.

---

## 2. Organize the Google Sheet (get an XLSX/CSV to paste in)

**Goal:** clean the tracker (fix deadlines, formats, missing fields) and/or turn scan results
into rows you can import.

| | |
|---|---|
| **Session** | Continue from the scan, **or** new session |
| **Type this** | `"sweep my sheet"`  *(or: "audit my tracker", "clean my data")* |
| **Runs** | `sheet-sweeper` agent |
| **You get** | A corrected `.xlsx`/`.csv` + a **changelog** of every edit it made |
| **Next step** | In Google Sheets (in Chrome, not Numbers): click the **Tournaments** tab, then **File -> Import -> Upload**, pick the file, choose **Append to current sheet**, and leave **"Convert text to numbers, dates and formulas" ticked** (unticked = text dates the website can't read). Then request a validated snapshot refresh. |

> WARNING: The agent never touches your live sheet — you stay in control by importing manually.

---

## 3. Draft / brainstorm content

**Goal:** turn tournament info into a post idea, angle, and full caption package.
**This is your most-used workflow.** <- *the example you asked about*

| | |
|---|---|
| **Session** | New session |
| **Type this** | See prompt below |
| **Runs** | `admin-pb-social` agent (knows your voice, franchises, caption structure) |
| **You get** | Post angle + hook + IG caption + Stories plan + Threads + Facebook + hashtags |
| **Next step** | If it's a carousel, take the brief to workflow 4 |

**Copy-paste prompt (brainstorm content from tournament info):**
```
Brainstorm content for this week's drop based on my tournament sheet.
Read the live sheet first. Suggest 2-3 post angles (with franchise + which
tournaments), then draft the full package for the strongest one.
```

**Or target a specific event:**
```
Draft a Tournament Drop for [Tournament Name]. Read the sheet for its details
first. Give me the angle, IG caption, 3 Stories, Threads, and Facebook copy.
```

> ACCURACY RULE: always tell it to **read the sheet first**. Every figure (prize, venue,
> dates) must come from the sheet — not memory, not a web summary. If a fact isn't in the sheet,
> it should flag it as unverified, not guess.

---

## 4. Create the carousel (slide PNGs)

**Goal:** produce the 6-7 slide PNGs (1080x1350) from a drafted brief.

| | |
|---|---|
| **Session** | New session — **in Cowork / claude.ai (Claude Design)**, not Claude Code |
| **Step 1 (here)** | In Claude Code: `admin-pb-social` writes the **carousel brief** (slide-by-slide spec). Save it under `posts/`. |
| **Step 2 (Claude Design)** | Open a Cowork/claude.ai session, **paste `brand/claude.md`**, then paste the brief and say: `"Build these slides as 1080x1350 PNGs per the brand spec."` |
| **You get** | The slide PNGs (Python + Pillow, fonts at `/home/claude/work/fonts/`) |
| **Next step** | **Upload from your phone** (web upload crops the canvas) + post the caption from 3 |

**Why two tools:** Claude Code drafts the words/spec; Claude Design renders the images. Keep the
brief in `posts/` so the design session has everything it needs.

---

## 5. Code / develop the website

**Goal:** add or fix something on mytournamentpb.com.
**Remember:** the root `index.html` / `app.js` / `style.css` **are** the live site.

| | |
|---|---|
| **Session** | New session |
| **Type this** | `"I want to [add/fix X] on the website."` Then ask it to **plan first.** |
| **Runs** | Claude Code directly (uses planning + code-review agents under the hood) |
| **Flow** | 1. It proposes a plan -> you approve. 2. It works on a **branch**. 3. Opens a **PR**. 4. After you're happy, it **merges to `main`** -> Cloudflare auto-deploys. |
| **You get** | A live change at mytournamentpb.com within ~1 min of merge |

**Copy-paste prompt:**
```
I want to add [feature] to the website. Plan it first, show me the plan, then
work on a branch and open a PR. Don't merge until I confirm.
```

> PARTNER BOARD ON HOLD: PR #5 stays open until you create the Google Form and replace
> `PARTNERS_FORM_URL` in `app.js`. Steps: `docs/partner-board-setup.md`.

---

## 6. Brainstorm marketing

**Goal:** growth ideas, campaigns, positioning, what to post to grow followers.

| | |
|---|---|
| **Session** | New session |
| **Type this** | See prompt below |
| **Runs** | Marketing + brainstorming skills |
| **You get** | A sharp back-and-forth + a concrete plan (channels, hooks, cadence, experiments) |

**Copy-paste prompt:**
```
Be my marketing sparring partner. Goal: grow MyTournament.PB from ~112 to 500
IG followers. Read brand/claude.md and docs/roadmap.md first. Challenge my
assumptions, then give me 3 concrete experiments I can run this month.
```

---

## 7. Brainstorm product

**Goal:** new website features, player tools, directions for the brand/product.

| | |
|---|---|
| **Session** | New session |
| **Type this** | See prompt below |
| **Runs** | `product-management:brainstorm` (thinking-partner mode) |
| **You get** | Stress-tested ideas, trade-offs, and a recommended next step (not a yes-man) |

**Copy-paste prompt:**
```
Be my product thinking partner. Read docs/roadmap.md first. I'm considering
[idea]. Pressure-test it: who's it for, is it worth building no-backend, and
what's the simplest version? End with a clear recommendation.
```

> When you decide to build something, hand the conclusion to workflow 5.

---

## Quick reference

| I want to... | Start | Type |
|---|---|---|
| Find new tournaments | New session | `/tournament-ops` -> "scan" |
| Clean my sheet / get import file | New session | `"sweep my sheet"` |
| Check urgent deadlines | New session | `/tournament-ops` -> "check deadlines" |
| Brainstorm / draft a post | New session | `"brainstorm content from my sheet"` |
| Write editorial for sheet rows | New session | `/tournament-ops` -> "draft editorial" |
| Build carousel slides | New (Claude Design) | paste brief -> `"build these slides"` |
| Add/fix website | New session | `"add [X], plan first, branch + PR"` |
| Marketing ideas | New session | `"be my marketing sparring partner..."` |
| Product ideas | New session | `"be my product thinking partner..."` |

---

*Open `START-HERE.md` for the file map · `brand/claude.md` for full context.*
*MyTournament.PB · Every tournament. One place.*

---
name: tournament-ops
description: >
  Use for any MyTournament.PB tournament-data work: "scan for new tournaments",
  "weekly tournament scan", "check Sportssync/Baseline/SWP", "what tournaments did we miss",
  "update the tournament list", "check deadlines", "what's closing this week",
  "flag urgent registrations", "audit the sheet", "find unknowns", "what needs verifying",
  "draft editorial angle", "write player notes", "draft editorial for MTPB-XXXX".
  Scans the three Malaysian pickleball platforms, verifies every row against its own source
  page, enforces the sheet's data contract, and outputs an importable file — never writes
  to the Google Sheet directly.
---

# Tournament Ops

The data engine behind MyTournament.PB. Four jobs, one shared data contract.

**→ Read `REFERENCE.md` (next to this file) before writing a single cell.** It holds the
canonical vocabulary, the platform access playbook, and the field rules. Every rule in it
exists because a specific bug shipped to the live website.

Pick the mode that matches the ask:

| Ask | Mode |
|---|---|
| "scan for tournaments", "what did we miss", "weekly scan" | **A — Scan** |
| "check deadlines", "what's closing this week" | **B — Deadlines** |
| "audit the sheet", "find unknowns", "what needs verifying" | **C — Unknowns audit** |
| "draft editorial", "write player notes" | **D — Editorial** |

Modes A and C pair naturally: a scan that adds rows should end with an unknowns audit.

---

## Always, before any mode

1. **Fetch the live sheet CSV** (URL in `REFERENCE.md` §6). Never work from a saved
   `.xlsx` — exports go stale and row order diverges.
2. **Reconcile the header** against the 27-column schema. If it drifts, follow the live
   sheet and tell the founder.
3. **Note today's date** and the highest `MTPB-XXXX` ID in use.

---

4. Follow the data quality procedure in WORKFLOWS.md. Run the validator on the full
   export with private reports. For every scan, preflight new rows with --candidates
   before delivery. Summarise exceptions, sources checked and any blocked checks.
   Use source observations for reward scope, confirmed zeros, competing deadlines
   and fee tiers. A candidate ID must be new across the full history.
5. Keep revisions outside append files. Agent access to Sheets is read-only.
   Refresh the public snapshot only on a separate branch after an approved import.

## Mode A — Scan

Find upcoming tournaments not yet in the sheet.

### A1. Cover both active platforms
Work through the platform playbook in `REFERENCE.md` §5. Sportssync via Chrome or
WebFetch; **Baseline via a real browser** (fetchers get 403). **SWP is discontinued —
founder decision, 24-Aug-2026 — do not scan it.** Say so plainly in the output ("SWP not
scanned — discontinued") rather than silently omitting it, so the coverage is legible,
but don't spend effort trying to reach it.

### A2. Open every candidate's own info page
This is the golden rule (`REFERENCE.md` §1). A name and a date off a list page is not a
tournament row — it's a `TBC` row that rots in the sheet for a month. Drill in, read the
page, and take: categories, per-category DUPR caps, fee tiers, prize split, reg deadline,
venue, format, age brackets.

If a page genuinely hasn't published something, write `TBC` **and say why** in `Notes`
("fee not published on page as of {date}"), so it reads as a known gap, not a miss.

### A3. Cross-reference against the sheet
Fuzzy-match on name (ignore case, year drift, word order). Treat a matching organiser and date as a review candidate. Anything ambiguous goes in a
**"possible duplicate — verify"** list rather than being added.

Also cross-check the sheet's existing values against what you just read. Moved dates,
changed prize pools, and updated venues surface here — report them as **corrections**,
separate from new finds.

### A4. Write every row to the data contract
Canonical `Event Type` (commas, full names) · `Skill Level` (level tokens only) ·
`Age Group` (`+` on minimum-age brackets) · `Entry Fee` (always carries its unit) ·
Sportssync `Registration URL` = the `/tournament/{id}` **info** page.
Run the §4 sanity checks — especially the End Date span check.

Leave `Pick Priority`, `Editorial Angle`, `Player Note` blank — those are Mode D.

### A5. Output
- **CSV** → `posts/new-tournaments-{YYYY-MM-DD}.csv`, live schema order, `DD-Mon-YYYY`
  dates, `Status` blank, `Date Added` / `Last Checked` = today.
  Founder imports via **File → Import → Append → leave "convert text to numbers/dates" ticked**.
- **Corrections list** — existing rows whose live data has changed.
- **Possible duplicates** — anything ambiguous.
- **Not scanned** — every platform you couldn't reach, with the URL to check manually.

---

## Mode B — Deadlines

Read the live sheet, classify every `Reg Deadline` against today, output a prioritised
action list. Only count rows the site actually renders (`Status = Verified`/`Published`),
but flag `Draft` rows with imminent deadlines separately — they're invisible to players
while the clock runs.

| Condition | Bucket |
|---|---|
| Past date | `EXPIRED` — needs the sheet updated to `Closed` |
| Today | `CLOSING TODAY` 🚨 |
| 1–3 days | `CLOSING SOON` 🔴 |
| 4–7 days | `THIS WEEK` 🟡 |
| 8–14 days | `NEXT WEEK` 🟢 |
| 15+ days | `OPEN` |
| blank / `TBC` | `UNKNOWN` — find it |
| `Closed` / `Once full` | `CLOSED` |

For each actionable row give: ID, name, deadline + days remaining, entry fee, prize pool,
registration URL. Close with a count per bucket.

Flag as **Other Issues**: rows with an imminent deadline but no `Registration URL`
(a player has nowhere to go), and rows whose `Start Date` has passed but still read as open.

---

## Mode C — Unknowns audit

**The standing question: what in this sheet do we not actually know?**

Run it after a scan, or on demand. It is the antidote to rows that quietly rot. Report:

1. **Unopened sources** — rows whose `Notes` say UNVERIFIED, or whose `Status` is `Draft`,
   or where `Last Checked` is 14+ days old. For each: open the source page now and either
   fill it in or state what the page genuinely doesn't publish.
2. **`TBC` fields** — every `TBC` in `Skill Level`, `Event Type`, `Entry Fee`, `Reg
   Deadline`. Each is either resolvable (open the page) or a genuine gap (say which).
3. **Contract violations** — slash-form `Event Type`; ages or category names in
   `Skill Level`; missing `+` on age brackets; bare-number entry fees; Sportssync
   `register_tournament_simplified` URLs; city names in `State`.
4. **Contradictions** — `Status = Verified` with UNVERIFIED notes; prize math that doesn't
   reconcile; `Reg Deadline` after `Start Date`; End Date spans > 4 days.
5. **Coverage gaps** — platforms not scanned recently; date ranges with suspiciously few
   events.

Output as a fix list ordered by player impact (wrong registration link and wrong deadline
hurt most; a missing merch breakdown hurts least). Where a fix is mechanical, produce the
corrected file. Where it needs a human call, say so plainly and stop.

---

## Mode D — Editorial

Write `Editorial Angle`, `Player Note`, `Format Note`, `Pick Priority` in the Admin PB
voice (see `brand/claude.md`): direct, practical, honest, player-first. Never organiser
marketing copy. 1–3 sentences per field — these are spreadsheet cells, not blog posts.

- **Editorial Angle** (1–2 sentences) — the hook. Biggest purse of the month? Regional
  qualifier? Ideal first tournament? Hidden-gem value?
- **Player Note** (1 sentence) — the practical call: fee-vs-prize value, who it suits,
  registration gotchas, travel worth.
- **Format Note** (1 sentence, optional) — only if notable: DUPR-rated, round-robin into
  knockout, team rosters, unusual scoring. Also the correct home for per-category DUPR
  breakdowns and multi-tier pricing that don't fit the display columns.
- **Pick Priority** — `THE PICK` · `STRONG PICK` · `WORTH KNOWING` · `LOW PRIORITY` ·
  blank. `THE PICK` needs RM50K+ from a solid operator, or genuine uniqueness (first of its
  kind, APP/PPA stop), or exceptional fee-to-prize value. Not for sub-RM20K events without
  a real reason.

Ground every claim in sheet data. If the prize pool is `TBC`, don't imply a number.

---

## Never

- **Never invent a number.** Fee, prize, deadline, date — read it or flag it. A flagged gap
  beats a plausible guess, every time.
- **Never write data from an aggregator or list page.** Open the tournament's own page.
- **Never mark `Verified` without having read the source page yourself this session.**
- **Never modify the Google Sheet.** Output a file; the founder imports it.
- **Never work from a stale `.xlsx`.** Fetch the live CSV.
- **Never silently drop a platform.** Unreachable is a finding, not a skip.
- **Never put prose in a pill-rendered column** (`Entry Fee`, `Skill Level`, `Event Type`,
  `Age Group`) — it breaks the live cards.
- **Never assign `Pick Priority` or editorial fields during a scan.** That's Mode D.

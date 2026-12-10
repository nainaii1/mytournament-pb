# MyTournament.PB — Data Contract

**Single source of truth for how a tournament row must be written.**
Last verified against the live sheet + live website: **24-Aug-2026**.

Everything here exists because a specific mistake happened. Don't relax a rule
because it looks fussy — each one maps to a bug the founder saw on the site.

---

## 1. THE GOLDEN RULE — read the source page before writing a row

**Never write tournament data from a list page, an aggregator, or a search result.**
Open that tournament's own info page and read it.

Why: on 22-Jul-2026 eight rows were imported from the ThePickleBase aggregator with
`TBC` in Skill Level / Event Type and a note saying "UNVERIFIED — verify at
sportssync.asia/tournament/295". Nobody opened the link for a month. The page had
everything — both categories, both fee tiers, the full prize split, the match format.
The `TBC`s were never a data limitation. They were an unopened tab.

Consequences of this rule:

- A row may only be marked `Status = Verified` if **you personally opened its source
  page in this session and read it**. Not "an aggregator says so." Not "it was
  Verified before."
- `Last Checked` = the date you actually read the source page. Update it every time
  you re-read. If you didn't open the page, don't touch the date.
- If a row's `Notes` say "UNVERIFIED", its `Status` may not be `Verified`. If you find
  that contradiction, it is a bug — fix it or flag it.
- `TBC` is only legitimate when the source page itself doesn't publish the value.
  Say so explicitly: "fee not published on page as of {date}" — never a bare `TBC`
  that looks like a scan miss.

---

## 2. Website-rendered fields — keep them SHORT

`app.js` renders four columns directly into cards and pills. Prose in any of them
breaks the layout. These are display fields, not notes fields.

| Column | How app.js renders it | Hard rule |
|---|---|---|
| `Entry Fee (RM) per team` | `withRM()` — prefixes `RM` if absent, prints raw | Short token only. Never a sentence. |
| `Skill Level` | `parseSkillLevel()` — splits on `,`, pattern-matches to a level chip | DUPR/level tokens **only**. No ages, no category names, no prose. |
| `Event Type` | `renderEventPills()` — splits on **`,` AND `/`**, uppercases each | Comma-separated **full** category names. Never slash-abbreviated. |
| `Age Group` | `renderAgePills()` — splits on `,`, one pill each | Short age tokens only. |

Long-form detail belongs in `Format Note`, `Player Note`, `Prize Pool Note`, or `Notes`.
Those four are never rendered as pills and can hold full sentences.

---

## 3. Canonical vocabulary

### 3a. Event Type — commas, full names, never slashes

`renderEventPills()` splits on both `,` and `/`. So `Men's/Women's/Mixed Doubles`
becomes three pills: `MEN'S` · `WOMEN'S` · `MIXED DOUBLES` — the first two are
meaningless fragments. This is the single most common category-label bug in the sheet.

**Allowed tokens** (comma-separated, spell each one out in full):

```
Men's Doubles
Women's Doubles
Mixed Doubles
Men's Singles
Women's Singles
Junior Singles
Junior Doubles
Team Event
Parent & Child
```

- ✅ `Men's Doubles, Women's Doubles, Mixed Doubles`
- ❌ `Men's/Women's/Mixed Doubles` → renders `MEN'S | WOMEN'S | MIXED DOUBLES`
- ❌ `Men's/Mixed Doubles` → renders `MEN'S | MIXED DOUBLES`
- ❌ `Mixed Doubles (networking)` → parenthetical bloats the pill
- ❌ `Men's/Women's/Mixed Doubles, Team DUPR 12` → `TEAM DUPR 12` is a cap, not a category

`ALL` is allowed as a single value for genuinely everything-included events (renders as
one wide pill). Anything unusual (showcase matches, exhibition, novelty formats) goes in
`Format Note`, not here.

### 3b. Skill Level — level tokens only

`parseSkillLevel()` splits on `,`, then for each fragment: matches `open` / `intermediate`
/ `novice` / `advanced` keywords, else grabs the first number. **If that number is > 4.5 it
is treated as a combined-DUPR cap and the chip is labelled `(combined N)`.**

That fallback is why stray numbers produce nonsense. Two live examples:

- `35+ Men's Doubles / Mixed Doubles` → grabs `35` → renders **`Open (combined 35)`**
- `Juniors U8–U18 + adult Combine 5.8/singles categories` → grabs `8` → renders **`Open (combined 8)`**

**Allowed tokens** (comma-separated):

```
Novice <3
Intermediate <3.5
Advanced <4.0
Open
Unranked
Combined {N}        ← only when the event caps by combined DUPR and names no level
```

Rules:
- Never put an **age** in this column — that's `Age Group`.
- Never put a **category name** in this column — that's `Event Type`.
- Never put prose in this column — that's `Format Note`.
- Per-category DUPR breakdowns (`Men's ≤6.5, Mixed ≤6.2, Women's ≤6.1`) do not belong
  here. Put the levels here, the breakdown in `Format Note`.

### 3c. Age Group

Comma-separated short tokens. Minimum-age brackets **always** carry `+`.

```
35+   40+   50+   70+          ← "age N and above"
U10   U12   U15   U18          ← junior ceilings
U8–U18                          ← junior range
```

Verify against the source before adding `+` — `40+` means "40 and above", which is not
the same as a fixed-age category. If the page doesn't make it clear, leave it and flag it.

### 3d. Entry Fee

```
RM200/team            ← standard
RM45/player           ← per-player events
RM230–RM300/team      ← range across categories
TBC                   ← genuinely not published (say why in Notes)
```

Always carry the unit. A bare `200` renders as `RM200` with no unit, sitting next to
`RM268/team` on the same screen. Multi-tier pricing (early bird, per-category, team vs
doubles) goes in `Format Note` — the display cell gets the headline number or the range.

### 3e. Registration URL — info page, not the register form

**Sportssync:** use the tournament **info** page.

```
✅ https://www.sportssync.asia/tournament/{id}
❌ https://www.sportssync.asia/player/register_tournament_simplified/{id}
```

The register form is a checkout step — it shows a player none of the context (categories,
prize split, format, rules) and can gate behind login. The info page carries everything
and has a Register button on it anyway. Fixed sheet-wide on 24-Aug-2026 (8 rows had held
the wrong form); check for this on every new row going forward.

**Baseline:** `https://my.baseline.live/tournaments/{uuid}`
**SWP:** `https://swp.solemas.com/tournament/tournament_tour_details/-/tournament_details/{T...}`

### 3f. Other field conventions

| Field | Rule |
|---|---|
| `Status` | blank (new) · `Draft` (unverified) · `Verified` (you read the source page). Legacy `Published` accepted. |
| `ID` | `MTPB-XXXX`, increment from the highest in the sheet. Never reuse. |
| Dates | `DD-Mon-YYYY` — `1-Jul-2026`, `27-Aug-2026`. Never ISO. |
| `Reg Deadline` | a date, or `Closed`, or `Once full`. |
| `State` | `Klang Valley` = KL + Selangor. Otherwise the state name (Penang, Johor, Pahang, Perak, Negeri Sembilan…). **Never a city** — Kluang is Johor, Seremban is Negeri Sembilan, Kuantan is Pahang. |
| Money columns | plain numbers with comma-thousands (`18,600`). No currency symbol. `Cash Prize + Merch Value` should reconcile to `Prize Pool`. |

---

## 4. Sanity checks that catch real bugs

Run these on every row you touch:

1. **End Date span.** If `End Date − Start Date > 4 days`, verify against the source.
   Multi-week spans are almost always a platform data-entry error, and they render as a
   month-long bar that wrecks the calendar Gantt chart.
   *(MTPB-0112 EGH shipped with 27-Aug → 27-Sep. Its own Sportssync page said "Thu 27
   August, 2:00–6:00 PM" — a four-hour event.)*
2. **Reg Deadline ≤ Start Date.** A deadline after the event starts is wrong.
3. **Prize math.** `Cash Prize + Merch Value` vs `Prize Pool` — flag mismatches.
4. **Status vs Notes.** A `Verified` row whose Notes say "UNVERIFIED" is a contradiction.
5. **City-in-State.** See the State rule above.
6. **Pill-field length.** Anything over ~40 chars in Entry Fee / Event Type / Age Group /
   Skill Level is prose that belongs in a notes column.

---

## 5. Platform access — verified 24-Aug-2026

Access reality changes. Re-verify and update this table whenever it shifts.

### Sportssync — PRIMARY, richest data
- Info page: `https://www.sportssync.asia/tournament/{id}` · index: `/tournament/index`
- `.net` is **DEAD** — never use it.
- **Reachable via browser and plain HTTP as of 24-Aug-2026.** Verified clean on
  `/tournament/295`, `/308`, `/330`, `/394` — no 403s.
- ⚠️ A June-2026 IP block on the founder's home IP appears **lifted**. An older version of
  this skill said "Exa only, never fetch locally" — that rule is retired, and while it
  stood it caused agents to give up on reachable pages. If a 403 does return: back off,
  don't hammer, try Chrome, and update this file.

### Baseline — second platform (NOT the same as SWP)
- List: `https://my.baseline.live/tournaments` · detail: `/tournaments/{uuid}`
- **WebFetch and Exa both get HTTP 403.** The `baseline.my` mirror 403s too.
- ✅ **Use a real browser** — the founder's real logged-in browser renders it fully.
  Verified 24-Aug-2026: the upcoming list and detail pages both read cleanly.
- The list is a lazy-load SPA — read it via the page's text, not a raw fetch.
- Hosts: 91 Club series, Alliance Bank, Skechers, Oriental Daily, VS Group, Lenmis, Tomaz.

### Sports We Play (SWP) — DISCONTINUED, do not scan
- **Founder decision, 24-Aug-2026: stop checking SWP going forward.** Its REST API has
  been returning HTTP 500 since ~12-Jun-2026, the Flutter front-end has no readable DOM,
  and the cost of chasing it isn't worth it against two working platforms.
- Do not attempt to scan or re-verify SWP in Mode A or Mode C. Existing SWP-sourced rows
  (MTPB-0079 and others — hosts included ICONIC Cup, Legends Rally, He Rallies, BADGEAR,
  Pickle Power, P.LAB Cup) stay in the sheet as-is; note in `Notes` if a field can't be
  re-verified because its source is SWP, but don't try to open the platform to fix it.
  If the founder ever wants SWP back in scope, revisit `swp.solemas.com/tournament`
  directly (Flutter canvas, needs Playwright's accessibility-tree workaround) before
  re-adding it here.

### ThePickleBase — cross-check only, never a source
- `https://events.thepicklebase.com/?tab=tournaments`
- Useful as a **second opinion** to catch stale values in the sheet. It independently
  caught MTPB-0104's moved date and MTPB-0109's prize pool.
- ⚠️ Not a data source — the 22-Jul aggregator import is exactly how the `TBC` rows got in.
- ⚠️ Its page claims ~80 tournaments but only renders ~38, with no pagination control.
  Absence from PickleBase proves nothing.

---

## 6. Master sheet

```
ID:  1fBi6Mxz0pY8IFCP9hhLWB_R_i9J7obMEA5YoA6PkpDg
CSV: https://docs.google.com/spreadsheets/d/1fBi6Mxz0pY8IFCP9hhLWB_R_i9J7obMEA5YoA6PkpDg/export?format=csv&gid=407357464
```

27 columns, in order:

```
Status · ID · Tournament Name · Organizer · Title Sponsor · Start Date · End Date ·
Reg Deadline · State · Venue · Entry Fee (RM) per team · Prize Pool (RM) ·
Cash Prize (RM) · Merch Value (RM) · Prize Pool Note · Skill Level · Event Type ·
Age Group · Pick Priority · Editorial Angle · Format Note · Player Note ·
Source Platform · Registration URL · Date Added · Last Checked · Notes
```

- The full export starts with a title row and the schema header. Hidden rows belong to the archive.
- Check the current export against the schema. Use WORKFLOWS.md for the mandatory
  validation run before import and again after import. Keep the Sheet read-only.
- Record the advertised total once, in original currency. Cash and non-cash are
  components of the same scope. Leave unknown amounts empty. Record unpriced goods,
  vouchers and benefits in Prize Pool Note. Separate podium rewards from participant gifts.
- Preserve explicit fee units, tiers, participation conditions and deposits. Put details
  in Format Note. Capture competing claims separately, with verification date and source.
- Never alter historical files to resolve an exception. Send proposed changes for review.

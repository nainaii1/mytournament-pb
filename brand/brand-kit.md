# MyTournament.PB — Brand & content kit
*Moved word-for-word from brand/claude.md on 25 Sep 2026. Read this for any design, carousel, caption or social work.*

---

## BRAND IDENTITY

| | |
|---|---|
| Brand name | MyTournament.PB |
| Public tagline | *We stalk tournaments so you don't have to.* |
| Supporting line | *Every tournament. One place.* |
| Public positioning | The tournament plug for Malaysian pickleball |
| Internal positioning | Malaysia's #1 pickleball tournament calendar (never say this publicly) |
| Persona | Admin PB — invisible group-chat admin |
| Founded | May 2026 · Kuala Lumpur |

**Handles:**
- Instagram: @mytournament.pb
- Facebook: @mytournamentpb
- TikTok: @mytournament.pb
- Threads: @mytournament.pb
- Email: mytournamentpb@gmail.com
- Linktree: linktr.ee/mytournamentpb
- Domain: mytournamentpb.com ← LIVE

---

## BRAND TOKENS — USE EXACTLY

**Design language: "Centre Court" (since 2 Dec 2026).** Everything MyTournament.PB
makes looks like a pickleball court seen from above: green surfaces, white two-inch
court lines, an amber ball, courtside flip scoreboards. The website is the reference
build; its full token and component spec is `DESIGN.md` at the repo root.

```python
# Colors (same hexes as style.css :root)
SURROUND     = "#0E2A20"  # out-of-bounds ground: page / slide background
COURT        = "#1A6B4A"  # Court Green: the playing surface, covers, panels
KITCHEN      = "#1F7350"  # kitchen zone: whatever closes this week
LINE         = "#F4F6F1"  # court-line white: lines, primary text on green
LINE_2       = "#DCECE2"  # secondary text on green
INK_2        = "#A9C2B5"  # secondary text on surround
BALL         = "#F0A500"  # Rally Amber: the ball, kitchen line, the one action (Register)
CARD         = "#F7F7F2"  # flip scoreboard cards (black digits)

# Amber = the ball. One amber thing per frame: the ball, the kitchen line or the
# primary action. Never body text.
```

```css
/* Web (see DESIGN.md for the full set) */
--surround: #0e2a20;  --court: #1a6b4a;  --court-2: #1f7350;
--line: #f4f6f1;      --line-2: #dcece2; --ink-2: #a9c2b5;
--ball: #f0a500;      --card: #f7f7f2;
--font: "Archivo", "Helvetica Neue", Arial, sans-serif;
```

**Font:** Archivo (one family). Expanded Black (`font-stretch` 112–125%, weight 900)
for headlines, court-painted lettering and scoreboard numbers; normal width
400–800 for body, captions and Malay text.
**Google Fonts:** `family=Archivo:ital,wdth,wght@0,62..125,400..900;1,62..125,600..800`

*Retired 2 Dec 2026:* Sora + DM Sans, Off-White `#F5F5F0`, Mint Wash `#E8F5EF`,
Mid Green `#6BAF8C`, Deep Court `#0D1F1A`. Old carousels keep them; new work doesn't.

---

## LOGO — COURT MARK

Three stacked rounded rectangles, left-aligned, with an amber circle at the end of the bottom line.

```
████████████████████████████████  ← Line 1: LONGEST · white · opacity 1.0
█████████████████████             ← Line 2: SHORTEST · white · opacity 0.72
██████████████████████████  ●     ← Line 3: MEDIUM · white · opacity 0.50 · amber ball
```

**Canonical asset:** `brand/assets/court_mark_500.svg` — use for all profile pictures and avatar slots.

**SVG spec (500×500 canvas, Court Green bg):**
- Line 1: x1=80 → x2=390 · y=175 · stroke-width=36 · opacity 1.0 · white
- Line 2: x1=80 → x2=290 · y=268 · stroke-width=36 · opacity 0.72 · white
- Line 3: x1=80 → x2=330 · y=362 · stroke-width=36 · opacity 0.50 · white
- Amber ball: cx=400, cy=362, r=52, fill=#F0A500
- On dark backgrounds: lines are white. On light backgrounds: lines are Court Green.

**Pillow proportions (for carousel slide generation):**
- Line 1: width 310px, height 64px, radius 32px, opacity 1.0
- Line 2: width 210px, height 64px, radius 32px, opacity 0.72
- Line 3: width 250px, height 64px, radius 32px, opacity 0.50
- Gap between lines: 60px
- Amber ball: radius 52px, positioned at far-right end of Line 3, vertically centred, partially overlapping

**Carousel slide chrome:**
- Slide number: amber `01` top-left, Archivo Expanded Black 54px
- Label: Archivo Bold 22px sentence case beside the number
- Footer: `@mytournament.pb` centred at bottom, Archivo 24px
- Ground: Surround `#0E2A20` with a Court Green panel bounded by white court lines

---

## CAROUSEL SLIDES — BUILD SPEC

**Format:** 1080×1350px PNG portrait
**Builder:** Python + Pillow
**Fonts at:** `/home/claude/work/fonts/`
- `Archivo-Variable.ttf` (variable — `set_variation_by_axes([wdth, wght])`, e.g. `[125, 900]` for headlines)
- `Archivo-Italic-Variable.ttf`
- (Sora / DM Sans files only for re-exporting pre-Dec 2026 carousels)

**Padding:** 80px outer margin
**Upload rule:** Always upload from phone. Web upload crops the canvas.

**Slide colour system:**
- Hero/cover slides: Court Green bg
- Data/list slides: Off White bg
- Urgency/Closing Soon slides: Rally Amber bg
- Dark feature slides: Deep Court bg (use sparingly)

**Platform source pills on tournament list slides:**
Each tournament row must show a colour-coded platform pill:
- Sportssync: blue bg `E8F0FE` · dark blue text `1A3A8A`
- Sports We Play (SWP): orange bg `FEF3E8` · dark orange text `8A4A00`
- Baseline: green bg `E8F5E9` · Court Green text `1A6B4A`
- PPA Tour Asia: amber bg `FFF3CD` · dark amber text `8A6000`

---

## ADMIN PB — VOICE & PERSONA

Admin PB is the invisible character behind every post. Not a mascot, not a face — a tone.

**Admin PB is:** helpful and fast · slightly chaotic · very Malaysian · trustworthy · a player too · never cringe

**Voice rules:**
- English-first always. Malay as natural flavour only.
- Lowercase captions OK. Title-case slide headlines.
- No forced slang, no emoji spam, no corporate tone.
- One emoji max per line, used like punctuation.
- Direct and useful first. Cheeky second. Gen Z. 

**Caption structure (lock this in):**
```
[Hook — one line, lowercase OK]
[Useful details]
[Admin note]
[CTA]
```

**Core lines (rotate):**
- Every tournament. One place.
- We stalk tournaments so you don't have to.
- Admin checked. You scroll.
- Don't say nobody told you.
- Can join ah?
- Jom daftar.
- Save this. Thank admin later.

**Never say publicly:** "Malaysia's #1" · "ESPN of pickleball" · "premier destination"

---

## CONTENT FRANCHISES — 9 TYPES

| Franchise | Day | Format | Description |
|---|---|---|---|
| **Tournament Drop** | Friday | Carousel 6–7 slides | Flagship weekly post |
| **Closing Soon** | Tue/Thu when urgent | Single image or short carousel | 24–72hr before deadline |
| **Can Join Ah?** | Tuesday | Carousel | Beginner-friendly explainer |
| **Worth It or Not?** | Tuesday | Carousel | Prize vs entry fee editorial |
| **Worth the Bag?** | Tuesday | Carousel 8 slides | Team event ROI — entry fee vs prize breakdown by team/player |
| **Partner Needed Board** | Wednesday | Story | Community partner matching |
| **Scene Check** | Ad hoc | Reel/carousel | Post-event recap |
| **Admin Notes** | Monday | Story | Behind-scenes transparency |
| **PB Wrapped** | Last day of month | Carousel | Monthly stats recap |

---

## EVERY CAROUSEL DELIVERY INCLUDES

When I ask you to build a post, deliver ALL of these:

1. **Slide PNG files** (6–7 slides, 1080×1350)
2. **IG caption** with hashtags (under 2200 chars, hook first)
3. **3 IG Stories** plan — what to post, when, what sticker/text
4. **Threads post** — shorter, conversational, not a copy-paste of IG
5. **Facebook post** — longer, more detail, emoji-friendly
6. **Hashtag set:** #pickleballmalaysia #pickleballmy #malaysiapickleball + event-specific tags

**Linktree:** Update to add website link now that mytournamentpb.com is live. Order: Latest Post · mytournamentpb.com · Sportssync · Baseline · Sports We Play · DM on IG.

---

## CATEGORY TAXONOMY (player-facing)

| Label | DUPR singles | DUPR combined |
|---|---|---|
| Novice | <3.0 | <6.0 |
| Intermediate | <3.5 | <7.0 |
| Advanced | <4.0 | <8.0 |
| Advanced+ | <4.5 | — |
| Open | no cap | no cap |

---

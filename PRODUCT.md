# Product

<!-- impeccable:product-schema 1 -->

*Written 2 Dec 2026 from AGENTS.md, brand/brand-kit.md and the live code. The owner asked
for an autonomous redesign, so these facts were inferred from the repo, not from an
interview. Lines marked (inferred) should be confirmed.*

## Platform

web

## Users
- **Malaysian pickleball players**, mostly recreational to intermediate (DUPR roughly
  2.5 to 4.0), concentrated in the Klang Valley with clusters in Johor, Penang, Melaka,
  Perak and East Malaysia. They play in pairs, so the real question is usually "which
  event can my partner and I enter, and when does registration close?"
- They arrive on a phone, often from an Instagram or WhatsApp link, in the evening after
  a session or during a work break (inferred). They scan, decide, and tap through to the
  organiser's booking page.
- **Secondary:** interviewers and peers looking at the site as Mike's portfolio piece.
  They judge credibility, craft and whether it works with real data.

## Product Purpose
One free calendar of Malaysian pickleball tournaments. Players otherwise check several
booking platforms (Sportssync, Baseline) to find events. Success: a player finds an event
that fits their level and location, sees when registration closes, and registers before
it does.

## Positioning
An independent "group-chat admin" (Admin PB) checks every platform each week and lists an
event only after reading the organiser's own page. It is not a platform, not an organiser
and not affiliated with anyone. The deadline countdown is the product's sharpest edge.

## Operating Context
- Data lives in a public Google Sheet read through the gviz CSV feed on every page load.
  No backend. Only rows with Status "Verified" (or legacy "Published") show.
- Events are bucketed by registration deadline: closing within 7 days, coming up, and
  recently played (finished).
- Registration happens off-site on the source platform; the site links out.
- Static HTML/CSS/JS served by Cloudflare Pages from GitHub `main`. No framework, no
  build step; keep it that way.

## Capabilities and Constraints
- List view with three sections, calendar (timeline) view of upcoming events, About view.
- Filters: month, state, skill bracket (Novice <3.0, Intermediate <3.5, Advanced <4.0,
  Open; combined-DUPR caps map to a bracket), free-text search, sort by date, deadline or
  prize pool.
- Per event: name, venue, state, dates, registration deadline status, entry fee, prize
  pool, skill brackets, event types, age groups, register link, share (native share or
  copy link), deep link `/?id=MTPB-XXXX`.
- "THE PICK" flag from the sheet's Pick Priority column.
- Every view, filter and layout lives in the URL so a filtered list can be shared
  (e.g. `/?state=penang`). Board (court boxes) or List (compact rows) layout.
- Site copy never mentions AI tools (owner's rule, 2 Dec 2026).
- Field values are free text from the sheet and can be long; the UI must survive that.
- "Today" is Malaysia time.

## Brand Commitments
- Name **MyTournament.PB**; persona **Admin PB**; voice direct, practical, player-first,
  lightly Malaysian ("Jom daftar", "Can join ah?"), never corporate.
- Logo: the Court Mark (three stacked lines with an amber ball), `brand/assets/court_mark_500.svg`.
- Lines in use: "Every tournament. One place." and "We stalk tournaments so you don't have to."
- Never say "Malaysia's #1", "ESPN of pickleball" or "premier destination". Never promise
  a posting date. Link mytournamentpb.com in CTAs.
- Colours and fonts in the current CSS are the old visual world; the owner granted full
  authority to replace them (2 Dec 2026).

## Evidence on Hand
- Live sheet: 75 verified events on 2 Dec 2026, roughly 40 still upcoming (to Mar 2027).
- No player photos, testimonials, follower counts or usage stats are confirmed. Do not
  invent any.
- Contact: hello@mytournamentpb.com. Socials: Instagram, Facebook, Threads (@mytournament.pb).

## Product Principles
1. The deadline is the headline: what closes soonest is what the player sees first.
2. Verified or not listed: never show a number the sheet does not hold.
3. One glance on a phone should answer "can I join, and by when?"
4. Independent and free for players; any future paid placement is labelled.

## Accessibility & Inclusion
- Mobile-first, readable in bright daylight and at night. WCAG AA contrast, keyboard
  access, reduced-motion respected (inferred standard).
- English-first copy with Malay as flavour; event names arrive in mixed case and caps.

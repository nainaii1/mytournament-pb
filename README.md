# MyTournament.PB

Malaysia's independent pickleball tournament calendar. Every verified tournament, one place.

**Live site:** [mytournamentpb.com](https://mytournamentpb.com) · **Instagram:** [@mytournament.pb](https://instagram.com/mytournament.pb)

---

## What it does

- Lists all upcoming Malaysian pickleball tournaments pulled live from a Google Sheet
- Filters by month, state, skill level (Novice / Intermediate / Advanced / Open) and free-text search
- Flags registration deadlines closing within 7 days
- Links directly to registration on Sportssync and Baseline
- Calendar view of the next 10 weeks with each registration deadline marked
- Board or List layout, and every filter lives in the URL so a list can be shared (e.g. `/?state=penang`)

## Stack

Vanilla HTML + CSS + JavaScript. No frameworks, no build tools, no dependencies.

| File | Purpose |
|------|---------|
| `index.html` | Page structure and filter bar |
| `style.css` | "Centre Court" design system and component styles (see `DESIGN.md`) |
| `app.js` | Data fetch, filtering, rendering, the ball rally, scroll effects and sound |
| `assets/logo.svg` | Court Mark logo |

**Data source:** Google Sheets (published as CSV via gviz endpoint). The sheet is the single source of truth — update the sheet, the site updates on next page load.

## Running locally

Run `python3 -m http.server 8000` in this folder and open http://localhost:8000.

## What's where

| Folder | Contents |
|------|---------|
| (root) | The live site (`index.html`, `style.css`, `app.js`), plus guides for AI coding agents (`AGENTS.md`) and the design language (`DESIGN.md`) |
| `assets/` | Images the site loads |
| `data/sheet-imports/` | CSVs from tournament scans, imported into the Google Sheet |
| `brand/` | Brand guidelines and the master logo |
| `docs/` | Roadmap, decision log, workflows, specs and notes |
| `archive/` | Retired work, such as the old Instagram carousels |

## Deployment

Hosted on Cloudflare Pages (free tier). Every push to `main` deploys automatically to the live site at [mytournamentpb.com](https://mytournamentpb.com).

## Data

Tournaments are tracked in a private Google Sheet. Only rows with `Status = Verified` or `Published` appear on the site. The Excel source file is excluded from this repo (`.gitignore`) — the live sheet is the deployed data layer.

## Not affiliated

Independent calendar. Not affiliated with any tournament organiser, platform, or governing body. Tournament data is publicly available and verified before listing.

---

*Made with 🏓 in Malaysia · © 2026 MyTournament.PB*

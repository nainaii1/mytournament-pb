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

**Data source:** Google Sheets. The calendar reads a validated JSON snapshot from the repository. See WORKFLOWS.md for refresh and reconciliation.

## Running locally

Run `python3 -m http.server 8000` in this folder and open http://localhost:8000. (Opening `index.html` directly mostly works, but the About tab's notes need a server.)

## Deployment

Hosted on Cloudflare Pages (free tier). Every push to `main` deploys automatically to the live site at [mytournamentpb.com](https://mytournamentpb.com).

## Data

The public Tournaments tab supplies Verified and legacy Published records. Private audit reports stay outside the checkout.

## Not affiliated

Independent calendar. Not affiliated with any tournament organiser, platform, or governing body. Tournament data is publicly available and verified before listing.

---

*Made with 🏓 in Malaysia · © 2026 MyTournament.PB*

# MyTournament.PB

[**Live calendar**](https://mytournamentpb.com) · [Instagram](https://instagram.com/mytournament.pb)

An independent Malaysian pickleball tournament calendar. Players need one reliable place to compare events, registration deadlines and skill categories across different platforms.

## Product

- Search and filter tournaments by month, state, skill and text; share a filtered URL.
- See registration deadlines, a calendar view, entry fees and published event details.
- Link back to the organiser or original registration platform.

## How the data is kept reliable

Source listings → reviewed Google Sheet → Python validation and reconciliation → versioned public JSON snapshot → static browser UI on Cloudflare Pages.

The validation pipeline checks dates, fees, duplicate editions, evidence and prize scope. Conflicting values are held for review or excluded from affected calculations, rather than silently guessed. The founder approves corrections before publishing. Private audit reports and raw source archives remain outside the public checkout.

The site reads the committed snapshot, not an unreviewed live feed. [Tournament data quality](https://github.com/nainaii1/mytournament-pb/actions/workflows/data-quality.yml) checks reconciliation, Python tests, JavaScript syntax and production drift. The optional Claude-based ingestion experiment is manual-only; no raw inbox, holds or run state should be committed.

## Stack and local development

Vanilla HTML, CSS and JavaScript; Python data validation; GitHub Actions; Cloudflare Pages. No frontend build step.

```sh
python3 -m http.server 8000
# Open http://localhost:8000
# After editing HTML, JS, CSS or the calendar snapshot, commit the updated index.html too.
python3 scripts/version_site.py
python3 -m unittest discover -s tests
node --check app.js
# Requires access to the source export; does not write the public snapshot.
python3 scripts/validate_tournaments.py --check
```

| Path | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | Browser UI |
| `data/tournaments.json` | Reviewed public snapshot |
| `scripts/validate_tournaments.py`, `tests/` | Reconciliation and tests |
| `pipeline/` | Optional manual ingestion experiment |
| [WORKFLOWS.md](WORKFLOWS.md) | Data operations and review procedure |
| [PRODUCT.md](PRODUCT.md) · [DESIGN.md](DESIGN.md) | Product and design decisions |

Deployments run from `main`. Use a feature branch, review changes and pass tests before merging. This is an independent project, not affiliated with any tournament organiser, platform or governing body.

Built with AI-assisted development; product decisions, verification and publishing remain human-owned.

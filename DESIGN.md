# Design: "Centre Court"

The page is one pickleball court seen from above. Scrolling walks its length.
Built Dec 2026; replaces the earlier card-grid look. Product facts live in `PRODUCT.md`.
This is the brand's design language everywhere (social, print, slides), not just the
website: Brand Spec v4.0 in `brand/brand-guidelines.md` applies it beyond the web.

## Map of the court

| Court part | What it holds |
|---|---|
| Surround (out of bounds) | Page ground, header, organiser call-to-action, footer |
| Hero court (3D perspective) | H1, the rally, flip scoreboard (closing this week – open now – states), next to close |
| The net | Sticky search and filter bar (white tape over mesh, net posts) |
| The kitchen | "In the kitchen": registration closes within 7 days; amber kitchen line |
| Service courts | "Coming up": two columns split by the centre line (one column on phones) |
| Behind the baseline | "Recently played", grey lines |

## Tokens (`style.css` `:root`)

| Token | Value | Use |
|---|---|---|
| `--surround` | `#0e2a20` | page ground |
| `--surround-2/3/4` | `#123427` `#1e4636` `#2c5848` | raised panels, borders |
| `--apron` | `#134b35` | area around the hero court |
| `--court` | `#1a6b4a` | playing surface (brand Court Green) |
| `--court-2` | `#1f7350` | kitchen |
| `--line` | `#f4f6f1` | court lines, primary text on court |
| `--line-2` | `#dcece2` | secondary text on court (≥4.8:1) |
| `--ink` / `--ink-2` | `#eef3ef` / `#a9c2b5` | text on surround (≥8:1) |
| `--ball` | `#f0a500` | the ball, kitchen line, Register, focus ring (brand Rally Amber) |
| `--card` | `#f7f7f2` | flip scoreboard cards, black digits |

Textures: `--grain` (sand grain on court surfaces) and `--mesh` (net), both inline SVG.
Never gradients for decoration; the only gradients are the ball's shading and shadows.

## Type
Archivo (Google Fonts, variable width and weight).
- Court-painted headlines and scoreboard digits: weight 900, `font-stretch` 112–125%.
- Reading text: weight 400–800, normal width. Tabular numerals everywhere.
- Inline separators are drawn with `.sep` (a small dot), not typed `·`.

## Components
- **Court box (event):** a 3px court-line outline on the surface, never a filled card.
  Date column, name, state code + venue, level chips (line tape), events, age chips,
  entry and prize, flip countdown, Register (amber pill) and Share.
  States: open white lines; closing ≤7 days amber lines; registration closed dashed and
  dimmed; finished grey lines. The countdown sits top-right from 600px up.
- **Flip scoreboard:** white cards, black digits, hinge line. Words (Today, Reg closed,
  On now, Played) use one wide card. Digits flip once when they enter the screen and
  never count through numbers that aren't real.
- **List row (layout=list):** the same facts in one compact row: date, name, state +
  venue + levels, entry and prize, flip countdown, Register and Share. Rows are
  separated by court lines. Board/List switch sits in the net bar; the choice is
  remembered on the device and carried in the URL.
- **The net bar:** white tape, mesh body; sticky from 960px. Holds search, levels,
  state, month, sort, the Board/List switch, the count and "Share this list".
- **Buttons:** amber pill = the one action that matters (Register, Submit tournament);
  outlined pill = secondary (View event, Share, Replay the rally).

## Motion and sound
- **Rally** (`Rally` in `app.js`): plays once on load, about 13s, one full point:
  serve, deep return, third-shot drop, both players up at the kitchen line, a
  cross-court dink battle, speed-up, counter, put-away past the server. Real
  parabolas with shadows; tap the ball or "Replay the rally" to play again.
- **Sidelines** draw down with scroll; the centre line follows its own section.
- **Dribble ball** (`Dribble`): hops when a court line passes the impact point, sleeps
  when idle (no animation frames). Desktop gutter; on phones it sits on the tab bar.
- **Sound** (`Sound`): synthesised with Web Audio, no files. On by default, unlocked by
  the visitor's first tap or key; "Sound on / off" button in the header, remembered
  in `localStorage` (`pb-sound`). Bounces capped at about 6 per second.
  iPhones mute web sound while the ring/silent switch is on. A casual first tap
  respects that (so it never stops someone's music); a deliberate tap on the ball,
  "Replay the rally" or the Sound button switches iOS to playback so it is heard
  even on silent (`navigator.audioSession`, or a silent looping `<audio>` on older iOS).
  Confirmed working on an iPhone, 2 Dec 2026.
- `prefers-reduced-motion`: still court with the ball at rest, no dribble ball, no
  flips or line drawing. Sound never carries information.

## Layout
- Breakpoints: phones < 600 (bottom tab bar), 600–959, ≥ 960 desktop, ≥ 1280 wide.
- Content width `min(1240px, 100% - 32px)`.
- The hero court's size and angle are CSS variables on `.stage` (`--u` px per foot,
  `--tilt`), read by `Rally` so the ball lands where the lines are.

## Copy
Admin PB voice: direct, player-first, Malay as flavour on section subtitles
("tutup minggu ini", "akan datang", "sudah dimainkan"). Brand public-copy rules in
`brand/brand-kit.md` still apply.

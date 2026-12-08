# Design system

The site should read like a well-made annual report written by one person: quiet chrome, exact numbers, and one moment people remember. That moment is the ledger at the top.

## Direction

- **Product:** a portfolio for a finance and analytics MBA joining corporate FP&A, read by recruiters, hiring managers, and classmates.
- **Character:** exact, calm, a little warm.
- **World:** ledgers, annual reports, footnoted exhibits, and the dot-matrix look of a unit chart.
- **Moments:** the 4,000-dot ledger, and the exhibits that run live in the page.
- **Signature:** squares. The brand mark, the favicon, the section markers, the dots, and the footnote style all come from the same 2px-radius square.

## Color

Two themes on one set of custom properties. The page cross-fades between them (700ms) as sections with `data-theme` pass the middle of the viewport.

| Token | Ink | Paper | Use |
|---|---|---|---|
| `--bg` | `#100F0D` | `#F3EFE7` | page |
| `--surface` | `#171613` | `#FBF9F4` | panels |
| `--raised` | `#201E1A` | `#EAE4D8` | controls, image backgrounds |
| `--fg` | `#EFE9DE` | `#1C1914` | primary text |
| `--fg2` | `#ABA498` | `#5B5247` | secondary text |
| `--fg3` | `#878074` | `#6F665A` | muted text, axes |
| `--accent` | `#EA6A47` | `#B3412A` | the one accent |

All text pairs were checked at 4.5:1 or better. The accent marks one thing per view: the active chapter dots, the current policy, the money lost to fees, the busiest concert year. Hairlines are `--line` and `--line2`, the text color at low opacity. No gradients on surfaces, no glows, no colored shadows.

## Type

- **Instrument Serif** for display only: the name, section and chapter titles, figures. 400 weight, tight tracking at large sizes.
- **Inter** for everything else, 400 to 600. Tabular numbers wherever figures line up.
- A system mono only for the rule code in Exhibit 1.
- Sentence case everywhere. No uppercase tracked labels, no italic emphasis.

## Layout

- Max content width 1320px with a fluid gutter. Spacing on a 4px grid.
- The ledger is a sticky full-height canvas with the chapter text scrolling past on the left (desktop) or underneath as solid panels (tablet and phone).
- The record is a table of native `<details>` rows: compact at rest, scope, results, and tools when open.
- Exhibits share one frame: number, title, two short paragraphs, links and tags, then the working panel and a one-line note on what is real and what is illustrative.

## The ledger

4,000 particles drawn with `fillRect` on one canvas, DPR capped at 2. Each chapter is a layout function that sets a target position, size, opacity, and color mix for every particle. Transitions run about 1.1 seconds with an ease-out and a left-to-right wave delay, and the animation loop stops once everything settles. With reduced motion, layouts snap.

| Step | Unit | What happens |
|---|---|---|
| Hero | 1,000 people | 3,000 Nubank dots and 1,000 Klar dots ink in |
| Nubank 2020 | 1,000 customers | the 3,000 stay lit, Klar dims |
| Klar 2022 | 1,000 customers | the 1,000 split off and turn accent |
| Nubank 2023 | 1,000 customers | a 100,000-dot field fades in; the 4,000 shrink into its corner |
| Kontempo 2024 | 1 business | 500 larger dots, one per business with a credit line |
| NVIDIA 2026 | ~$70M of revenue | 4,000 dots for ~$280B; the 600 the model forecasts turn accent |

The caption under the canvas always names the unit, so no layout overstates a number.

## Charts

One accent per chart, thin marks, a recessive grid, direct labels only where they help, and a hover tooltip on every plot. The concert chart labels only the peak year. The fee chart labels its two lines at their ends and lets the accent area match the accent "Lost to fees" figure above it. The policy chart shows all 64 rule combinations faintly, the efficiency path, the random-cut baseline, and the current policy; clicking a combination applies it.

## Motion

- Reveals: 12px rise and fade, once, via IntersectionObserver.
- Hover: color and background only, 150 to 200ms.
- Everything respects `prefers-reduced-motion`.

## Accessibility and performance

- One `<h1>`, sections as `<h2>`, landmarks, skip link, visible focus rings.
- The canvas is `aria-hidden`; each chapter carries a screen-reader description of its visual.
- Footnotes are real links to the notes list, with a popover on hover, focus, or first tap.
- Fonts are self-hosted and preloaded. The Gael demo, the H-1B explorer, and the Spotify player load only when someone asks for them.

## Writing rules

- Verdict first, numbers inside sentences, plain words.
- No em or en dashes, no "not X but Y", no arrows in text, straight quotes, Oxford comma.
- Headlines and labels end without a period.
- Every figure on the page traces to a note or to the résumé.
